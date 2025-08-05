import { Module } from '@nestjs/common';
import { TradeOrdersController } from './presentation/controllers/trade-orders.controller';
import { GetAllTradeOrdersUseCase } from './application/use-cases/get-all-trade-orders.use-case';
import { CreateTradeOrderUseCase } from './application/use-cases/create-trade-order.use-case';
import { ITradeOrderRepository } from './domain/repositories/trade-order.repository.interface';
import { IMarketPriceRepository } from './domain/repositories/market-price.repository.interface';
import { JsonTradeOrderRepository } from './infrastructure/repositories/json-trade-order.repository';
import { MockMarketPriceRepository } from './infrastructure/repositories/mock-market-price.repository';
import { OrderValidationService } from './domain/services/order-validation.service';

@Module({
  controllers: [TradeOrdersController],
  providers: [
    GetAllTradeOrdersUseCase,
    CreateTradeOrderUseCase,
    OrderValidationService,
    {
      provide: ITradeOrderRepository,
      useClass: JsonTradeOrderRepository,
    },
    {
      provide: IMarketPriceRepository,
      useClass: MockMarketPriceRepository,
    },
  ],
  exports: [
    GetAllTradeOrdersUseCase,
    CreateTradeOrderUseCase,
    ITradeOrderRepository,
    IMarketPriceRepository,
    OrderValidationService,
  ],
})
export class TradeOrderModule {}
