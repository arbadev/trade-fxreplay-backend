export class MarketPrice {
  constructor(
    public readonly symbol: string,
    public readonly price: number,
    public readonly timestamp: Date = new Date(),
  ) {
    this.validatePrice();
  }

  private validatePrice(): void {
    if (this.price <= 0) {
      throw new Error('Market price must be greater than 0');
    }

    if (!this.symbol || this.symbol.trim().length === 0) {
      throw new Error('Symbol is required');
    }
  }

  isExpired(maxAgeMs: number = 60000): boolean {
    const now = new Date();
    return now.getTime() - this.timestamp.getTime() > maxAgeMs;
  }
}

export class MarketPriceCollection {
  constructor(private readonly prices: Map<string, MarketPrice>) {}

  getPrice(symbol: string): MarketPrice | null {
    return this.prices.get(symbol.toUpperCase()) || null;
  }

  hasSymbol(symbol: string): boolean {
    return this.prices.has(symbol.toUpperCase());
  }

  getAvailableSymbols(): string[] {
    return Array.from(this.prices.keys());
  }

  getPriceValue(symbol: string): number | null {
    const marketPrice = this.getPrice(symbol);
    return marketPrice ? marketPrice.price : null;
  }

  isEmpty(): boolean {
    return this.prices.size === 0;
  }

  size(): number {
    return this.prices.size;
  }

  static fromArray(marketPrices: MarketPrice[]): MarketPriceCollection {
    const pricesMap = new Map<string, MarketPrice>();
    marketPrices.forEach((price) => {
      pricesMap.set(price.symbol.toUpperCase(), price);
    });
    return new MarketPriceCollection(pricesMap);
  }
}
