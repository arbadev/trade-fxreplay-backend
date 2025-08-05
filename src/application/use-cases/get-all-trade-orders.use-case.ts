import { Injectable, Logger } from '@nestjs/common';
import {
  ITradeOrderRepository,
  TradeOrderFilters,
  PaginationOptions,
  PaginatedResult,
} from '../../domain/repositories/trade-order.repository.interface';
import { TradeOrder } from '../../domain/entities/trade-order.entity';

export interface GetAllTradeOrdersInput {
  filters?: TradeOrderFilters;
  pagination?: PaginationOptions;
  userId?: string;
}

export interface GetAllTradeOrdersOutput {
  orders: TradeOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class GetAllTradeOrdersUseCase {
  private readonly logger = new Logger(GetAllTradeOrdersUseCase.name);

  constructor(private readonly tradeOrderRepository: ITradeOrderRepository) {}

  async execute(
    input: GetAllTradeOrdersInput = {},
  ): Promise<GetAllTradeOrdersOutput> {
    this.logger.log('Executing GetAllTradeOrdersUseCase', {
      userId: input.userId,
      hasFilters: !!input.filters,
      hasPagination: !!input.pagination,
    });

    try {
      const { filters = {}, pagination = {} } = input;

      // Apply user-specific filtering if userId is provided
      if (input.userId) {
        filters.userId = input.userId;
      }

      // Set default pagination if not provided
      const paginationWithDefaults: PaginationOptions = {
        page: 1,
        pageSize: 50,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
        ...pagination,
      };

      // Validate pagination parameters
      this.validatePaginationOptions(paginationWithDefaults);

      // Retrieve orders from repository
      const result: PaginatedResult<TradeOrder> =
        await this.tradeOrderRepository.findAll(
          filters,
          paginationWithDefaults,
        );

      this.logger.log('Successfully retrieved trade orders', {
        count: result.data.length,
        total: result.total,
        page: result.page,
      });

      return {
        orders: result.data,
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      };
    } catch (error) {
      this.logger.error('Failed to retrieve trade orders', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        userId: input.userId,
      });

      throw new Error(
        `Failed to retrieve trade orders: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private validatePaginationOptions(pagination: PaginationOptions): void {
    if (pagination.page && pagination.page < 1) {
      throw new Error('Page number must be greater than 0');
    }

    if (
      pagination.pageSize &&
      (pagination.pageSize < 1 || pagination.pageSize > 200)
    ) {
      throw new Error('Page size must be between 1 and 200');
    }

    const validSortFields: (keyof TradeOrder)[] = [
      'id',
      'symbol',
      'createdAt',
      'updatedAt',
      'filledAt',
      'status',
      'quantity',
      'price',
      'profit',
    ];

    if (pagination.sortBy && !validSortFields.includes(pagination.sortBy)) {
      throw new Error(`Invalid sort field: ${pagination.sortBy}`);
    }

    if (
      pagination.sortOrder &&
      !['ASC', 'DESC'].includes(pagination.sortOrder)
    ) {
      throw new Error('Sort order must be ASC or DESC');
    }
  }
}
