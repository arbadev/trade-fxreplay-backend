import { Injectable } from '@nestjs/common';
import { OrderType, OrderSide } from '../entities/trade-order.entity';
import {
  InvalidOrderPriceException,
  PriceRequiredForOrderTypeException,
} from '../exceptions/order-exceptions';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

@Injectable()
export class OrderValidationService {
  validateOrderPrice(
    orderType: OrderType,
    orderSide: OrderSide,
    orderPrice: number | undefined,
    marketPrice: number,
  ): ValidationResult {
    // Market orders don't need price validation
    if (orderType === OrderType.MARKET) {
      return { isValid: true, errors: [] };
    }

    // Price is required for non-market orders
    if (orderPrice === undefined || orderPrice === null) {
      throw new PriceRequiredForOrderTypeException(orderType);
    }

    // Validate price based on order type and side
    const isValidPrice = this.isPriceValidForOrderType(
      orderType,
      orderSide,
      orderPrice,
      marketPrice,
    );

    if (!isValidPrice) {
      throw new InvalidOrderPriceException(
        orderType,
        orderSide,
        orderPrice,
        marketPrice,
      );
    }

    return { isValid: true, errors: [] };
  }

  private isPriceValidForOrderType(
    orderType: OrderType,
    orderSide: OrderSide,
    orderPrice: number,
    marketPrice: number,
  ): boolean {
    switch (orderType) {
      case OrderType.LIMIT:
        return this.validateLimitOrderPrice(orderSide, orderPrice, marketPrice);

      case OrderType.STOP:
      case OrderType.STOP_LIMIT:
        return this.validateStopOrderPrice(orderSide, orderPrice, marketPrice);

      case OrderType.MARKET:
        return true; // Market orders don't need price validation

      default:
        return false;
    }
  }

  private validateLimitOrderPrice(
    orderSide: OrderSide,
    orderPrice: number,
    marketPrice: number,
  ): boolean {
    if (orderSide === OrderSide.BUY) {
      // Buy limit: price must be LOWER than current market price
      return orderPrice < marketPrice;
    } else {
      // Sell limit: price must be HIGHER than current market price
      return orderPrice > marketPrice;
    }
  }

  private validateStopOrderPrice(
    orderSide: OrderSide,
    orderPrice: number,
    marketPrice: number,
  ): boolean {
    if (orderSide === OrderSide.BUY) {
      // Buy stop: price must be HIGHER than current market price
      return orderPrice > marketPrice;
    } else {
      // Sell stop: price must be LOWER than current market price
      return orderPrice < marketPrice;
    }
  }

  validateQuantity(quantity: number): ValidationResult {
    const errors: string[] = [];

    if (quantity <= 0) {
      errors.push('Quantity must be greater than 0');
    }

    if (quantity < 0.01) {
      errors.push('Minimum quantity is 0.01');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  validateStopLossAndTakeProfit(
    orderSide: OrderSide,
    orderPrice: number | undefined,
    stopLoss: number | undefined,
    takeProfit: number | undefined,
    marketPrice: number,
  ): ValidationResult {
    const errors: string[] = [];

    const referencePrice = orderPrice || marketPrice;

    if (stopLoss !== undefined) {
      if (orderSide === OrderSide.BUY && stopLoss >= referencePrice) {
        errors.push('Stop loss for buy orders must be below the order price');
      }
      if (orderSide === OrderSide.SELL && stopLoss <= referencePrice) {
        errors.push('Stop loss for sell orders must be above the order price');
      }
    }

    if (takeProfit !== undefined) {
      if (orderSide === OrderSide.BUY && takeProfit <= referencePrice) {
        errors.push('Take profit for buy orders must be above the order price');
      }
      if (orderSide === OrderSide.SELL && takeProfit >= referencePrice) {
        errors.push(
          'Take profit for sell orders must be below the order price',
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
