import { Module } from '@nestjs/common';
import { TradeOrdersController } from './presentation/controllers/trade-orders.controller';
import { GetAllTradeOrdersUseCase } from './application/use-cases/get-all-trade-orders.use-case';
import { ITradeOrderRepository } from './domain/repositories/trade-order.repository.interface';
import { JsonTradeOrderRepository } from './infrastructure/repositories/json-trade-order.repository';

@Module({
  controllers: [TradeOrdersController],
  providers: [
    GetAllTradeOrdersUseCase,
    {
      provide: ITradeOrderRepository,
      useClass: JsonTradeOrderRepository,
    },
  ],
  exports: [GetAllTradeOrdersUseCase, ITradeOrderRepository],
})
export class TradeOrderModule {}
