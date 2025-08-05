# Trade FXReplay Backend

A NestJS-based backend API for managing trade orders in a forex trading replay system. Built with Clean Architecture principles and modern TypeScript practices.

## Description

This application provides a comprehensive API for managing trade orders with support for various order types (market, limit, stop, stop-limit), order tracking, and profit/loss calculations. The system is designed to simulate and replay forex trading scenarios.

## Features

- **Trade Order Management**: Create, retrieve, and manage forex trade orders
- **Order Types**: Support for market, limit, stop, and stop-limit orders
- **Order Status Tracking**: Real-time status updates (pending, filled, cancelled, etc.)
- **Profit/Loss Calculations**: Automatic P&L calculation with commission and swap fees
- **Clean Architecture**: Separation of concerns with domain, application, infrastructure, and presentation layers
- **API Documentation**: Comprehensive Swagger/OpenAPI documentation
- **Validation**: Global request validation with class-validator

## Architecture

This project follows **Clean Architecture** principles:

- **Domain Layer**: Business entities and repository interfaces
- **Application Layer**: Use cases implementing business logic
- **Infrastructure Layer**: Data persistence and external service implementations
- **Presentation Layer**: HTTP controllers and DTOs

## Installation

```bash
# Install dependencies using npm (package.json uses npm scripts)
$ npm install
```

## Running the Application

```bash
# Development mode with hot reload
$ npm run start:dev

# Debug mode
$ npm run start:debug

# Production mode
$ npm run start:prod

# Build the application
$ npm run build
```

## Testing

```bash
# Unit tests
$ npm run test

# Watch mode for testing
$ npm run test:watch

# Test coverage
$ npm run test:cov

# End-to-end tests
$ npm run test:e2e

# Debug tests
$ npm run test:debug
```

## Code Quality

```bash
# Lint code with auto-fix
$ npm run lint

# Format code with Prettier
$ npm run format
```

## API Documentation

Once the application is running, you can access the Swagger API documentation at:

```
http://localhost:3000/api
```

The API documentation provides detailed information about all available endpoints, request/response schemas, and example requests.

## Project Structure

```
src/
├── domain/
│   ├── entities/
│   │   └── trade-order.entity.ts      # Trade order business entity
│   └── repositories/
│       └── trade-order.repository.interface.ts  # Repository contract
├── application/
│   └── use-cases/
│       └── get-all-trade-orders.use-case.ts     # Business logic
├── infrastructure/
│   └── repositories/
│       └── json-trade-order.repository.ts       # Data persistence
└── presentation/
    ├── controllers/
    │   └── trade-orders.controller.ts            # HTTP endpoints
    └── dtos/
        └── trade-order.dto.ts                    # Data transfer objects
```

## Environment Configuration

The application uses the following default configuration:

- **Port**: 3000 (configurable via `PORT` environment variable)
- **CORS**: Enabled for all origins
- **Global Validation**: Enabled with whitelist validation

## Trade Order Features

### Order Types
- **Market**: Execute immediately at current market price
- **Limit**: Execute when price reaches specified level
- **Stop**: Execute when price moves against position
- **Stop Limit**: Combination of stop and limit orders

### Order Status
- **Pending**: Order placed but not executed
- **Filled**: Order completely executed
- **Partially Filled**: Order partially executed
- **Cancelled**: Order cancelled by user
- **Rejected**: Order rejected by system
- **Expired**: Order expired due to time limits

### Calculations
- Automatic profit/loss calculation
- Commission and swap fee tracking
- Real-time order status updates

## Contributing

1. Follow the Clean Architecture principles
2. Ensure all use cases follow Single Responsibility Principle
3. Add appropriate validation to DTOs
4. Include unit tests for new features
5. Update API documentation

## License

This project is licensed under the UNLICENSED license.
