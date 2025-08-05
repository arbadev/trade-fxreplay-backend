# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Commands

### Development
- `pnpm start:dev` - Start development server with hot reload
- `pnpm start:debug` - Start development server with debug mode
- `pnpm build` - Build the application
- `pnpm start:prod` - Run production build

### Code Quality
- `pnpm lint` - Run ESLint with auto-fix
- `pnpm format` - Format code with Prettier

### Testing
- `pnpm test` - Run unit tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:cov` - Run tests with coverage report
- `pnpm test:e2e` - Run end-to-end tests
- `pnpm test:debug` - Run tests in debug mode

## Architecture

This project follows **Clean Architecture** principles with a layered structure:

### Project Structure
```
src/
├── domain/
│   ├── entities/
│   │   └── trade-order.entity.ts           # Business entity with validation and methods
│   └── repositories/
│       └── trade-order.repository.interface.ts  # Repository contract
├── application/
│   └── use-cases/
│       └── get-all-trade-orders.use-case.ts     # Business logic following SRP
├── infrastructure/
│   └── repositories/
│       └── json-trade-order.repository.ts       # JSON-based data persistence
├── presentation/
│   ├── controllers/
│   │   └── trade-orders.controller.ts            # HTTP endpoints
│   └── dtos/
│       └── trade-order.dto.ts                    # Request/response validation
├── app.controller.ts                             # Default NestJS controller
├── app.module.ts                                 # Main application module
├── app.service.ts                                # Default NestJS service
├── main.ts                                       # Application bootstrap
└── trade-order.module.ts                        # Trade order feature module
```

### Core Layers
- **Domain** (`src/domain/`) - Business entities, value objects, and repository interfaces
- **Application** (`src/application/`) - Use cases following SRP
- **Infrastructure** (`src/infrastructure/`) - Concrete implementations of repositories and external services
- **Presentation** (`src/presentation/`) - Controllers, DTOs, and HTTP layer

### Use Case Design Principles

Use cases in the **Application** layer must follow the **Single Responsibility Principle (SRP)**:

- **One responsibility per use case** - Each use case class should handle exactly one business operation
- **Single reason to change** - Use cases should only change when the specific business rule they handle changes
- **Focused and cohesive** - All code within a use case should work toward the same goal
- **Minimal dependencies** - Only inject the specific repositories/services needed for that one operation

#### Use Case Structure
```typescript
export class SpecificActionUseCase {
  constructor(
    private readonly specificRepository: SpecificRepository,
    // Only inject what this use case actually needs
  ) {}

  async execute(input: SpecificInput): Promise<SpecificOutput> {
    // Single, focused responsibility
  }
}
```

#### Examples of SRP-Compliant Use Cases
- `CreateUserUseCase` - Only handles user creation
- `ValidateUserCredentialsUseCase` - Only handles credential validation
- `UpdateUserProfileUseCase` - Only handles profile updates
- `DeleteUserUseCase` - Only handles user deletion

**Avoid** large, multi-purpose use cases like `UserManagementUseCase` that handle multiple operations.

### Key Features
- **Trade Order Management** - Complete CRUD operations for forex trade orders
- **Order Types Support** - Market, limit, stop, and stop-limit orders
- **Order Status Tracking** - Real-time status updates (pending, filled, cancelled, etc.)
- **Profit/Loss Calculations** - Automatic P&L calculation with commission and swap fees
- **Swagger Documentation** - Available at `/api` endpoint when running
- **Global Validation** - Uses `class-validator` and `class-transformer` with whitelist validation
- **CORS Enabled** - Cross-origin requests allowed
- **Bearer Auth Support** - Configured in Swagger setup

### Domain Features
- **TradeOrder Entity** - Rich domain model with business validation and methods
- **Order Type Enums** - MARKET, LIMIT, STOP, STOP_LIMIT
- **Order Side Enums** - BUY, SELL  
- **Order Status Enums** - PENDING, FILLED, PARTIALLY_FILLED, CANCELLED, REJECTED, EXPIRED
- **Business Methods** - isActive(), isClosed(), calculateProfit(), fill(), updateStatus()

### Configuration
- TypeScript with ES2023 target and nodenext module resolution
- Decorators enabled for NestJS functionality
- Source maps and incremental compilation enabled
- Strict null checks enabled, but flexible type checking for rapid development

### Application Entry
The application bootstraps in `src/main.ts` with:
- Global validation pipes configured
- Swagger documentation setup at `/api` endpoint
- CORS enabled for all origins
- Default port 3000 (configurable via PORT env var)
- Whitelist validation enabled to strip unknown properties

### API Endpoints
Current implementation includes:
- `GET /trade-orders` - Retrieve all trade orders (via GetAllTradeOrdersUseCase)
- Swagger documentation available at `http://localhost:3000/api`

### Data Persistence
- **JsonTradeOrderRepository** - File-based JSON storage implementation
- Repository pattern with interface abstraction for future database implementations
- Follows dependency inversion principle