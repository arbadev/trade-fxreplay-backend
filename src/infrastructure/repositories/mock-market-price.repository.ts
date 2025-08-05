import { Injectable } from '@nestjs/common';
import { IMarketPriceRepository } from '../../domain/repositories/market-price.repository.interface';
import {
  MarketPrice,
  MarketPriceCollection,
} from '../../domain/value-objects/market-price.value-object';

@Injectable()
export class MockMarketPriceRepository implements IMarketPriceRepository {
  private readonly marketPrices = new Map<string, MarketPrice>([
    ['BTCUSD', new MarketPrice('BTCUSD', 100150.4)],
    ['EURUSD', new MarketPrice('EURUSD', 1.035)],
    ['ETHUSD', new MarketPrice('ETHUSD', 3310)],
  ]);

  async getCurrentPrice(symbol: string): Promise<MarketPrice | null> {
    const normalizedSymbol = symbol.toUpperCase();
    return Promise.resolve(this.marketPrices.get(normalizedSymbol) || null);
  }

  async getCurrentPrices(symbols: string[]): Promise<MarketPriceCollection> {
    const requestedPrices = new Map<string, MarketPrice>();

    for (const symbol of symbols) {
      const normalizedSymbol = symbol.toUpperCase();
      const price = this.marketPrices.get(normalizedSymbol);
      if (price) {
        requestedPrices.set(normalizedSymbol, price);
      }
    }

    return Promise.resolve(new MarketPriceCollection(requestedPrices));
  }

  async getAllCurrentPrices(): Promise<MarketPriceCollection> {
    return Promise.resolve(
      new MarketPriceCollection(new Map(this.marketPrices)),
    );
  }

  async isSymbolSupported(symbol: string): Promise<boolean> {
    const normalizedSymbol = symbol.toUpperCase();
    return Promise.resolve(this.marketPrices.has(normalizedSymbol));
  }

  async getSupportedSymbols(): Promise<string[]> {
    return Promise.resolve(Array.from(this.marketPrices.keys()));
  }

  // Method to update market prices for testing or dynamic updates
  updatePrice(symbol: string, price: number): void {
    const normalizedSymbol = symbol.toUpperCase();
    if (this.marketPrices.has(normalizedSymbol)) {
      this.marketPrices.set(
        normalizedSymbol,
        new MarketPrice(normalizedSymbol, price),
      );
    }
  }

  // Method to add new symbols for testing
  addSymbol(symbol: string, price: number): void {
    const normalizedSymbol = symbol.toUpperCase();
    this.marketPrices.set(
      normalizedSymbol,
      new MarketPrice(normalizedSymbol, price),
    );
  }

  // Method to remove symbols for testing
  removeSymbol(symbol: string): void {
    const normalizedSymbol = symbol.toUpperCase();
    this.marketPrices.delete(normalizedSymbol);
  }
}
