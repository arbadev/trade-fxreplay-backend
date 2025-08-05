import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import {
  ITradeOrderRepository,
  TradeOrderFilters,
  PaginationOptions,
  PaginatedResult,
} from '../../domain/repositories/trade-order.repository.interface';
import {
  TradeOrder,
  OrderStatus,
  OrderType,
  OrderSide,
} from '../../domain/entities/trade-order.entity';

interface RawTradeOrderData {
  id: string;
  symbol: string;
  type: OrderType;
  side: OrderSide;
  quantity: number;
  price?: number;
  stopLoss?: number;
  takeProfit?: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  filledAt?: string;
  filledPrice?: number;
  filledQuantity?: number;
  commission: number;
  swap: number;
  profit?: number;
  accountId: string;
  userId: string;
}

@Injectable()
export class JsonTradeOrderRepository implements ITradeOrderRepository {
  private readonly logger = new Logger(JsonTradeOrderRepository.name);
  private readonly dataPath = join(process.cwd(), 'data', 'trade-orders.json');
  private cache: TradeOrder[] | null = null;
  private cacheTimestamp: number = 0;
  private readonly cacheTimeoutMs = 60000; // 1 minute

  async findAll(
    filters?: TradeOrderFilters,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>> {
    const orders = await this.loadOrders();
    const filteredOrders = this.applyFilters(orders, filters);
    const sortedOrders = this.applySorting(filteredOrders, pagination);

    return this.applyPagination(sortedOrders, pagination);
  }

  async findById(id: string): Promise<TradeOrder | null> {
    const orders = await this.loadOrders();
    return orders.find((order) => order.id === id) || null;
  }

  async findByAccountId(
    accountId: string,
    filters?: Omit<TradeOrderFilters, 'accountId'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>> {
    return this.findAll({ ...filters, accountId }, pagination);
  }

  async findByUserId(
    userId: string,
    filters?: Omit<TradeOrderFilters, 'userId'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>> {
    return this.findAll({ ...filters, userId }, pagination);
  }

  async findByStatus(
    status: OrderStatus,
    filters?: Omit<TradeOrderFilters, 'status'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>> {
    return this.findAll({ ...filters, status: [status] }, pagination);
  }

  async save(order: TradeOrder): Promise<TradeOrder> {
    const orders = await this.loadOrders();
    const existingIndex = orders.findIndex((o) => o.id === order.id);

    if (existingIndex >= 0) {
      orders[existingIndex] = order;
    } else {
      orders.push(order);
    }

    await this.saveOrders(orders);
    this.invalidateCache();

    return order;
  }

  async update(
    id: string,
    orderUpdate: Partial<TradeOrder>,
  ): Promise<TradeOrder> {
    const orders = await this.loadOrders();
    const existingOrder = orders.find((o) => o.id === id);

    if (!existingOrder) {
      throw new Error(`Trade order with ID ${id} not found`);
    }

    const updatedOrder = new TradeOrder({
      ...existingOrder,
      ...orderUpdate,
      id, // Ensure ID cannot be changed
      updatedAt: new Date(),
    });

    return this.save(updatedOrder);
  }

  async delete(id: string): Promise<void> {
    const orders = await this.loadOrders();
    const filteredOrders = orders.filter((order) => order.id !== id);

    if (orders.length === filteredOrders.length) {
      throw new Error(`Trade order with ID ${id} not found`);
    }

    await this.saveOrders(filteredOrders);
    this.invalidateCache();
  }

  async count(filters?: TradeOrderFilters): Promise<number> {
    const orders = await this.loadOrders();
    return this.applyFilters(orders, filters).length;
  }

  async exists(id: string): Promise<boolean> {
    const order = await this.findById(id);
    return order !== null;
  }

  private async loadOrders(): Promise<TradeOrder[]> {
    // Check cache first
    if (this.cache && Date.now() - this.cacheTimestamp < this.cacheTimeoutMs) {
      return this.cache;
    }

    try {
      await this.ensureDataDirectoryExists();

      const fileContent = await fs.readFile(this.dataPath, 'utf-8');
      const rawOrders = JSON.parse(fileContent) as RawTradeOrderData[];

      // Convert plain objects to TradeOrder instances
      const orders = rawOrders.map((orderData: RawTradeOrderData) => {
        // Convert date strings back to Date objects
        const convertedData: Partial<TradeOrder> = {
          ...orderData,
          createdAt: new Date(orderData.createdAt),
          updatedAt: new Date(orderData.updatedAt),
          filledAt: orderData.filledAt
            ? new Date(orderData.filledAt)
            : undefined,
        };

        return new TradeOrder(convertedData);
      });

      // Update cache
      this.cache = orders;
      this.cacheTimestamp = Date.now();

      return orders;
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        // File doesn't exist, return empty array and create file
        await this.saveOrders([]);
        return [];
      }

      this.logger.error('Failed to load trade orders', error);
      throw new Error(
        `Failed to load trade orders: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async saveOrders(orders: TradeOrder[]): Promise<void> {
    try {
      await this.ensureDataDirectoryExists();
      const jsonData = JSON.stringify(orders, null, 2);
      await fs.writeFile(this.dataPath, jsonData, 'utf-8');

      this.logger.log(
        `Saved ${orders.length} trade orders to ${this.dataPath}`,
      );
    } catch (error) {
      this.logger.error('Failed to save trade orders', error);
      throw new Error(
        `Failed to save trade orders: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private async ensureDataDirectoryExists(): Promise<void> {
    const dataDir = join(process.cwd(), 'data');
    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }
  }

  private applyFilters(
    orders: TradeOrder[],
    filters?: TradeOrderFilters,
  ): TradeOrder[] {
    if (!filters) return orders;

    return orders.filter((order) => {
      if (filters.status && !filters.status.includes(order.status))
        return false;
      if (filters.symbol && !filters.symbol.includes(order.symbol))
        return false;
      if (filters.accountId && order.accountId !== filters.accountId)
        return false;
      if (filters.userId && order.userId !== filters.userId) return false;
      if (filters.dateFrom && new Date(order.createdAt) < filters.dateFrom)
        return false;
      if (filters.dateTo && new Date(order.createdAt) > filters.dateTo)
        return false;
      if (
        filters.minProfit !== undefined &&
        (order.profit || 0) < filters.minProfit
      )
        return false;
      if (
        filters.maxProfit !== undefined &&
        (order.profit || 0) > filters.maxProfit
      )
        return false;
      if (
        filters.minQuantity !== undefined &&
        order.quantity < filters.minQuantity
      )
        return false;
      if (
        filters.maxQuantity !== undefined &&
        order.quantity > filters.maxQuantity
      )
        return false;

      return true;
    });
  }

  private applySorting(
    orders: TradeOrder[],
    pagination?: PaginationOptions,
  ): TradeOrder[] {
    if (!pagination?.sortBy) return orders;

    const { sortBy, sortOrder = 'DESC' } = pagination;

    return [...orders].sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];

      let comparison = 0;

      if (aValue != null && bValue != null) {
        if (aValue < bValue) comparison = -1;
        else if (aValue > bValue) comparison = 1;
      } else if (aValue == null && bValue != null) {
        comparison = -1;
      } else if (aValue != null && bValue == null) {
        comparison = 1;
      }

      return sortOrder === 'ASC' ? comparison : -comparison;
    });
  }

  private applyPagination(
    orders: TradeOrder[],
    pagination?: PaginationOptions,
  ): PaginatedResult<TradeOrder> {
    const page = pagination?.page || 1;
    const pageSize = pagination?.pageSize || 50;
    const total = orders.length;
    const totalPages = Math.ceil(total / pageSize);

    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const data = orders.slice(startIndex, endIndex);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  private invalidateCache(): void {
    this.cache = null;
    this.cacheTimestamp = 0;
  }
}
