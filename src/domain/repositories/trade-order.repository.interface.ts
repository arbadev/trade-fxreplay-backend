import { TradeOrder, OrderStatus } from '../entities/trade-order.entity';

export interface TradeOrderFilters {
  status?: OrderStatus[];
  symbol?: string[];
  accountId?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minProfit?: number;
  maxProfit?: number;
  minQuantity?: number;
  maxQuantity?: number;
}

export interface PaginationOptions {
  page?: number;
  pageSize?: number;
  sortBy?: keyof TradeOrder;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export abstract class ITradeOrderRepository {
  abstract findAll(
    filters?: TradeOrderFilters,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>>;

  abstract findById(id: string): Promise<TradeOrder | null>;

  abstract findByAccountId(
    accountId: string,
    filters?: Omit<TradeOrderFilters, 'accountId'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>>;

  abstract findByUserId(
    userId: string,
    filters?: Omit<TradeOrderFilters, 'userId'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>>;

  abstract findByStatus(
    status: OrderStatus,
    filters?: Omit<TradeOrderFilters, 'status'>,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<TradeOrder>>;

  abstract save(order: TradeOrder): Promise<TradeOrder>;

  abstract update(id: string, order: Partial<TradeOrder>): Promise<TradeOrder>;

  abstract delete(id: string): Promise<void>;

  abstract count(filters?: TradeOrderFilters): Promise<number>;

  abstract exists(id: string): Promise<boolean>;
}
