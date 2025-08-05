import { OrderType, OrderSide } from '../entities/trade-order.entity';

export class InvalidOrderPriceException extends Error {
  constructor(
    orderType: OrderType,
    orderSide: OrderSide,
    orderPrice: number,
    marketPrice: number,
  ) {
    const direction = InvalidOrderPriceException.getExpectedDirection(
      orderType,
      orderSide,
    );
    super(
      `Invalid ${orderType} ${orderSide} order price ${orderPrice}. ` +
        `Market price is ${marketPrice}. ${orderType} ${orderSide} orders must have price ${direction} market price.`,
    );
    this.name = 'InvalidOrderPriceException';
  }

  private static getExpectedDirection(
    orderType: OrderType,
    orderSide: OrderSide,
  ): string {
    if (orderType === OrderType.LIMIT) {
      return orderSide === OrderSide.BUY ? 'below' : 'above';
    }
    if (orderType === OrderType.STOP || orderType === OrderType.STOP_LIMIT) {
      return orderSide === OrderSide.BUY ? 'above' : 'below';
    }
    return '';
  }
}

export class UnsupportedSymbolException extends Error {
  constructor(symbol: string, supportedSymbols: string[]) {
    super(
      `Symbol "${symbol}" is not supported. Available symbols: ${supportedSymbols.join(', ')}`,
    );
    this.name = 'UnsupportedSymbolException';
  }
}

export class MarketPriceNotFoundException extends Error {
  constructor(symbol: string) {
    super(`Current market price not found for symbol "${symbol}"`);
    this.name = 'MarketPriceNotFoundException';
  }
}

export class PriceRequiredForOrderTypeException extends Error {
  constructor(orderType: OrderType) {
    super(`Price is required for ${orderType} orders`);
    this.name = 'PriceRequiredForOrderTypeException';
  }
}
