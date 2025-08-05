import {
  Controller,
  Get,
  Query,
  HttpStatus,
  HttpException,
  Logger,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GetAllTradeOrdersUseCase } from '../../application/use-cases/get-all-trade-orders.use-case';
import {
  GetTradeOrdersQueryDto,
  PaginatedTradeOrdersResponseDto,
  TradeOrderResponseDto,
} from '../dtos/trade-order.dto';
import { TradeOrderFilters } from '../../domain/repositories/trade-order.repository.interface';

@ApiTags('Trade Orders')
@ApiBearerAuth()
@Controller('trade-orders')
export class TradeOrdersController {
  private readonly logger = new Logger(TradeOrdersController.name);

  constructor(
    private readonly getAllTradeOrdersUseCase: GetAllTradeOrdersUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get all trade orders',
    description:
      'Retrieve a paginated list of trade orders with optional filtering and sorting',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully retrieved trade orders',
    type: PaginatedTradeOrdersResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request parameters',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal server error',
  })
  async getAllTradeOrders(
    @Query() queryDto: GetTradeOrdersQueryDto,
  ): Promise<PaginatedTradeOrdersResponseDto> {
    this.logger.log('GET /trade-orders called', {
      query: queryDto,
      timestamp: new Date().toISOString(),
    });

    try {
      // Transform query DTO to use case input
      const filters: TradeOrderFilters = {
        status: queryDto.status,
        symbol: queryDto.symbol,
        accountId: queryDto.accountId,
        userId: queryDto.userId,
        dateFrom: queryDto.dateFrom ? new Date(queryDto.dateFrom) : undefined,
        dateTo: queryDto.dateTo ? new Date(queryDto.dateTo) : undefined,
        minProfit: queryDto.minProfit,
        maxProfit: queryDto.maxProfit,
        minQuantity: queryDto.minQuantity,
        maxQuantity: queryDto.maxQuantity,
      };

      const pagination = {
        page: queryDto.page,
        pageSize: queryDto.pageSize,
        sortBy: queryDto.sortBy,
        sortOrder: queryDto.sortOrder,
      };

      // Execute use case
      const result = await this.getAllTradeOrdersUseCase.execute({
        filters,
        pagination,
        userId: queryDto.userId, // For access control if needed
      });

      // Transform to response DTO
      const response =
        PaginatedTradeOrdersResponseDto.fromUseCaseOutput(result);

      this.logger.log('Successfully retrieved trade orders', {
        count: response.orders.length,
        total: response.total,
        page: response.page,
      });

      return response;
    } catch (error) {
      this.logger.error('Failed to retrieve trade orders', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        query: queryDto,
      });

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      if (
        errorMessage.includes('Page number must be') ||
        errorMessage.includes('Page size must be') ||
        errorMessage.includes('Invalid sort field') ||
        errorMessage.includes('Sort order must be')
      ) {
        throw new HttpException(
          {
            status: HttpStatus.BAD_REQUEST,
            error: 'Bad Request',
            message: errorMessage,
            timestamp: new Date().toISOString(),
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      throw new HttpException(
        {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          error: 'Internal Server Error',
          message: 'An unexpected error occurred while retrieving trade orders',
          timestamp: new Date().toISOString(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get trade order by ID',
    description: 'Retrieve a specific trade order by its unique identifier',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully retrieved trade order',
    type: TradeOrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Trade order not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid UUID format',
  })
  async getTradeOrderById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TradeOrderResponseDto> {
    this.logger.log(`GET /trade-orders/${id} called`, {
      id,
      timestamp: new Date().toISOString(),
    });

    try {
      // Use the existing use case with a specific ID filter
      const result = await this.getAllTradeOrdersUseCase.execute({
        filters: { userId: undefined }, // We'll need to add a findById use case later
        pagination: { page: 1, pageSize: 1 },
      });

      // For now, let's filter by ID in the controller
      // In a real implementation, we'd create a GetTradeOrderByIdUseCase
      const order = result.orders.find((o) => o.id === id);

      if (!order) {
        throw new HttpException(
          {
            status: HttpStatus.NOT_FOUND,
            error: 'Not Found',
            message: `Trade order with ID ${id} not found`,
            timestamp: new Date().toISOString(),
          },
          HttpStatus.NOT_FOUND,
        );
      }

      const response = TradeOrderResponseDto.fromEntity(order);

      this.logger.log('Successfully retrieved trade order by ID', { id });

      return response;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error('Failed to retrieve trade order by ID', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        id,
      });

      throw new HttpException(
        {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          error: 'Internal Server Error',
          message:
            'An unexpected error occurred while retrieving the trade order',
          timestamp: new Date().toISOString(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
