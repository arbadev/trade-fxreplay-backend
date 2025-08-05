import { OrderValidationService } from './order-validation.service';
import { OrderType, OrderSide } from '../entities/trade-order.entity';
import {
  InvalidOrderPriceException,
  PriceRequiredForOrderTypeException,
} from '../exceptions/order-exceptions';

describe('OrderValidationService', () => {
  let service: OrderValidationService;

  beforeEach(() => {
    service = new OrderValidationService();
  });

  describe('validateOrderPrice', () => {
    describe('Market Orders', () => {
      it('should pass validation for market buy orders without price', () => {
        const result = service.validateOrderPrice(
          OrderType.MARKET,
          OrderSide.BUY,
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for market sell orders without price', () => {
        const result = service.validateOrderPrice(
          OrderType.MARKET,
          OrderSide.SELL,
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for market orders with price provided', () => {
        const result = service.validateOrderPrice(
          OrderType.MARKET,
          OrderSide.BUY,
          100000,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });
    });

    describe('Limit Orders', () => {
      describe('Buy Limit Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD buy limit below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.BUY,
            100000, // Below market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD buy limit below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.BUY,
            1.03, // Below market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for ETHUSD buy limit below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.BUY,
            3300, // Below market 3310
            3310,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Buy Limit Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD buy limit above market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.BUY,
              101000, // Above market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for EURUSD buy limit above market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.BUY,
              1.04, // Above market 1.035
              1.035,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for buy limit at market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.BUY,
              100150.4, // Equal to market price
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid buy limit order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.BUY,
              101000,
              100150.4,
            ),
          ).toThrow(
            'Invalid limit buy order price 101000. Market price is 100150.4. limit buy orders must have price below market price.',
          );
        });
      });

      describe('Sell Limit Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD sell limit above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.SELL,
            101000, // Above market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD sell limit above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.SELL,
            1.04, // Above market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for ETHUSD sell limit above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.LIMIT,
            OrderSide.SELL,
            3320, // Above market 3310
            3310,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Sell Limit Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD sell limit below market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.SELL,
              100000, // Below market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for EURUSD sell limit below market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.SELL,
              1.03, // Below market 1.035
              1.035,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for sell limit at market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.SELL,
              100150.4, // Equal to market price
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid sell limit order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.SELL,
              100000,
              100150.4,
            ),
          ).toThrow(
            'Invalid limit sell order price 100000. Market price is 100150.4. limit sell orders must have price above market price.',
          );
        });
      });

      describe('Limit Orders - Missing Price', () => {
        it('should throw PriceRequiredForOrderTypeException for buy limit without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.BUY,
              undefined,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });

        it('should throw PriceRequiredForOrderTypeException for sell limit without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.LIMIT,
              OrderSide.SELL,
              null as any,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });
      });
    });

    describe('Stop Orders', () => {
      describe('Buy Stop Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD buy stop above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.BUY,
            101000, // Above market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD buy stop above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.BUY,
            1.04, // Above market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for ETHUSD buy stop above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.BUY,
            3320, // Above market 3310
            3310,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Buy Stop Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD buy stop below market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.BUY,
              100000, // Below market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for buy stop at market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.BUY,
              100150.4, // Equal to market price
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid buy stop order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.BUY,
              100000,
              100150.4,
            ),
          ).toThrow(
            'Invalid stop buy order price 100000. Market price is 100150.4. stop buy orders must have price above market price.',
          );
        });
      });

      describe('Sell Stop Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD sell stop below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.SELL,
            100000, // Below market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD sell stop below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.SELL,
            1.03, // Below market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for ETHUSD sell stop below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP,
            OrderSide.SELL,
            3300, // Below market 3310
            3310,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Sell Stop Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD sell stop above market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.SELL,
              101000, // Above market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should throw InvalidOrderPriceException for sell stop at market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.SELL,
              100150.4, // Equal to market price
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid sell stop order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.SELL,
              101000,
              100150.4,
            ),
          ).toThrow(
            'Invalid stop sell order price 101000. Market price is 100150.4. stop sell orders must have price below market price.',
          );
        });
      });

      describe('Stop Orders - Missing Price', () => {
        it('should throw PriceRequiredForOrderTypeException for buy stop without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.BUY,
              undefined,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });

        it('should throw PriceRequiredForOrderTypeException for sell stop without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP,
              OrderSide.SELL,
              null as any,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });
      });
    });

    describe('Stop Limit Orders', () => {
      describe('Buy Stop Limit Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD buy stop limit above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP_LIMIT,
            OrderSide.BUY,
            101000, // Above market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD buy stop limit above market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP_LIMIT,
            OrderSide.BUY,
            1.04, // Above market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Buy Stop Limit Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD buy stop limit below market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.BUY,
              100000, // Below market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid buy stop limit order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.BUY,
              100000,
              100150.4,
            ),
          ).toThrow(
            'Invalid stop_limit buy order price 100000. Market price is 100150.4. stop_limit buy orders must have price above market price.',
          );
        });
      });

      describe('Sell Stop Limit Orders - Valid Scenarios', () => {
        it('should pass validation for BTCUSD sell stop limit below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP_LIMIT,
            OrderSide.SELL,
            100000, // Below market 100150.4
            100150.4,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });

        it('should pass validation for EURUSD sell stop limit below market price', () => {
          const result = service.validateOrderPrice(
            OrderType.STOP_LIMIT,
            OrderSide.SELL,
            1.03, // Below market 1.035
            1.035,
          );

          expect(result).toEqual({
            isValid: true,
            errors: [],
          });
        });
      });

      describe('Sell Stop Limit Orders - Invalid Scenarios', () => {
        it('should throw InvalidOrderPriceException for BTCUSD sell stop limit above market price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.SELL,
              101000, // Above market 100150.4
              100150.4,
            ),
          ).toThrow(InvalidOrderPriceException);
        });

        it('should provide correct error message for invalid sell stop limit order', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.SELL,
              101000,
              100150.4,
            ),
          ).toThrow(
            'Invalid stop_limit sell order price 101000. Market price is 100150.4. stop_limit sell orders must have price below market price.',
          );
        });
      });

      describe('Stop Limit Orders - Missing Price', () => {
        it('should throw PriceRequiredForOrderTypeException for buy stop limit without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.BUY,
              undefined,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });

        it('should throw PriceRequiredForOrderTypeException for sell stop limit without price', () => {
          expect(() =>
            service.validateOrderPrice(
              OrderType.STOP_LIMIT,
              OrderSide.SELL,
              null as any,
              100150.4,
            ),
          ).toThrow(PriceRequiredForOrderTypeException);
        });
      });
    });

    describe('Edge Cases', () => {
      it('should handle very small price differences for EURUSD', () => {
        // Test with minimal pip difference
        const result = service.validateOrderPrice(
          OrderType.LIMIT,
          OrderSide.BUY,
          1.0349, // Just below market 1.035
          1.035,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should handle very large price values for BTCUSD', () => {
        const result = service.validateOrderPrice(
          OrderType.LIMIT,
          OrderSide.SELL,
          150000, // Well above market 100150.4
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should handle zero market price gracefully', () => {
        expect(() =>
          service.validateOrderPrice(OrderType.LIMIT, OrderSide.BUY, 100, 0),
        ).toThrow(InvalidOrderPriceException);
      });

      it('should handle negative market price gracefully', () => {
        expect(() =>
          service.validateOrderPrice(OrderType.LIMIT, OrderSide.BUY, 100, -1),
        ).toThrow(InvalidOrderPriceException);
      });

      it('should handle negative order price gracefully', () => {
        // Negative price for buy limit would be below market price, so validation passes
        // The business logic validation doesn't check for negative prices - that's handled elsewhere
        const result = service.validateOrderPrice(
          OrderType.LIMIT,
          OrderSide.BUY,
          -100,
          100150.4,
        );
        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });
    });
  });

  describe('validateQuantity', () => {
    it('should pass validation for valid quantity', () => {
      const result = service.validateQuantity(1.0);

      expect(result).toEqual({
        isValid: true,
        errors: [],
      });
    });

    it('should pass validation for minimum valid quantity', () => {
      const result = service.validateQuantity(0.01);

      expect(result).toEqual({
        isValid: true,
        errors: [],
      });
    });

    it('should pass validation for large quantity', () => {
      const result = service.validateQuantity(1000.5);

      expect(result).toEqual({
        isValid: true,
        errors: [],
      });
    });

    it('should fail validation for zero quantity', () => {
      const result = service.validateQuantity(0);

      expect(result).toEqual({
        isValid: false,
        errors: ['Quantity must be greater than 0', 'Minimum quantity is 0.01'],
      });
    });

    it('should fail validation for negative quantity', () => {
      const result = service.validateQuantity(-1);

      expect(result).toEqual({
        isValid: false,
        errors: ['Quantity must be greater than 0', 'Minimum quantity is 0.01'],
      });
    });

    it('should fail validation for quantity below minimum', () => {
      const result = service.validateQuantity(0.005);

      expect(result).toEqual({
        isValid: false,
        errors: ['Minimum quantity is 0.01'],
      });
    });
  });

  describe('validateStopLossAndTakeProfit', () => {
    describe('Buy Orders', () => {
      it('should pass validation for valid buy order stop loss and take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4, // Order price
          100000, // Stop loss below order price
          100300, // Take profit above order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for buy order with only stop loss', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          100000, // Stop loss below order price
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for buy order with only take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          undefined,
          100300, // Take profit above order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for market buy order using market price as reference', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          undefined, // Market order, no price
          100100, // Stop loss below market price
          100200, // Take profit above market price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should fail validation for buy order with stop loss above order price', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          100200, // Stop loss above order price
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: ['Stop loss for buy orders must be below the order price'],
        });
      });

      it('should fail validation for buy order with take profit below order price', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          undefined,
          100100, // Take profit below order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: ['Take profit for buy orders must be above the order price'],
        });
      });

      it('should fail validation for buy order with both invalid stop loss and take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          100200, // Stop loss above order price
          100100, // Take profit below order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: [
            'Stop loss for buy orders must be below the order price',
            'Take profit for buy orders must be above the order price',
          ],
        });
      });
    });

    describe('Sell Orders', () => {
      it('should pass validation for valid sell order stop loss and take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4, // Order price
          100300, // Stop loss above order price
          100000, // Take profit below order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for sell order with only stop loss', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          100300, // Stop loss above order price
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for sell order with only take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          undefined,
          100000, // Take profit below order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should pass validation for market sell order using market price as reference', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          undefined, // Market order, no price
          100200, // Stop loss above market price
          100100, // Take profit below market price
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should fail validation for sell order with stop loss below order price', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          100100, // Stop loss below order price
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: ['Stop loss for sell orders must be above the order price'],
        });
      });

      it('should fail validation for sell order with take profit above order price', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          undefined,
          100200, // Take profit above order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: ['Take profit for sell orders must be below the order price'],
        });
      });

      it('should fail validation for sell order with both invalid stop loss and take profit', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          100100, // Stop loss below order price
          100200, // Take profit above order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: [
            'Stop loss for sell orders must be above the order price',
            'Take profit for sell orders must be below the order price',
          ],
        });
      });
    });

    describe('Edge Cases for Stop Loss and Take Profit', () => {
      it('should pass validation when no stop loss or take profit provided', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          undefined,
          undefined,
          100150.4,
        );

        expect(result).toEqual({
          isValid: true,
          errors: [],
        });
      });

      it('should handle equal values correctly for buy orders', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.BUY,
          100150.4,
          100150.4, // Stop loss equal to order price
          100150.4, // Take profit equal to order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: [
            'Stop loss for buy orders must be below the order price',
            'Take profit for buy orders must be above the order price',
          ],
        });
      });

      it('should handle equal values correctly for sell orders', () => {
        const result = service.validateStopLossAndTakeProfit(
          OrderSide.SELL,
          100150.4,
          100150.4, // Stop loss equal to order price
          100150.4, // Take profit equal to order price
          100150.4,
        );

        expect(result).toEqual({
          isValid: false,
          errors: [
            'Stop loss for sell orders must be above the order price',
            'Take profit for sell orders must be below the order price',
          ],
        });
      });
    });
  });
});
