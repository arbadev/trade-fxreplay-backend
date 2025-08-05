import {
  MarketPrice,
  MarketPriceCollection,
} from '../value-objects/market-price.value-object';

export abstract class IMarketPriceRepository {
  abstract getCurrentPrice(symbol: string): Promise<MarketPrice | null>;
  abstract getCurrentPrices(symbols: string[]): Promise<MarketPriceCollection>;
  abstract getAllCurrentPrices(): Promise<MarketPriceCollection>;
  abstract isSymbolSupported(symbol: string): Promise<boolean>;
  abstract getSupportedSymbols(): Promise<string[]>;
}
