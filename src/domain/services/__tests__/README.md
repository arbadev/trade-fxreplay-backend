# Trade Order Validation Unit Tests

This directory contains comprehensive unit tests for the trade order validation system following Clean Architecture principles.

## Test Files Overview

### 1. `order-validation.service.spec.ts`
**Purpose**: Unit tests for the OrderValidationService domain service
**Coverage**: 95.45% statement coverage, 95.34% branch coverage
**Test Count**: 71 tests

**Key Test Categories**:
- **Market Order Validation**: Ensures market orders pass validation regardless of price
- **Limit Order Price Validation**: 
  - Buy limits must be BELOW market price
  - Sell limits must be ABOVE market price
- **Stop Order Price Validation**:
  - Buy stops must be ABOVE market price  
  - Sell stops must be BELOW market price
- **Stop Limit Order Validation**: Same rules as stop orders
- **Quantity Validation**: Minimum 0.01, must be positive
- **Stop Loss & Take Profit Validation**: Direction-specific validation rules
- **Edge Cases**: Boundary values, error scenarios, special cases

**Market Prices Used in Tests**:
- BTCUSD: 100150.4
- EURUSD: 1.035
- ETHUSD: 3310

### 2. `create-trade-order.use-case.spec.ts` 
**Purpose**: Unit tests for the CreateTradeOrderUseCase application service
**Coverage**: 100% statement coverage, 87.5% branch coverage
**Test Count**: 26 tests

**Key Test Categories**:
- **Symbol Validation**: Supported vs unsupported symbols
- **Market Price Retrieval**: Price lookup and error handling
- **Order Type Validation**: All order types with proper validation
- **Integration Testing**: Mocked dependencies with real validation logic
- **Error Propagation**: Repository failures and validation errors
- **Entity Creation**: Proper order entity instantiation

**Mocking Strategy**:
- Mocked: ITradeOrderRepository, IMarketPriceRepository, OrderValidationService
- Focus: Use case orchestration logic and error handling

### 3. `create-trade-order.integration.spec.ts`
**Purpose**: Integration tests using real validation service and market price repository
**Test Count**: 40 tests

**Key Test Categories**:
- **End-to-End Validation**: Real validation with actual market prices
- **Multi-Symbol Testing**: BTCUSD, EURUSD, ETHUSD validation
- **Complete Error Scenarios**: Real exception types and messages
- **Performance Edge Cases**: Boundary values and large datasets
- **Data Integrity**: Full order creation workflow

**Real Dependencies Used**:
- OrderValidationService (real implementation)
- MockMarketPriceRepository (real implementation with test data)
- Mocked: Only ITradeOrderRepository for test isolation

## Test Data Standards

### Valid Test Scenarios
```typescript
// Buy Limit Orders (price BELOW market)
BTCUSD buy limit at 100000 (market: 100150.4) ✓
EURUSD buy limit at 1.030 (market: 1.035) ✓
ETHUSD buy limit at 3300 (market: 3310) ✓

// Sell Limit Orders (price ABOVE market)  
BTCUSD sell limit at 101000 (market: 100150.4) ✓
EURUSD sell limit at 1.040 (market: 1.035) ✓
ETHUSD sell limit at 3320 (market: 3310) ✓

// Buy Stop Orders (price ABOVE market)
BTCUSD buy stop at 101000 (market: 100150.4) ✓

// Sell Stop Orders (price BELOW market)
BTCUSD sell stop at 100000 (market: 100150.4) ✓
```

### Invalid Test Scenarios  
```typescript
// Invalid Buy Limit Orders (price ABOVE market)
BTCUSD buy limit at 101000 (market: 100150.4) ✗

// Invalid Sell Limit Orders (price BELOW market)
BTCUSD sell limit at 100000 (market: 100150.4) ✗

// Invalid Stop Orders (wrong direction)
BTCUSD buy stop at 100000 (market: 100150.4) ✗
BTCUSD sell stop at 101000 (market: 100150.4) ✗
```

## Exception Testing

All exception types are thoroughly tested:

- **InvalidOrderPriceException**: Wrong price direction for order type
- **PriceRequiredForOrderTypeException**: Missing price for non-market orders
- **UnsupportedSymbolException**: Invalid trading symbols
- **MarketPriceNotFoundException**: Price lookup failures

## Test Helper Functions

The integration tests include helper functions for generating test data:
- `createBuyLimitOrder(symbol, price)` 
- `createSellLimitOrder(symbol, price)`
- `createBuyStopOrder(symbol, price)`
- `createSellStopOrder(symbol, price)`
- `createMarketOrder(symbol, side)`

## Running the Tests

```bash
# Run all validation tests
pnpm test -- --testPathPatterns="__tests__"

# Run specific test files
pnpm test -- --testPathPatterns="order-validation.service.spec.ts"
pnpm test -- --testPathPatterns="create-trade-order.use-case.spec.ts" 
pnpm test -- --testPathPatterns="create-trade-order.integration.spec.ts"

# Run with coverage
pnpm test:cov -- src/domain/services/__tests__/order-validation.service.spec.ts
```

## Test Architecture Principles

1. **Separation of Concerns**: Unit tests focus on individual components, integration tests verify interactions
2. **Mock Strategy**: Mock external dependencies, use real business logic where possible
3. **Test Data Consistency**: Standardized test data across all test files
4. **Error Testing**: Comprehensive exception scenario coverage
5. **Edge Case Testing**: Boundary values, performance limits, special conditions
6. **Descriptive Naming**: Clear test names describing expected behavior
7. **Isolated Tests**: Each test can run independently without side effects

## Business Rule Validation

The tests validate these critical business rules:

1. **Limit Orders**: Price must be favorable to current market (buy low, sell high)
2. **Stop Orders**: Price must trigger on market movement (buy breakout, sell breakdown)  
3. **Market Orders**: No price validation required
4. **Quantity Rules**: Minimum 0.01, must be positive
5. **Stop Loss Rules**: Must limit losses (buy SL below price, sell SL above price)
6. **Take Profit Rules**: Must capture profits (buy TP above price, sell TP below price)

## Performance Characteristics

- **Test Execution Time**: ~0.4 seconds for all 137 tests
- **Memory Usage**: Minimal due to proper mocking and cleanup
- **Deterministic**: All tests produce consistent results
- **Parallel Safe**: Tests can run concurrently without conflicts