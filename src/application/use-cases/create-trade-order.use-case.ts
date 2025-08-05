import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  TradeOrder,
  OrderType,
  OrderSide,
  OrderStatus,
} from '../../domain/entities/trade-order.entity';
import { ITradeOrderRepository } from '../../domain/repositories/trade-order.repository.interface';
import { IMarketPriceRepository } from '../../domain/repositories/market-price.repository.interface';
import { OrderValidationService } from '../../domain/services/order-validation.service';
import {
  UnsupportedSymbolException,
  MarketPriceNotFoundException,
} from '../../domain/exceptions/order-exceptions';

export interface CreateTradeOrderInput {
  symbol: string;
  type: OrderType;
  side: OrderSide;
  quantity: number;
  price?: number;
  stopLoss?: number;
  takeProfit?: number;
  accountId: string;
  userId: string;
}

export interface CreateTradeOrderOutput {
  order: TradeOrder;
}

@Injectable()
export class CreateTradeOrderUseCase {
  constructor(
    private readonly tradeOrderRepository: ITradeOrderRepository,
    private readonly marketPriceRepository: IMarketPriceRepository,
    private readonly orderValidationService: OrderValidationService,
  ) {}

  async execute(input: CreateTradeOrderInput): Promise<CreateTradeOrderOutput> {
    // 1. Validate symbol exists in market
    const isSymbolSupported =
      await this.marketPriceRepository.isSymbolSupported(
        input.symbol.toUpperCase(),
      );

    if (!isSymbolSupported) {
      const supportedSymbols =
        await this.marketPriceRepository.getSupportedSymbols();
      throw new UnsupportedSymbolException(input.symbol, supportedSymbols);
    }

    // 2. Get current market price for validation
    let marketPrice: number | null = null;
    if (input.type !== OrderType.MARKET) {
      const currentPrice = await this.marketPriceRepository.getCurrentPrice(
        input.symbol.toUpperCase(),
      );

      if (!currentPrice) {
        throw new MarketPriceNotFoundException(input.symbol);
      }

      marketPrice = currentPrice.price;
    }

    // 3. Validate quantity
    const quantityValidation = this.orderValidationService.validateQuantity(
      input.quantity,
    );
    if (!quantityValidation.isValid) {
      throw new Error(quantityValidation.errors.join(', '));
    }

    // 4. Validate order price against market price based on type/side
    if (marketPrice !== null) {
      this.orderValidationService.validateOrderPrice(
        input.type,
        input.side,
        input.price,
        marketPrice,
      );

      // 5. Validate stop loss and take profit
      const slTpValidation =
        this.orderValidationService.validateStopLossAndTakeProfit(
          input.side,
          input.price,
          input.stopLoss,
          input.takeProfit,
          marketPrice,
        );

      if (!slTpValidation.isValid) {
        throw new Error(slTpValidation.errors.join(', '));
      }
    }

    // 6. Create trade order entity with auto-generated fields
    const now = new Date();
    const tradeOrderData = {
      id: uuidv4(),
      symbol: input.symbol.toUpperCase(),
      type: input.type,
      side: input.side,
      quantity: input.quantity,
      price: input.price,
      stopLoss: input.stopLoss,
      takeProfit: input.takeProfit,
      status: OrderStatus.PENDING,
      createdAt: now,
      updatedAt: now,
      commission: 0,
      swap: 0,
      accountId: input.accountId,
      userId: input.userId,
    };

    const tradeOrder = new TradeOrder(tradeOrderData);

    // 7. Save to repository
    const savedOrder = await this.tradeOrderRepository.save(tradeOrder);

    return {
      order: savedOrder,
    };
  }
}
