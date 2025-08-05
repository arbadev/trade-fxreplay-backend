import { Test, TestingModule } from '@nestjs/testing';
import {
  CreateTradeOrderUseCase,
  CreateTradeOrderInput,
} from './create-trade-order.use-case';
import { ITradeOrderRepository } from '../../domain/repositories/trade-order.repository.interface';
import { IMarketPriceRepository } from '../../domain/repositories/market-price.repository.interface';
import { OrderValidationService } from '../../domain/services/order-validation.service';
import {
  TradeOrder,
  OrderType,
  OrderSide,
  OrderStatus,
} from '../../domain/entities/trade-order.entity';
import { MarketPrice } from '../../domain/value-objects/market-price.value-object';
import {
  UnsupportedSymbolException,
  MarketPriceNotFoundException,
  InvalidOrderPriceException,
  PriceRequiredForOrderTypeException,
} from '../../domain/exceptions/order-exceptions';

describe('CreateTradeOrderUseCase', () => {
  let useCase: CreateTradeOrderUseCase;
  let mockTradeOrderRepository: jest.Mocked<ITradeOrderRepository>;
  let mockMarketPriceRepository: jest.Mocked<IMarketPriceRepository>;
  let mockOrderValidationService: jest.Mocked<OrderValidationService>;

  // Test data based on mock market prices
  const marketPrices = {
    BTCUSD: 100150.4,
    EURUSD: 1.035,
    ETHUSD: 3310,
  };

  const validBuyLimit: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.LIMIT,
    side: OrderSide.BUY,
    quantity: 1.0,
    price: 100000, // Below market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const invalidBuyLimit: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.LIMIT,
    side: OrderSide.BUY,
    quantity: 1.0,
    price: 101000, // Above market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const validSellLimit: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.LIMIT,
    side: OrderSide.SELL,
    quantity: 1.0,
    price: 101000, // Above market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const invalidSellLimit: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.LIMIT,
    side: OrderSide.SELL,
    quantity: 1.0,
    price: 100000, // Below market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const validBuyStop: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.STOP,
    side: OrderSide.BUY,
    quantity: 1.0,
    price: 101000, // Above market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const invalidBuyStop: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.STOP,
    side: OrderSide.BUY,
    quantity: 1.0,
    price: 100000, // Below market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const validSellStop: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.STOP,
    side: OrderSide.SELL,
    quantity: 1.0,
    price: 100000, // Below market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const invalidSellStop: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.STOP,
    side: OrderSide.SELL,
    quantity: 1.0,
    price: 101000, // Above market 100150.4
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  const validMarketOrder: CreateTradeOrderInput = {
    symbol: 'BTCUSD',
    type: OrderType.MARKET,
    side: OrderSide.BUY,
    quantity: 1.0,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  };

  beforeEach(async () => {
    const mockTradeOrderRepo = {
      save: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      findByAccountId: jest.fn(),
      findByUserId: jest.fn(),
      findByStatus: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      exists: jest.fn(),
    };

    const mockMarketPriceRepo = {
      getCurrentPrice: jest.fn(),
      getCurrentPrices: jest.fn(),
      getAllCurrentPrices: jest.fn(),
      isSymbolSupported: jest.fn(),
      getSupportedSymbols: jest.fn(),
    };

    const mockValidationService = {
      validateOrderPrice: jest.fn(),
      validateQuantity: jest.fn(),
      validateStopLossAndTakeProfit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateTradeOrderUseCase,
        {
          provide: ITradeOrderRepository,
          useValue: mockTradeOrderRepo,
        },
        {
          provide: IMarketPriceRepository,
          useValue: mockMarketPriceRepo,
        },
        {
          provide: OrderValidationService,
          useValue: mockValidationService,
        },
      ],
    }).compile();

    useCase = module.get<CreateTradeOrderUseCase>(CreateTradeOrderUseCase);
    mockTradeOrderRepository = module.get(ITradeOrderRepository);
    mockMarketPriceRepository = module.get(IMarketPriceRepository);
    mockOrderValidationService = module.get(OrderValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Symbol Validation', () => {
    it('should successfully create order for supported symbol', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyLimit.accountId,
        userId: validBuyLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validBuyLimit);

      // Assert
      expect(mockMarketPriceRepository.isSymbolSupported).toHaveBeenCalledWith(
        'BTCUSD',
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should throw UnsupportedSymbolException for unsupported symbol', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(false);
      mockMarketPriceRepository.getSupportedSymbols.mockResolvedValue([
        'BTCUSD',
        'EURUSD',
        'ETHUSD',
      ]);

      const invalidInput: CreateTradeOrderInput = {
        ...validBuyLimit,
        symbol: 'INVALID',
      };

      // Act & Assert
      await expect(useCase.execute(invalidInput)).rejects.toThrow(
        UnsupportedSymbolException,
      );
      expect(mockMarketPriceRepository.isSymbolSupported).toHaveBeenCalledWith(
        'INVALID',
      );
      expect(mockMarketPriceRepository.getSupportedSymbols).toHaveBeenCalled();
    });

    it('should handle case-insensitive symbol validation', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyLimit.accountId,
        userId: validBuyLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      const lowercaseInput: CreateTradeOrderInput = {
        ...validBuyLimit,
        symbol: 'btcusd',
      };

      // Act
      const result = await useCase.execute(lowercaseInput);

      // Assert
      expect(mockMarketPriceRepository.isSymbolSupported).toHaveBeenCalledWith(
        'BTCUSD',
      );
      expect(result.order.symbol).toBe('BTCUSD');
    });
  });

  describe('Market Price Validation', () => {
    it('should throw MarketPriceNotFoundException when price not found', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(null);

      // Act & Assert
      await expect(useCase.execute(validBuyLimit)).rejects.toThrow(
        MarketPriceNotFoundException,
      );
      expect(mockMarketPriceRepository.getCurrentPrice).toHaveBeenCalledWith(
        'BTCUSD',
      );
    });

    it('should not fetch market price for market orders', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.MARKET,
        side: OrderSide.BUY,
        quantity: 1.0,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validMarketOrder.accountId,
        userId: validMarketOrder.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validMarketOrder);

      // Assert
      expect(mockMarketPriceRepository.getCurrentPrice).not.toHaveBeenCalled();
      expect(result.order).toEqual(expectedOrder);
    });
  });

  describe('Limit Order Validation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should create buy limit order below market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyLimit.accountId,
        userId: validBuyLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validBuyLimit);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.BUY,
        100000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should reject buy limit order above market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockImplementation(() => {
        throw new InvalidOrderPriceException(
          OrderType.LIMIT,
          OrderSide.BUY,
          101000,
          marketPrices.BTCUSD,
        );
      });

      // Act & Assert
      await expect(useCase.execute(invalidBuyLimit)).rejects.toThrow(
        InvalidOrderPriceException,
      );
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.BUY,
        101000,
        marketPrices.BTCUSD,
      );
    });

    it('should create sell limit order above market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.SELL,
        quantity: 1.0,
        price: 101000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validSellLimit.accountId,
        userId: validSellLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validSellLimit);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.SELL,
        101000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should reject sell limit order below market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockImplementation(() => {
        throw new InvalidOrderPriceException(
          OrderType.LIMIT,
          OrderSide.SELL,
          100000,
          marketPrices.BTCUSD,
        );
      });

      // Act & Assert
      await expect(useCase.execute(invalidSellLimit)).rejects.toThrow(
        InvalidOrderPriceException,
      );
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.SELL,
        100000,
        marketPrices.BTCUSD,
      );
    });

    it('should reject limit order without price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockImplementation(() => {
        throw new PriceRequiredForOrderTypeException(OrderType.LIMIT);
      });

      const limitOrderWithoutPrice: CreateTradeOrderInput = {
        ...validBuyLimit,
        price: undefined,
      };

      // Act & Assert
      await expect(useCase.execute(limitOrderWithoutPrice)).rejects.toThrow(
        PriceRequiredForOrderTypeException,
      );
    });
  });

  describe('Stop Order Validation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should create buy stop order above market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.STOP,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 101000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyStop.accountId,
        userId: validBuyStop.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validBuyStop);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP,
        OrderSide.BUY,
        101000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should reject buy stop order below market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockImplementation(() => {
        throw new InvalidOrderPriceException(
          OrderType.STOP,
          OrderSide.BUY,
          100000,
          marketPrices.BTCUSD,
        );
      });

      // Act & Assert
      await expect(useCase.execute(invalidBuyStop)).rejects.toThrow(
        InvalidOrderPriceException,
      );
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP,
        OrderSide.BUY,
        100000,
        marketPrices.BTCUSD,
      );
    });

    it('should create sell stop order below market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.STOP,
        side: OrderSide.SELL,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validSellStop.accountId,
        userId: validSellStop.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validSellStop);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP,
        OrderSide.SELL,
        100000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should reject sell stop order above market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockImplementation(() => {
        throw new InvalidOrderPriceException(
          OrderType.STOP,
          OrderSide.SELL,
          101000,
          marketPrices.BTCUSD,
        );
      });

      // Act & Assert
      await expect(useCase.execute(invalidSellStop)).rejects.toThrow(
        InvalidOrderPriceException,
      );
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP,
        OrderSide.SELL,
        101000,
        marketPrices.BTCUSD,
      );
    });
  });

  describe('Stop Limit Order Validation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should create buy stop limit order above market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const buyStopLimit: CreateTradeOrderInput = {
        ...validBuyStop,
        type: OrderType.STOP_LIMIT,
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.STOP_LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 101000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: buyStopLimit.accountId,
        userId: buyStopLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(buyStopLimit);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP_LIMIT,
        OrderSide.BUY,
        101000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should create sell stop limit order below market price', async () => {
      // Arrange
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const sellStopLimit: CreateTradeOrderInput = {
        ...validSellStop,
        type: OrderType.STOP_LIMIT,
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.STOP_LIMIT,
        side: OrderSide.SELL,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: sellStopLimit.accountId,
        userId: sellStopLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(sellStopLimit);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.STOP_LIMIT,
        OrderSide.SELL,
        100000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });
  });

  describe('Quantity Validation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should throw error for invalid quantity', async () => {
      // Arrange
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: false,
        errors: ['Quantity must be greater than 0'],
      });

      const invalidQuantityOrder: CreateTradeOrderInput = {
        ...validBuyLimit,
        quantity: 0,
      };

      // Act & Assert
      await expect(useCase.execute(invalidQuantityOrder)).rejects.toThrow(
        'Quantity must be greater than 0',
      );
      expect(mockOrderValidationService.validateQuantity).toHaveBeenCalledWith(
        0,
      );
    });

    it('should pass validation for valid quantity', async () => {
      // Arrange
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyLimit.accountId,
        userId: validBuyLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validBuyLimit);

      // Assert
      expect(mockOrderValidationService.validateQuantity).toHaveBeenCalledWith(
        1.0,
      );
      expect(result.order).toEqual(expectedOrder);
    });
  });

  describe('Stop Loss and Take Profit Validation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should pass validation for valid stop loss and take profit', async () => {
      // Arrange
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const orderWithSlTp: CreateTradeOrderInput = {
        ...validBuyLimit,
        stopLoss: 99000,
        takeProfit: 101000,
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        stopLoss: 99000,
        takeProfit: 101000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: orderWithSlTp.accountId,
        userId: orderWithSlTp.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(orderWithSlTp);

      // Assert
      expect(
        mockOrderValidationService.validateStopLossAndTakeProfit,
      ).toHaveBeenCalledWith(
        OrderSide.BUY,
        100000,
        99000,
        101000,
        marketPrices.BTCUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should throw error for invalid stop loss and take profit', async () => {
      // Arrange
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: false,
        errors: ['Stop loss for buy orders must be below the order price'],
      });

      const orderWithInvalidSlTp: CreateTradeOrderInput = {
        ...validBuyLimit,
        stopLoss: 101000, // Invalid - above order price for buy
      };

      // Act & Assert
      await expect(useCase.execute(orderWithInvalidSlTp)).rejects.toThrow(
        'Stop loss for buy orders must be below the order price',
      );
    });

    it('should not validate stop loss and take profit for market orders', async () => {
      // Arrange
      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.MARKET,
        side: OrderSide.BUY,
        quantity: 1.0,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validMarketOrder.accountId,
        userId: validMarketOrder.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validMarketOrder);

      // Assert
      expect(
        mockOrderValidationService.validateStopLossAndTakeProfit,
      ).not.toHaveBeenCalled();
      expect(result.order).toEqual(expectedOrder);
    });
  });

  describe('Multiple Symbol Validation', () => {
    it('should handle EURUSD orders correctly', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('EURUSD', marketPrices.EURUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const eurusdOrder: CreateTradeOrderInput = {
        symbol: 'EURUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 100000,
        price: 1.03, // Below market 1.035
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'EURUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 100000,
        price: 1.03,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: eurusdOrder.accountId,
        userId: eurusdOrder.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(eurusdOrder);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.BUY,
        1.03,
        marketPrices.EURUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });

    it('should handle ETHUSD orders correctly', async () => {
      // Arrange
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('ETHUSD', marketPrices.ETHUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });

      const ethusdOrder: CreateTradeOrderInput = {
        symbol: 'ETHUSD',
        type: OrderType.LIMIT,
        side: OrderSide.SELL,
        quantity: 10,
        price: 3320, // Above market 3310
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'ETHUSD',
        type: OrderType.LIMIT,
        side: OrderSide.SELL,
        quantity: 10,
        price: 3320,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: ethusdOrder.accountId,
        userId: ethusdOrder.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(ethusdOrder);

      // Assert
      expect(
        mockOrderValidationService.validateOrderPrice,
      ).toHaveBeenCalledWith(
        OrderType.LIMIT,
        OrderSide.SELL,
        3320,
        marketPrices.ETHUSD,
      );
      expect(result.order).toEqual(expectedOrder);
    });
  });

  describe('Repository Save Failures', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should propagate repository save errors', async () => {
      // Arrange
      const saveError = new Error('Database connection failed');
      mockTradeOrderRepository.save.mockRejectedValue(saveError);

      // Act & Assert
      await expect(useCase.execute(validBuyLimit)).rejects.toThrow(saveError);
      expect(mockTradeOrderRepository.save).toHaveBeenCalled();
    });
  });

  describe('Order Entity Creation', () => {
    beforeEach(() => {
      mockMarketPriceRepository.isSymbolSupported.mockResolvedValue(true);
      mockMarketPriceRepository.getCurrentPrice.mockResolvedValue(
        new MarketPrice('BTCUSD', marketPrices.BTCUSD),
      );
      mockOrderValidationService.validateQuantity.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateOrderPrice.mockReturnValue({
        isValid: true,
        errors: [],
      });
      mockOrderValidationService.validateStopLossAndTakeProfit.mockReturnValue({
        isValid: true,
        errors: [],
      });
    });

    it('should create order with correct default values', async () => {
      // Arrange
      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: validBuyLimit.accountId,
        userId: validBuyLimit.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(validBuyLimit);

      // Assert
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(result.order.commission).toBe(0);
      expect(result.order.swap).toBe(0);
      expect(result.order.createdAt).toEqual(expect.any(Date));
      expect(result.order.updatedAt).toEqual(expect.any(Date));
      expect(result.order.id).toBeDefined();
    });

    it('should preserve all input fields in created order', async () => {
      // Arrange
      const completeOrder: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 2.5,
        price: 100000,
        stopLoss: 99000,
        takeProfit: 101000,
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      const expectedOrder = new TradeOrder({
        id: expect.any(String),
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 2.5,
        price: 100000,
        stopLoss: 99000,
        takeProfit: 101000,
        status: OrderStatus.PENDING,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        commission: 0,
        swap: 0,
        accountId: completeOrder.accountId,
        userId: completeOrder.userId,
      });

      mockTradeOrderRepository.save.mockResolvedValue(expectedOrder);

      // Act
      const result = await useCase.execute(completeOrder);

      // Assert
      expect(result.order.quantity).toBe(2.5);
      expect(result.order.price).toBe(100000);
      expect(result.order.stopLoss).toBe(99000);
      expect(result.order.takeProfit).toBe(101000);
      expect(result.order.accountId).toBe(completeOrder.accountId);
      expect(result.order.userId).toBe(completeOrder.userId);
    });
  });
});
