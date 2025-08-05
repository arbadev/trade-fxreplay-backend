import { Test, TestingModule } from '@nestjs/testing';
import {
  CreateTradeOrderUseCase,
  CreateTradeOrderInput,
} from 'src/application/use-cases/create-trade-order.use-case';
import { ITradeOrderRepository } from 'src/domain/repositories/trade-order.repository.interface';
import { IMarketPriceRepository } from 'src/domain/repositories/market-price.repository.interface';
import { OrderValidationService } from 'src/domain/services/order-validation.service';
import { MockMarketPriceRepository } from 'src/infrastructure/repositories/mock-market-price.repository';
import {
  TradeOrder,
  OrderType,
  OrderSide,
  OrderStatus,
} from 'src/domain/entities/trade-order.entity';
import {
  UnsupportedSymbolException,
  InvalidOrderPriceException,
  PriceRequiredForOrderTypeException,
} from 'src/domain/exceptions/order-exceptions';

describe('CreateTradeOrderUseCase Integration Tests', () => {
  let useCase: CreateTradeOrderUseCase;
  let mockTradeOrderRepository: jest.Mocked<ITradeOrderRepository>;

  // Test data generators
  const createBuyLimitOrder = (
    symbol: string,
    price: number,
  ): CreateTradeOrderInput => ({
    symbol,
    type: OrderType.LIMIT,
    side: OrderSide.BUY,
    quantity: 1.0,
    price,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  });

  const createSellLimitOrder = (
    symbol: string,
    price: number,
  ): CreateTradeOrderInput => ({
    symbol,
    type: OrderType.LIMIT,
    side: OrderSide.SELL,
    quantity: 1.0,
    price,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  });

  const createBuyStopOrder = (
    symbol: string,
    price: number,
  ): CreateTradeOrderInput => ({
    symbol,
    type: OrderType.STOP,
    side: OrderSide.BUY,
    quantity: 1.0,
    price,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  });

  const createSellStopOrder = (
    symbol: string,
    price: number,
  ): CreateTradeOrderInput => ({
    symbol,
    type: OrderType.STOP,
    side: OrderSide.SELL,
    quantity: 1.0,
    price,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  });

  const createMarketOrder = (
    symbol: string,
    side: OrderSide,
  ): CreateTradeOrderInput => ({
    symbol,
    type: OrderType.MARKET,
    side,
    quantity: 1.0,
    accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
    userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
  });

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateTradeOrderUseCase,
        {
          provide: ITradeOrderRepository,
          useValue: mockTradeOrderRepo,
        },
        {
          provide: IMarketPriceRepository,
          useClass: MockMarketPriceRepository, // Use real implementation
        },
        OrderValidationService, // Use real implementation
      ],
    }).compile();

    useCase = module.get<CreateTradeOrderUseCase>(CreateTradeOrderUseCase);
    mockTradeOrderRepository = module.get(ITradeOrderRepository);

    // Setup successful save mock by default
    mockTradeOrderRepository.save.mockImplementation(
      async (order: TradeOrder) => {
        return Promise.resolve(order);
      },
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('BTCUSD Integration Tests', () => {
    describe('Valid Limit Orders', () => {
      it('should successfully create buy limit order below market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('BTCUSD', 100000); // Below 100150.4

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.BUY);
        expect(result.order.price).toBe(100000);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should successfully create sell limit order above market price', async () => {
        // Arrange
        const input = createSellLimitOrder('BTCUSD', 101000); // Above 100150.4

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.SELL);
        expect(result.order.price).toBe(101000);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });
    });

    describe('Invalid Limit Orders', () => {
      it('should reject buy limit order above market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('BTCUSD', 101000); // Above 100150.4

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid limit buy order price 101000. Market price is 100150.4. limit buy orders must have price below market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject sell limit order below market price', async () => {
        // Arrange
        const input = createSellLimitOrder('BTCUSD', 100000); // Below 100150.4

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid limit sell order price 100000. Market price is 100150.4. limit sell orders must have price above market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject buy limit order at market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('BTCUSD', 100150.4); // Equal to market price

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject sell limit order at market price', async () => {
        // Arrange
        const input = createSellLimitOrder('BTCUSD', 100150.4); // Equal to market price

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });
    });

    describe('Valid Stop Orders', () => {
      it('should successfully create buy stop order above market price', async () => {
        // Arrange
        const input = createBuyStopOrder('BTCUSD', 101000); // Above 100150.4

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.STOP);
        expect(result.order.side).toBe(OrderSide.BUY);
        expect(result.order.price).toBe(101000);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should successfully create sell stop order below market price', async () => {
        // Arrange
        const input = createSellStopOrder('BTCUSD', 100000); // Below 100150.4

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.STOP);
        expect(result.order.side).toBe(OrderSide.SELL);
        expect(result.order.price).toBe(100000);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });
    });

    describe('Invalid Stop Orders', () => {
      it('should reject buy stop order below market price', async () => {
        // Arrange
        const input = createBuyStopOrder('BTCUSD', 100000); // Below 100150.4

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid stop buy order price 100000. Market price is 100150.4. stop buy orders must have price above market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject sell stop order above market price', async () => {
        // Arrange
        const input = createSellStopOrder('BTCUSD', 101000); // Above 100150.4

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid stop sell order price 101000. Market price is 100150.4. stop sell orders must have price below market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });
    });

    describe('Market Orders', () => {
      it('should successfully create buy market order', async () => {
        // Arrange
        const input = createMarketOrder('BTCUSD', OrderSide.BUY);

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.MARKET);
        expect(result.order.side).toBe(OrderSide.BUY);
        expect(result.order.price).toBeUndefined();
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should successfully create sell market order', async () => {
        // Arrange
        const input = createMarketOrder('BTCUSD', OrderSide.SELL);

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('BTCUSD');
        expect(result.order.type).toBe(OrderType.MARKET);
        expect(result.order.side).toBe(OrderSide.SELL);
        expect(result.order.price).toBeUndefined();
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('EURUSD Integration Tests', () => {
    describe('Valid Limit Orders', () => {
      it('should successfully create buy limit order below market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('EURUSD', 1.03); // Below 1.035

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('EURUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.BUY);
        expect(result.order.price).toBe(1.03);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should successfully create sell limit order above market price', async () => {
        // Arrange
        const input = createSellLimitOrder('EURUSD', 1.04); // Above 1.035

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('EURUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.SELL);
        expect(result.order.price).toBe(1.04);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should handle very small price differences correctly', async () => {
        // Arrange - Test with minimal pip difference
        const input = createBuyLimitOrder('EURUSD', 1.0349); // Just below 1.035

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.price).toBe(1.0349);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });
    });

    describe('Invalid Limit Orders', () => {
      it('should reject buy limit order above market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('EURUSD', 1.04); // Above 1.035

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid limit buy order price 1.04. Market price is 1.035. limit buy orders must have price below market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject sell limit order below market price', async () => {
        // Arrange
        const input = createSellLimitOrder('EURUSD', 1.03); // Below 1.035

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        await expect(useCase.execute(input)).rejects.toThrow(
          'Invalid limit sell order price 1.03. Market price is 1.035. limit sell orders must have price above market price.',
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });
    });
  });

  describe('ETHUSD Integration Tests', () => {
    describe('Valid Limit Orders', () => {
      it('should successfully create buy limit order below market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('ETHUSD', 3300); // Below 3310

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('ETHUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.BUY);
        expect(result.order.price).toBe(3300);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });

      it('should successfully create sell limit order above market price', async () => {
        // Arrange
        const input = createSellLimitOrder('ETHUSD', 3320); // Above 3310

        // Act
        const result = await useCase.execute(input);

        // Assert
        expect(result.order.symbol).toBe('ETHUSD');
        expect(result.order.type).toBe(OrderType.LIMIT);
        expect(result.order.side).toBe(OrderSide.SELL);
        expect(result.order.price).toBe(3320);
        expect(result.order.status).toBe(OrderStatus.PENDING);
        expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
      });
    });

    describe('Invalid Limit Orders', () => {
      it('should reject buy limit order above market price', async () => {
        // Arrange
        const input = createBuyLimitOrder('ETHUSD', 3320); // Above 3310

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });

      it('should reject sell limit order below market price', async () => {
        // Arrange
        const input = createSellLimitOrder('ETHUSD', 3300); // Below 3310

        // Act & Assert
        await expect(useCase.execute(input)).rejects.toThrow(
          InvalidOrderPriceException,
        );
        expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
      });
    });
  });

  describe('Stop Limit Orders Integration', () => {
    it('should successfully create buy stop limit order above market price', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.STOP_LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 101000, // Above 100150.4
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.type).toBe(OrderType.STOP_LIMIT);
      expect(result.order.side).toBe(OrderSide.BUY);
      expect(result.order.price).toBe(101000);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should successfully create sell stop limit order below market price', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.STOP_LIMIT,
        side: OrderSide.SELL,
        quantity: 1.0,
        price: 100000, // Below 100150.4
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.type).toBe(OrderType.STOP_LIMIT);
      expect(result.order.side).toBe(OrderSide.SELL);
      expect(result.order.price).toBe(100000);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should reject buy stop limit order below market price', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.STOP_LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000, // Below 100150.4
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        InvalidOrderPriceException,
      );
      await expect(useCase.execute(input)).rejects.toThrow(
        'Invalid stop_limit buy order price 100000. Market price is 100150.4. stop_limit buy orders must have price above market price.',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('Error Scenarios Integration', () => {
    it('should handle unsupported symbol correctly', async () => {
      // Arrange
      const input = createBuyLimitOrder('UNSUPPORTED', 100);

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        UnsupportedSymbolException,
      );
      await expect(useCase.execute(input)).rejects.toThrow(
        'Symbol "UNSUPPORTED" is not supported. Available symbols: BTCUSD, EURUSD, ETHUSD',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should handle missing price for limit order', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        // price: undefined, // Missing price
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        PriceRequiredForOrderTypeException,
      );
      await expect(useCase.execute(input)).rejects.toThrow(
        'Price is required for limit orders',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should handle missing price for stop order', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.STOP,
        side: OrderSide.BUY,
        quantity: 1.0,
        // price: undefined, // Missing price
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        PriceRequiredForOrderTypeException,
      );
      await expect(useCase.execute(input)).rejects.toThrow(
        'Price is required for stop orders',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should handle invalid quantity', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 0, // Invalid quantity
        price: 100000,
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        'Quantity must be greater than 0, Minimum quantity is 0.01',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should handle quantity below minimum', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 0.005, // Below minimum 0.01
        price: 100000,
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        'Minimum quantity is 0.01',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('Stop Loss and Take Profit Integration', () => {
    it('should successfully create order with valid stop loss and take profit', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000, // Below market 100150.4
        stopLoss: 99000, // Below order price
        takeProfit: 101000, // Above order price
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.stopLoss).toBe(99000);
      expect(result.order.takeProfit).toBe(101000);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should reject order with invalid stop loss for buy order', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        stopLoss: 101000, // Above order price - invalid for buy
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        'Stop loss for buy orders must be below the order price',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should reject order with invalid take profit for buy order', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.LIMIT,
        side: OrderSide.BUY,
        quantity: 1.0,
        price: 100000,
        takeProfit: 99000, // Below order price - invalid for buy
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act & Assert
      await expect(useCase.execute(input)).rejects.toThrow(
        'Take profit for buy orders must be above the order price',
      );
      expect(mockTradeOrderRepository.save).not.toHaveBeenCalled();
    });

    it('should handle market orders with stop loss and take profit', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        symbol: 'BTCUSD',
        type: OrderType.MARKET,
        side: OrderSide.BUY,
        quantity: 1.0,
        stopLoss: 100100, // Below market price 100150.4
        takeProfit: 100200, // Above market price 100150.4
        accountId: 'acc-123e4567-e89b-12d3-a456-426614174000',
        userId: 'usr-123e4567-e89b-12d3-a456-426614174000',
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.type).toBe(OrderType.MARKET);
      expect(result.order.stopLoss).toBe(100100);
      expect(result.order.takeProfit).toBe(100200);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('Case Insensitive Symbol Handling Integration', () => {
    it('should handle lowercase symbols correctly', async () => {
      // Arrange
      const input = createBuyLimitOrder('btcusd', 100000);

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.symbol).toBe('BTCUSD'); // Should be normalized to uppercase
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should handle mixed case symbols correctly', async () => {
      // Arrange
      const input = createBuyLimitOrder('EthUsd', 3300);

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.symbol).toBe('ETHUSD'); // Should be normalized to uppercase
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('Performance and Edge Cases Integration', () => {
    it('should handle boundary price values correctly', async () => {
      // Arrange - Test with price exactly one unit below market
      const input = createBuyLimitOrder('BTCUSD', 100149.4); // Just below 100150.4

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.price).toBe(100149.4);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should handle very large price values', async () => {
      // Arrange
      const input = createSellLimitOrder('BTCUSD', 150000); // Well above market

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.price).toBe(150000);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should handle very small quantity values', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        ...createBuyLimitOrder('BTCUSD', 100000),
        quantity: 0.01, // Minimum valid quantity
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.quantity).toBe(0.01);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should handle large quantity values', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
        ...createBuyLimitOrder('BTCUSD', 100000),
        quantity: 1000.0, // Large quantity
      };

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.quantity).toBe(1000.0);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('Complete Order Data Integration', () => {
    it('should preserve all order fields correctly', async () => {
      // Arrange
      const input: CreateTradeOrderInput = {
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

      // Act
      const result = await useCase.execute(input);

      // Assert
      expect(result.order.id).toBeDefined();
      expect(result.order.symbol).toBe('BTCUSD');
      expect(result.order.type).toBe(OrderType.LIMIT);
      expect(result.order.side).toBe(OrderSide.BUY);
      expect(result.order.quantity).toBe(2.5);
      expect(result.order.price).toBe(100000);
      expect(result.order.stopLoss).toBe(99000);
      expect(result.order.takeProfit).toBe(101000);
      expect(result.order.status).toBe(OrderStatus.PENDING);
      expect(result.order.commission).toBe(0);
      expect(result.order.swap).toBe(0);
      expect(result.order.accountId).toBe(input.accountId);
      expect(result.order.userId).toBe(input.userId);
      expect(result.order.createdAt).toBeInstanceOf(Date);
      expect(result.order.updatedAt).toBeInstanceOf(Date);
      expect(mockTradeOrderRepository.save).toHaveBeenCalledTimes(1);
    });
  });
});
