import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsEnum,
  IsString,
  IsNumber,
  IsDateString,
  IsArray,
  IsNotEmpty,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import {
  OrderType,
  OrderSide,
  OrderStatus,
  TradeOrder,
} from '../../domain/entities/trade-order.entity';

export class CreateTradeOrderRequestDto {
  @ApiProperty({
    description: 'Currency pair symbol',
    example: 'BTCUSD',
    enum: ['BTCUSD', 'EURUSD', 'ETHUSD'],
  })
  @IsString()
  @IsNotEmpty()
  symbol: string;

  @ApiProperty({
    enum: OrderType,
    description: 'Type of the order',
    example: OrderType.LIMIT,
  })
  @IsEnum(OrderType)
  type: OrderType;

  @ApiProperty({
    enum: OrderSide,
    description: 'Buy or sell side',
    example: OrderSide.BUY,
  })
  @IsEnum(OrderSide)
  side: OrderSide;

  @ApiProperty({
    description: 'Order quantity',
    minimum: 0.01,
    example: 1.0,
  })
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @ApiPropertyOptional({
    description:
      'Order price for limit/stop orders. Required for LIMIT, STOP, and STOP_LIMIT orders.',
    example: 100000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({
    description: 'Stop loss price',
    example: 99000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stopLoss?: number;

  @ApiPropertyOptional({
    description: 'Take profit price',
    example: 101000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  takeProfit?: number;

  @ApiProperty({
    description: 'Associated account ID',
    example: 'acc-123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Order owner user ID',
    example: 'usr-123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;
}

export class TradeOrderResponseDto {
  @ApiProperty({ description: 'Unique identifier of the trade order' })
  id: string;

  @ApiProperty({ description: 'Currency pair symbol', example: 'EUR/USD' })
  symbol: string;

  @ApiProperty({ enum: OrderType, description: 'Type of the order' })
  type: OrderType;

  @ApiProperty({ enum: OrderSide, description: 'Buy or sell side' })
  side: OrderSide;

  @ApiProperty({ description: 'Order quantity in lots' })
  quantity: number;

  @ApiPropertyOptional({ description: 'Order price for limit/stop orders' })
  price?: number;

  @ApiPropertyOptional({ description: 'Stop loss price' })
  stopLoss?: number;

  @ApiPropertyOptional({ description: 'Take profit price' })
  takeProfit?: number;

  @ApiProperty({ enum: OrderStatus, description: 'Current order status' })
  status: OrderStatus;

  @ApiProperty({ description: 'Order creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Order execution timestamp' })
  filledAt?: string;

  @ApiPropertyOptional({ description: 'Actual execution price' })
  filledPrice?: number;

  @ApiPropertyOptional({ description: 'Filled quantity' })
  filledQuantity?: number;

  @ApiProperty({ description: 'Trading commission' })
  commission: number;

  @ApiProperty({ description: 'Swap/overnight fees' })
  swap: number;

  @ApiPropertyOptional({ description: 'Realized profit/loss' })
  profit?: number;

  @ApiProperty({ description: 'Associated account ID' })
  accountId: string;

  @ApiProperty({ description: 'Order owner user ID' })
  userId: string;

  @ApiProperty({ description: 'Whether the order is currently active' })
  isActive: boolean;

  @ApiProperty({ description: 'Whether the order is closed' })
  isClosed: boolean;

  static fromEntity(entity: TradeOrder): TradeOrderResponseDto {
    return {
      id: entity.id,
      symbol: entity.symbol,
      type: entity.type,
      side: entity.side,
      quantity: entity.quantity,
      price: entity.price,
      stopLoss: entity.stopLoss,
      takeProfit: entity.takeProfit,
      status: entity.status,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
      filledAt: entity.filledAt?.toISOString(),
      filledPrice: entity.filledPrice,
      filledQuantity: entity.filledQuantity,
      commission: entity.commission,
      swap: entity.swap,
      profit: entity.profit,
      accountId: entity.accountId,
      userId: entity.userId,
      isActive: entity.isActive(),
      isClosed: entity.isClosed(),
    };
  }
}

export class GetTradeOrdersQueryDto {
  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Filter by order status',
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(OrderStatus, { each: true })
  @Transform(
    ({ value }) => (Array.isArray(value) ? value : [value]) as OrderStatus[],
  )
  status?: OrderStatus[];

  @ApiPropertyOptional({
    description: 'Filter by currency pair symbols',
    isArray: true,
    example: ['EUR/USD', 'GBP/USD'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(
    ({ value }) => (Array.isArray(value) ? value : [value]) as string[],
  )
  symbol?: string[];

  @ApiPropertyOptional({ description: 'Filter by account ID' })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({
    description: 'Filter orders created after this date',
    example: '2024-01-01T00:00:00Z',
  })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({
    description: 'Filter orders created before this date',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({
    description:
      'Filter orders with profit greater than or equal to this value',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  minProfit?: number;

  @ApiPropertyOptional({
    description: 'Filter orders with profit less than or equal to this value',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxProfit?: number;

  @ApiPropertyOptional({
    description:
      'Filter orders with quantity greater than or equal to this value',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  minQuantity?: number;

  @ApiPropertyOptional({
    description: 'Filter orders with quantity less than or equal to this value',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  maxQuantity?: number;

  @ApiPropertyOptional({ description: 'Page number', example: 1, default: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 50,
    default: 50,
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(200)
  pageSize?: number;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    enum: [
      'id',
      'symbol',
      'createdAt',
      'updatedAt',
      'filledAt',
      'status',
      'quantity',
      'price',
      'profit',
    ],
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  @IsIn([
    'id',
    'symbol',
    'createdAt',
    'updatedAt',
    'filledAt',
    'status',
    'quantity',
    'price',
    'profit',
  ])
  sortBy?: keyof TradeOrder;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
  })
  @IsOptional()
  @IsString()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC';
}

export class PaginatedTradeOrdersResponseDto {
  @ApiProperty({
    type: [TradeOrderResponseDto],
    description: 'Array of trade orders',
  })
  orders: TradeOrderResponseDto[];

  @ApiProperty({ description: 'Total number of orders matching the criteria' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  pageSize: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;

  @ApiProperty({ description: 'Whether there is a next page' })
  hasNext: boolean;

  @ApiProperty({ description: 'Whether there is a previous page' })
  hasPrevious: boolean;

  static fromUseCaseOutput(output: {
    orders: TradeOrder[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }): PaginatedTradeOrdersResponseDto {
    return {
      orders: output.orders.map((order) =>
        TradeOrderResponseDto.fromEntity(order),
      ),
      total: output.total,
      page: output.page,
      pageSize: output.pageSize,
      totalPages: output.totalPages,
      hasNext: output.page < output.totalPages,
      hasPrevious: output.page > 1,
    };
  }
}
