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
│   │   └── trade-order.entity.ts
│   └── repositories/
│       └── trade-order.repository.interface.ts
├── application/
│   └── use-cases/
│       └── get-all-trade-orders.use-case.ts
├── infrastructure/
│   └── repositories/
│       └── json-trade-order.repository.ts
└── presentation/
    ├── controllers/
    │   └── trade-orders.controller.ts
    └── dtos/
        └── trade-order.dto.ts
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
- **Swagger Documentation** - Available at `/api` endpoint when running
- **Global Validation** - Uses `class-validator` and `class-transformer` with whitelist validation
- **CORS Enabled** - Cross-origin requests allowed
- **Bearer Auth Support** - Configured in Swagger setup

### Configuration
- TypeScript with ES2023 target and nodenext module resolution
- Decorators enabled for NestJS functionality
- Source maps and incremental compilation enabled
- Strict null checks enabled, but flexible type checking for rapid development

### Application Entry
The application bootstraps in `src/main.ts` with:
- Global validation pipes configured
- Swagger documentation setup
- CORS enabled
- Default port 3000 (configurable via PORT env var)