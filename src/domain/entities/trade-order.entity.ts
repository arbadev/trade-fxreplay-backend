export enum OrderType {
  MARKET = 'market',
  LIMIT = 'limit',
  STOP = 'stop',
  STOP_LIMIT = 'stop_limit',
}

export enum OrderSide {
  BUY = 'buy',
  SELL = 'sell',
}

export enum OrderStatus {
  PENDING = 'pending',
  FILLED = 'filled',
  PARTIALLY_FILLED = 'partially_filled',
  CANCELLED = 'cancelled',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export class TradeOrder {
  id: string;
  symbol: string;
  type: OrderType;
  side: OrderSide;
  quantity: number;
  price?: number;
  stopLoss?: number;
  takeProfit?: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  filledAt?: Date;
  filledPrice?: number;
  filledQuantity?: number;
  commission: number;
  swap: number;
  profit?: number;
  accountId: string;
  userId: string;

  constructor(params: Partial<TradeOrder>) {
    Object.assign(this, params);
    this.validateEntity();
  }

  private validateEntity(): void {
    if (!this.id) {
      throw new Error('Trade order ID is required');
    }

    if (!this.symbol) {
      throw new Error('Symbol is required');
    }

    if (!this.accountId) {
      throw new Error('Account ID is required');
    }

    if (!this.userId) {
      throw new Error('User ID is required');
    }

    if (this.quantity <= 0) {
      throw new Error('Quantity must be greater than 0');
    }

    if (this.type === OrderType.LIMIT && !this.price) {
      throw new Error('Price is required for limit orders');
    }

    if (this.type === OrderType.STOP && !this.price) {
      throw new Error('Price is required for stop orders');
    }

    if (this.type === OrderType.STOP_LIMIT && !this.price) {
      throw new Error('Price is required for stop limit orders');
    }
  }

  isActive(): boolean {
    return (
      this.status === OrderStatus.PENDING ||
      this.status === OrderStatus.PARTIALLY_FILLED
    );
  }

  isClosed(): boolean {
    return (
      this.status === OrderStatus.FILLED ||
      this.status === OrderStatus.CANCELLED ||
      this.status === OrderStatus.REJECTED ||
      this.status === OrderStatus.EXPIRED
    );
  }

  calculateProfit(): number {
    if (!this.filledPrice || !this.filledQuantity) {
      return 0;
    }

    const priceDirection = this.side === OrderSide.BUY ? 1 : -1;
    const currentPrice = this.filledPrice;
    const entryPrice = this.price || this.filledPrice;

    return (
      (currentPrice - entryPrice) * priceDirection * this.filledQuantity -
      this.commission -
      this.swap
    );
  }

  updateStatus(newStatus: OrderStatus): void {
    if (this.isClosed() && newStatus !== this.status) {
      throw new Error('Cannot update status of a closed order');
    }

    this.status = newStatus;
    this.updatedAt = new Date();

    if (newStatus === OrderStatus.FILLED && !this.filledAt) {
      this.filledAt = new Date();
    }
  }

  fill(price: number, quantity?: number): void {
    if (this.status === OrderStatus.FILLED) {
      throw new Error('Order is already filled');
    }

    const fillQuantity = quantity || this.quantity;

    if (fillQuantity > this.quantity) {
      throw new Error('Fill quantity cannot exceed order quantity');
    }

    this.filledPrice = price;
    this.filledQuantity = (this.filledQuantity || 0) + fillQuantity;

    if (this.filledQuantity >= this.quantity) {
      this.updateStatus(OrderStatus.FILLED);
    } else {
      this.updateStatus(OrderStatus.PARTIALLY_FILLED);
    }

    this.profit = this.calculateProfit();
  }
}
