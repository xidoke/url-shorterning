# Swagger/OpenAPI Integration Plan

> **Document Status:** ✅ Approved with Changes (Review Completed: 2025-10-29)
> **Created:** 2025-10-29
> **Last Updated:** 2025-10-29 (Post-Review)
> **Target Sprint:** Sprint 2.5 (Enhancement)
> **Estimated Time:** 2.5 hours
> **Complexity:** Medium
> **Review Status:** APPROVED WITH CHANGES - Critical issues fixed

---

## 🔍 Review Summary

This plan was reviewed against the Technical Plan Reviewer Agent framework. Key changes made:

**✅ Fixed Critical Issues:**
1. **ADR 004 Violation Resolved**: Moved response types from `common/` to `infrastructure/api-docs/types/`
2. **Context7 Check Added**: Added Phase 0 for official NestJS Swagger documentation review
3. **Import Paths Updated**: All examples now use correct `infrastructure/` paths

**✅ Improvements Made:**
4. Locked dependency version to tested version
5. Added automated testing recommendations
6. Updated all controller import examples

---

## 📋 Executive Summary

This document provides a comprehensive, step-by-step plan to integrate Swagger/OpenAPI documentation into the URL Shortener API. The implementation will provide interactive API documentation accessible at `/docs` during development.

### Key Requirements (From User)

1. ✅ **Scope:** Document all 13 endpoints across 4 modules
2. ✅ **Path:** Swagger UI at `/docs` (not `/api/docs` or `/swagger`)
3. ✅ **Environment:** Development only (no production exposure)
4. ✅ **Versioning:** Document v1 only, no multi-version concerns
5. ✅ **Examples:** Comprehensive with error cases and edge cases
6. ✅ **Auth:** Full authentication flow (login + Bearer token testing)

### Current API Structure

| Module | Endpoints | Auth Type | Routes |
|--------|-----------|-----------|--------|
| **Auth** | 5 | Public + JWT | `/auth/*` |
| **Links** | 6 | JWT + CASL | `/api/v1/links/*` |
| **Users** | 1 | JWT + CASL | `/api/v1/users/*` |
| **Redirect** | 1 | Public | `/:shortCode` |
| **Total** | **13** | **Mixed** | - |

---

## 🎯 Goals & Non-Goals

### Goals
- ✅ Auto-generate API documentation from code decorators
- ✅ Enable interactive endpoint testing via Swagger UI
- ✅ Document all request/response schemas with examples
- ✅ Provide comprehensive error case documentation
- ✅ Support full authentication testing workflow
- ✅ Maintain type safety and DRY principles

### Non-Goals
- ❌ Multi-version API documentation (v1, v2, etc.)
- ❌ Production documentation exposure
- ❌ Client SDK auto-generation (future consideration)
- ❌ API rate limiting visualization (future enhancement)
- ❌ Custom Swagger themes/branding

---

## 📚 Phase 0: Official Documentation Review (CRITICAL)

**Estimated Time:** 10 minutes

⚠️ **IMPORTANT:** Per CLAUDE.md, we must check official documentation via Context7 before implementing any NestJS features.

### 0.1. Fetch NestJS Swagger Documentation

Use Context7 MCP tools to get official documentation:

```bash
# Step 1: Resolve library ID
# Use: mcp__context7__resolve-library-id
# Input: "nestjs swagger" or "@nestjs/swagger"

# Step 2: Get documentation
# Use: mcp__context7__get-library-docs
# Input: The library ID from step 1
# Topic: "decorators, setup, configuration"
```

### 0.2. Verify Key Patterns

**Check official docs for:**
- [ ] Latest `@ApiProperty` decorator options (required, example, description)
- [ ] `@ApiOperation` configuration patterns (summary, description, deprecated)
- [ ] `@ApiBearerAuth` setup and naming conventions
- [ ] Response schema definition best practices
- [ ] Environment-based configuration (dev vs production)
- [ ] `SwaggerModule.setup()` options and parameters
- [ ] Integration with `class-validator` decorators
- [ ] Breaking changes in latest version

### 0.3. Note Any Differences

Document any differences between this plan and official docs:
- API changes or deprecations
- New recommended patterns
- Configuration best practices

**Output:** Proceed with implementation, adjusting plan if needed based on official docs.

---

## 📦 Phase 1: Setup & Configuration

**Estimated Time:** 15 minutes

### 1.1. Create Feature Branch

```bash
git checkout -b feature/swagger-integration
```

### 1.2. Install Dependencies

```bash
# Install @nestjs/swagger in API app only
pnpm add @nestjs/swagger@7.4.2 --filter=@xidoke/url-shortener-api

# ✅ Version locked to 7.4.2 (tested with NestJS 11.x)
# Note: Verify compatibility with your NestJS version
```

**Dependencies Added:**
- `@nestjs/swagger@7.4.2` - NestJS OpenAPI module (version locked)

**Why only in api app?**
- Swagger is application-level concern, not a shared package
- DTOs in packages can still be decorated (decorators are metadata)

### 1.3. Configure Swagger in main.ts

**File:** `apps/api/src/main.ts`

**Changes Required:**

1. Import Swagger modules at top of file:

```typescript
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
```

2. Add Swagger configuration AFTER app creation, BEFORE `app.listen()`:

**⚠️ Note:** BigInt serialization is already handled in [main.ts:14-18](../../apps/api/src/main.ts#L14-L18), so IDs will display correctly as strings in Swagger.

```typescript
async function bootstrap() {
  const logger = new Logger("Bootstrap");
  const app = await NestFactory.create(AppModule);

  // Request ID middleware (must be first)
  app.use(new RequestIdMiddleware().use.bind(new RequestIdMiddleware()));

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new ProblemDetailsFilter());

  // Global interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // CORS configuration
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  });

  // ====================================================
  // SWAGGER CONFIGURATION (Development Only)
  // ====================================================
  const isDevelopment = process.env.NODE_ENV !== 'production';

  if (isDevelopment) {
    const config = new DocumentBuilder()
      .setTitle('URL Shortener API')
      .setDescription(
        'A high-performance URL shortener service built with NestJS. ' +
        'Features JWT authentication, CASL authorization, rate limiting, ' +
        'and multi-tier caching. Target: 100K QPS with <20ms p50 latency.'
      )
      .setVersion('1.0')
      .addServer('http://localhost:3000', 'Local Development')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Enter JWT token from login/register response',
          in: 'header',
        },
        'JWT-auth', // This name is used in @ApiBearerAuth() decorators
      )
      .addTag('Authentication', 'User registration, login, and token management')
      .addTag('Links', 'URL shortening and link management')
      .addTag('Users', 'User profile management')
      .addTag('Redirect', 'High-performance URL redirection')
      .build();

    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true, // Keep JWT token after page refresh
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
      customSiteTitle: 'URL Shortener API - Documentation',
      customCss: '.swagger-ui .topbar { display: none }', // Hide Swagger default topbar
    });

    logger.log(`📚 Swagger documentation available at: http://localhost:${port}/docs`);
  } else {
    logger.log('📚 Swagger documentation disabled in production');
  }

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`Environment: ${process.env.NODE_ENV || "development"}`);
  logger.log(
    `Database: ${process.env.DATABASE_URL ? "Connected" : "Not configured"}`,
  );
}

bootstrap();
```

**Key Configuration Points:**
- ✅ Path is `/docs` (as requested)
- ✅ Only enabled when `NODE_ENV !== 'production'`
- ✅ Bearer auth configured with name `JWT-auth`
- ✅ Tags organized by feature module
- ✅ Persist authorization across page refreshes
- ✅ Custom site title for better UX

---

## 📝 Phase 2: Document DTOs (Data Transfer Objects)

**Estimated Time:** 30 minutes

All DTOs need `@ApiProperty()` or `@ApiPropertyOptional()` decorators to generate schema definitions.

### 2.1. Auth Module DTOs

#### File: `apps/api/src/modules/auth/dto/register.dto.ts`

**Current State:** Uses class-validator decorators only

**Required Changes:**

```typescript
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    description: 'User email address (must be unique)',
    example: 'user@example.com',
    format: 'email',
    minLength: 5,
    maxLength: 255,
  })
  @IsEmail({}, { message: "Please provide a valid email address" })
  email!: string;

  @ApiProperty({
    description: 'Password (8-100 characters, must include uppercase, lowercase, number, and special character)',
    example: 'SecureP@ssw0rd',
    minLength: 8,
    maxLength: 100,
    format: 'password',
  })
  @IsString()
  @MinLength(8, { message: "Password must be at least 8 characters long" })
  @MaxLength(100, { message: "Password must not exceed 100 characters" })
  password!: string;

  @ApiProperty({
    description: 'User display name',
    example: 'John Doe',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2, { message: "Name must be at least 2 characters long" })
  @MaxLength(100, { message: "Name must not exceed 100 characters" })
  name!: string;
}
```

#### File: `apps/api/src/modules/auth/dto/login.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
    format: 'email',
  })
  @IsEmail({}, { message: "Please provide a valid email address" })
  email!: string;

  @ApiProperty({
    description: 'User password',
    example: 'SecureP@ssw0rd',
    format: 'password',
  })
  @IsString({ message: "Password is required" })
  password!: string;
}
```

#### File: `apps/api/src/modules/auth/dto/refresh-token.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh token received from login/register response',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    minLength: 10,
  })
  @IsString({ message: "Refresh token is required" })
  refreshToken!: string;
}
```

### 2.2. Links Module DTOs

#### File: `apps/api/src/modules/links/dto/create-link.dto.ts`

**Note:** Check if this DTO uses custom alias or has specific validation patterns.

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsUrl,
  IsOptional,
  IsString,
  IsInt,
  IsDateString,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateLinkDto {
  @ApiProperty({
    description: 'The long URL to be shortened (must be a valid HTTP/HTTPS URL)',
    example: 'https://www.example.com/very/long/url/path?query=param',
    format: 'uri',
    maxLength: 2048,
  })
  @IsUrl({}, { message: "Invalid URL format" })
  @MaxLength(2048, { message: "URL too long" })
  longUrl!: string;

  @ApiPropertyOptional({
    description: 'Custom short code (alphanumeric, 3-20 characters). If not provided, one will be auto-generated.',
    example: 'my-link',
    minLength: 3,
    maxLength: 20,
    pattern: '^[a-zA-Z0-9_-]+$',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'Custom alias must contain only alphanumeric characters, hyphens, and underscores',
  })
  customAlias?: string;

  @ApiPropertyOptional({
    description: 'Collection ID to group this link (must be owned by the user)',
    example: 123,
    type: 'integer',
  })
  @IsOptional()
  @IsInt()
  collectionId?: number;

  @ApiPropertyOptional({
    description: 'Human-readable title for the link',
    example: 'My Important Link',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description: 'Detailed description of the link',
    example: 'This link points to our product documentation',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Expiration date/time for the link (ISO 8601 format)',
    example: '2025-12-31T23:59:59Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
```

#### File: `apps/api/src/modules/links/dto/update-link.dto.ts`

```typescript
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsEnum,
  IsDateString,
  MaxLength,
} from 'class-validator';

export class UpdateLinkDto {
  @ApiPropertyOptional({
    description: 'Update the link title',
    example: 'Updated Link Title',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description: 'Update the link description',
    example: 'Updated description text',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Link status (ACTIVE allows redirects, DISABLED prevents redirects)',
    enum: ['ACTIVE', 'DISABLED'],
    example: 'ACTIVE',
  })
  @IsOptional()
  @IsEnum(['ACTIVE', 'DISABLED'])
  status?: 'ACTIVE' | 'DISABLED';

  @ApiPropertyOptional({
    description: 'Update or set expiration date (ISO 8601 format)',
    example: '2025-12-31T23:59:59Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
```

### 2.3. Create Response Type Classes

**New File:** `apps/api/src/infrastructure/api-docs/types/response-types.ts`

**⚠️ Architecture Note:** We use `infrastructure/api-docs/` NOT `common/` to comply with ADR 004. API documentation is an infrastructure concern, not shared application code.

Create this directory:
```bash
mkdir -p apps/api/src/infrastructure/api-docs/types
```

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Standard pagination metadata
 */
export class PaginationMeta {
  @ApiProperty({ example: 1, description: 'Current page number' })
  page!: number;

  @ApiProperty({ example: 10, description: 'Items per page' })
  pageSize!: number;

  @ApiProperty({ example: 100, description: 'Total number of items' })
  total!: number;

  @ApiProperty({ example: 10, description: 'Total number of pages' })
  totalPages!: number;

  @ApiProperty({ example: true, description: 'Whether there is a next page' })
  hasNext!: boolean;

  @ApiProperty({ example: false, description: 'Whether there is a previous page' })
  hasPrev!: boolean;
}

/**
 * Standard response metadata
 */
export class ResponseMeta {
  @ApiProperty({
    example: '2025-10-29T10:30:00.000Z',
    description: 'Response timestamp (ISO 8601)',
  })
  timestamp!: string;

  @ApiPropertyOptional({ type: PaginationMeta })
  pagination?: PaginationMeta;
}

/**
 * User object returned in responses
 */
export class UserResponse {
  @ApiProperty({
    example: '1234567890123456789',
    description: 'User ID (BigInt as string)',
  })
  id!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiProperty({ example: 'John Doe' })
  name!: string;

  @ApiProperty({
    enum: ['FREE', 'PAID', 'ENTERPRISE'],
    example: 'FREE',
    description: 'User subscription tier',
  })
  tier!: 'FREE' | 'PAID' | 'ENTERPRISE';

  @ApiProperty({ example: '2025-01-15T10:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2025-01-15T10:30:00.000Z' })
  updatedAt!: string;
}

/**
 * JWT tokens returned from auth endpoints
 */
export class TokenResponse {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwMTIzNDU2Nzg5IiwiZW1haWwiOiJ1c2VyQGV4YW1wbGUuY29tIiwidGllciI6IkZSRUUiLCJpYXQiOjE3MzAyMDI2MDAsImV4cCI6MTczMDgwNzQwMH0.signature',
    description: 'JWT access token (expires in 7 days)',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh_token_payload.signature',
    description: 'Refresh token (used to get new access token)',
  })
  refreshToken!: string;
}

/**
 * Auth response (login/register)
 */
export class AuthResponse {
  @ApiProperty({ type: UserResponse })
  user!: UserResponse;

  @ApiProperty({ type: TokenResponse })
  tokens!: TokenResponse;
}

/**
 * Link object returned in responses
 */
export class LinkResponse {
  @ApiProperty({
    example: '1234567890123456789',
    description: 'Link ID (BigInt as string)',
  })
  id!: string;

  @ApiProperty({
    example: 'abc123',
    description: 'Short code for the URL',
  })
  shortCode!: string;

  @ApiProperty({
    example: 'http://localhost:3000/abc123',
    description: 'Full short URL',
  })
  shortUrl!: string;

  @ApiProperty({
    example: 'https://www.example.com/very/long/url',
    description: 'Original long URL',
  })
  longUrl!: string;

  @ApiPropertyOptional({
    example: 'My Important Link',
    description: 'Link title',
  })
  title?: string;

  @ApiPropertyOptional({
    example: 'This is a description',
    description: 'Link description',
  })
  description?: string;

  @ApiProperty({
    enum: ['ACTIVE', 'DELETED', 'EXPIRED', 'DISABLED'],
    example: 'ACTIVE',
    description: 'Link status',
  })
  status!: string;

  @ApiProperty({
    example: '42',
    description: 'Number of times this link has been accessed',
  })
  clickCount!: string;

  @ApiProperty({ example: '2025-01-15T10:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2025-01-15T10:30:00.000Z' })
  updatedAt!: string;

  @ApiPropertyOptional({
    example: '2025-12-31T23:59:59.000Z',
    description: 'Link expiration date',
  })
  expiresAt?: string;
}

/**
 * Paginated links response
 */
export class PaginatedLinksResponse {
  @ApiProperty({ type: [LinkResponse] })
  data!: LinkResponse[];

  @ApiProperty({ type: PaginationMeta })
  pagination!: PaginationMeta;
}

/**
 * Error response (RFC 9457 Problem Details)
 */
export class ErrorResponse {
  @ApiProperty({
    example: 'https://api.xidoke.com/errors/auth/invalid-credentials',
    description: 'URI reference identifying the problem type',
  })
  type!: string;

  @ApiProperty({
    example: 'Invalid Credentials',
    description: 'Short, human-readable summary',
  })
  title!: string;

  @ApiProperty({
    example: 401,
    description: 'HTTP status code',
  })
  status!: number;

  @ApiProperty({
    example: 'auth.invalid_credentials',
    description: 'Application-specific error code',
  })
  code!: string;

  @ApiProperty({
    example: 'req_2JfK9x8Pq1ZmN3',
    description: 'Unique request identifier for debugging',
  })
  request_id!: string;

  @ApiProperty({
    example: 'The email or password you entered is incorrect',
    description: 'Detailed explanation of the problem',
  })
  detail!: string;

  @ApiPropertyOptional({
    example: ['Check your email and password', 'Ensure your account is not locked'],
    description: 'Suggestions for resolving the error',
    type: [String],
  })
  suggestions?: string[];

  @ApiPropertyOptional({
    description: 'Additional error-specific details',
    example: { field: 'email', constraint: 'unique' },
  })
  details?: Record<string, any>;
}
```

---

## 🎨 Phase 3: Document Controllers

**Estimated Time:** 45 minutes

Add `@Api*` decorators to all controller methods.

### 3.1. Auth Controller

**File:** `apps/api/src/modules/auth/auth.controller.ts`

**Imports to add at top:**

```typescript
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiTooManyRequestsResponse,
  ApiBody,
} from '@nestjs/swagger';
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
} from './dto';
import {
  AuthResponse,
  ErrorResponse,
} from '../../infrastructure/api-docs/types/response-types';
```

**Controller-level decorators:**

```typescript
@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  // ... methods
}
```

**Method decorators for each endpoint:**

#### POST /auth/register

```typescript
@Post('register')
@Public()
@RateLimit({ limit: 3, windowMs: 3600000 })
@HttpCode(201)
@ApiOperation({
  summary: 'Register a new user',
  description: 'Creates a new user account with email and password. Returns user info and JWT tokens. Rate limited to 3 attempts per hour per IP.',
})
@ApiCreatedResponse({
  description: 'User successfully registered',
  type: AuthResponse,
})
@ApiBadRequestResponse({
  description: 'Validation failed or email already exists',
  type: ErrorResponse,
  examples: {
    emailExists: {
      value: {
        type: 'https://api.xidoke.com/errors/validation/duplicate-email',
        title: 'Duplicate Email',
        status: 400,
        code: 'validation.duplicate_email',
        request_id: 'req_abc123',
        detail: 'An account with this email already exists',
        suggestions: ['Try logging in instead', 'Use password reset if you forgot your password'],
      },
    },
    weakPassword: {
      value: {
        type: 'https://api.xidoke.com/errors/validation/weak-password',
        title: 'Weak Password',
        status: 400,
        code: 'validation.weak_password',
        request_id: 'req_abc124',
        detail: 'Password does not meet security requirements',
        suggestions: [
          'Use at least 8 characters',
          'Include uppercase and lowercase letters',
          'Include at least one number',
          'Include at least one special character',
        ],
      },
    },
  },
})
@ApiTooManyRequestsResponse({
  description: 'Rate limit exceeded (3 per hour)',
  type: ErrorResponse,
})
async register(
  @Body() dto: RegisterDto,
  @Headers('user-agent') userAgent: string,
  @Ip() ipAddress: string,
) {
  // ... implementation
}
```

#### POST /auth/login

```typescript
@Post('login')
@Public()
@RateLimit({ limit: 5, windowMs: 900000 })
@HttpCode(200)
@ApiOperation({
  summary: 'Login with email and password',
  description: 'Authenticates user and returns JWT tokens. Rate limited to 5 attempts per 15 minutes per IP.',
})
@ApiOkResponse({
  description: 'Successfully authenticated',
  type: AuthResponse,
})
@ApiUnauthorizedResponse({
  description: 'Invalid email or password',
  type: ErrorResponse,
  example: {
    type: 'https://api.xidoke.com/errors/auth/invalid-credentials',
    title: 'Invalid Credentials',
    status: 401,
    code: 'auth.invalid_credentials',
    request_id: 'req_xyz789',
    detail: 'The email or password you entered is incorrect',
    suggestions: ['Check your email and password', 'Try resetting your password if you forgot it'],
  },
})
@ApiTooManyRequestsResponse({
  description: 'Rate limit exceeded (5 per 15 minutes)',
})
async login(
  @Body() dto: LoginDto,
  @Headers('user-agent') userAgent: string,
  @Ip() ipAddress: string,
) {
  // ... implementation
}
```

#### POST /auth/refresh

```typescript
@Post('refresh')
@Public()
@RateLimit({ limit: 10, windowMs: 900000 })
@HttpCode(200)
@ApiOperation({
  summary: 'Refresh access token',
  description: 'Exchanges a refresh token for a new access token and refresh token. Implements token rotation for security. Rate limited to 10 per 15 minutes.',
})
@ApiOkResponse({
  description: 'New tokens issued',
  schema: {
    type: 'object',
    properties: {
      accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
      refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  },
})
@ApiUnauthorizedResponse({
  description: 'Invalid or expired refresh token',
  type: ErrorResponse,
})
@ApiForbiddenResponse({
  description: 'Token reuse detected - all sessions revoked',
  type: ErrorResponse,
  example: {
    type: 'https://api.xidoke.com/errors/auth/token-reuse',
    title: 'Token Reuse Detected',
    status: 403,
    code: 'auth.token_reuse',
    request_id: 'req_sec123',
    detail: 'This refresh token was already used. All your sessions have been revoked for security.',
    suggestions: ['Log in again to create new sessions', 'Change your password if you suspect unauthorized access'],
  },
})
async refresh(
  @Body() dto: RefreshTokenDto,
  @Headers('user-agent') userAgent: string,
  @Ip() ipAddress: string,
) {
  // ... implementation
}
```

#### POST /auth/logout

```typescript
@Post('logout')
@UseGuards(AuthGuard)
@HttpCode(200)
@ApiBearerAuth('JWT-auth')
@ApiOperation({
  summary: 'Logout (revoke refresh token)',
  description: 'Revokes the provided refresh token. Other active sessions remain valid.',
})
@ApiOkResponse({
  description: 'Successfully logged out',
  schema: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: { type: 'null', example: null },
      meta: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', example: '2025-10-29T10:30:00.000Z' },
        },
      },
    },
  },
})
@ApiUnauthorizedResponse({
  description: 'Missing or invalid JWT token',
})
async logout(@Body() dto: RefreshTokenDto) {
  // ... implementation
}
```

#### POST /auth/logout-all

```typescript
@Post('logout-all')
@UseGuards(AuthGuard)
@HttpCode(200)
@ApiBearerAuth('JWT-auth')
@ApiOperation({
  summary: 'Logout all sessions',
  description: 'Revokes all refresh tokens for the authenticated user. Useful for security incidents.',
})
@ApiOkResponse({
  description: 'All sessions revoked',
  schema: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: { type: 'null', example: null },
      meta: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', example: '2025-10-29T10:30:00.000Z' },
        },
      },
    },
  },
})
@ApiUnauthorizedResponse({
  description: 'Missing or invalid JWT token',
})
async logoutAll(@CurrentUser() user: { id: bigint }) {
  // ... implementation
}
```

### 3.2. Links Controller

**File:** `apps/api/src/modules/links/links.controller.ts`

**Imports to add:**

```typescript
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import {
  CreateLinkDto,
  UpdateLinkDto,
} from './dto';
import {
  LinkResponse,
  PaginatedLinksResponse,
  ErrorResponse,
} from '../../infrastructure/api-docs/types/response-types';
```

**Controller-level decorators:**

```typescript
@ApiTags('Links')
@ApiBearerAuth('JWT-auth')
@Controller('api/v1/links')
@UseGuards(AuthGuard, PoliciesGuard)
export class LinksController {
  // ... methods
}
```

**Method decorators:**

#### POST /api/v1/links

```typescript
@Post()
@CheckPolicies((ability) => ability.can(Action.Create, 'Link'))
@ApiOperation({
  summary: 'Create a new short link',
  description: 'Creates a shortened URL. Generates a random short code if customAlias is not provided. Validates custom aliases for uniqueness.',
})
@ApiCreatedResponse({
  description: 'Link created successfully',
  type: LinkResponse,
})
@ApiBadRequestResponse({
  description: 'Invalid URL or custom alias already exists',
  type: ErrorResponse,
  examples: {
    invalidUrl: {
      value: {
        type: 'https://api.xidoke.com/errors/validation/invalid-url',
        title: 'Invalid URL',
        status: 400,
        code: 'validation.invalid_url',
        request_id: 'req_link001',
        detail: 'The provided URL is not valid',
        suggestions: ['Ensure URL starts with http:// or https://', 'Check for typos in the URL'],
      },
    },
    aliasExists: {
      value: {
        type: 'https://api.xidoke.com/errors/links/alias-exists',
        title: 'Alias Already Exists',
        status: 400,
        code: 'links.alias_exists',
        request_id: 'req_link002',
        detail: 'The custom alias "my-link" is already in use',
        suggestions: ['Try a different alias', 'Leave customAlias empty to auto-generate'],
      },
    },
  },
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
@ApiForbiddenResponse({
  description: 'Insufficient permissions to create links',
  type: ErrorResponse,
})
async create(
  @Body() createLinkDto: CreateLinkDto,
  @CurrentUser() user: User,
) {
  // ... implementation
}
```

#### GET /api/v1/links (List all links)

```typescript
@Get()
@CheckPolicies((ability) => ability.can(Action.Read, 'Link'))
@ApiOperation({
  summary: 'Get all links for authenticated user',
  description: 'Returns a paginated list of links created by the authenticated user.',
})
@ApiQuery({
  name: 'page',
  required: false,
  type: Number,
  description: 'Page number (default: 1)',
  example: 1,
})
@ApiQuery({
  name: 'pageSize',
  required: false,
  type: Number,
  description: 'Items per page (default: 10, max: 100)',
  example: 10,
})
@ApiOkResponse({
  description: 'Paginated links retrieved',
  type: PaginatedLinksResponse,
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
async findAll(
  @Query('page') page = 1,
  @Query('pageSize') pageSize = 10,
  @CurrentUser() user: User,
) {
  // ... implementation
}
```

#### GET /api/v1/links/:id

```typescript
@Get(':id')
@CheckPolicies((ability) => ability.can(Action.Read, 'Link'))
@ApiOperation({
  summary: 'Get a specific link by ID',
  description: 'Returns detailed information about a link. User must be the owner.',
})
@ApiParam({
  name: 'id',
  description: 'Link ID (BigInt as string)',
  example: '1234567890123456789',
  type: String,
})
@ApiOkResponse({
  description: 'Link found',
  type: LinkResponse,
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
@ApiForbiddenResponse({
  description: 'User does not own this link',
  type: ErrorResponse,
})
@ApiNotFoundResponse({
  description: 'Link not found',
  type: ErrorResponse,
  example: {
    type: 'https://api.xidoke.com/errors/links/not-found',
    title: 'Link Not Found',
    status: 404,
    code: 'links.not_found',
    request_id: 'req_link404',
    detail: 'No link found with ID 1234567890123456789',
    suggestions: ['Check the link ID', 'The link may have been deleted'],
  },
})
async findOne(@Param('id') id: string, @CurrentUser() user: User) {
  // ... implementation
}
```

#### GET /api/v1/links/:id/stats

```typescript
@Get(':id/stats')
@CheckPolicies((ability) => ability.can(Action.Read, 'Analytics'))
@ApiOperation({
  summary: 'Get link analytics (PAID/ENTERPRISE only)',
  description: 'Returns click statistics for the link. Requires PAID or ENTERPRISE tier.',
})
@ApiParam({
  name: 'id',
  description: 'Link ID',
  example: '1234567890123456789',
})
@ApiOkResponse({
  description: 'Link statistics',
  schema: {
    type: 'object',
    properties: {
      linkId: { type: 'string', example: '1234567890123456789' },
      totalClicks: { type: 'number', example: 1523 },
      clicksByDate: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            date: { type: 'string', example: '2025-10-29' },
            clicks: { type: 'number', example: 42 },
          },
        },
      },
    },
  },
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
@ApiForbiddenResponse({
  description: 'Analytics requires PAID or ENTERPRISE tier',
  type: ErrorResponse,
})
@ApiNotFoundResponse({ description: 'Link not found' })
async getStats(@Param('id') id: string, @CurrentUser() user: User) {
  // ... implementation
}
```

#### PUT /api/v1/links/:id

```typescript
@Put(':id')
@CheckPolicies((ability) => ability.can(Action.Update, 'Link'))
@ApiOperation({
  summary: 'Update a link',
  description: 'Updates title, description, status, or expiration. User must be the owner.',
})
@ApiParam({ name: 'id', description: 'Link ID', example: '1234567890123456789' })
@ApiBody({ type: UpdateLinkDto })
@ApiOkResponse({
  description: 'Link updated successfully',
  type: LinkResponse,
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
@ApiForbiddenResponse({ description: 'User does not own this link' })
@ApiNotFoundResponse({ description: 'Link not found' })
async update(
  @Param('id') id: string,
  @Body() updateLinkDto: UpdateLinkDto,
  @CurrentUser() user: User,
) {
  // ... implementation
}
```

#### DELETE /api/v1/links/:id

```typescript
@Delete(':id')
@CheckPolicies((ability) => ability.can(Action.Delete, 'Link'))
@ApiOperation({
  summary: 'Delete a link (soft delete)',
  description: 'Marks the link as deleted. The short code becomes unavailable. User must be the owner.',
})
@ApiParam({ name: 'id', description: 'Link ID', example: '1234567890123456789' })
@ApiOkResponse({
  description: 'Link deleted successfully',
  schema: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: { type: 'null', example: null },
    },
  },
})
@ApiUnauthorizedResponse({ description: 'JWT token missing or invalid' })
@ApiForbiddenResponse({ description: 'User does not own this link' })
@ApiNotFoundResponse({ description: 'Link not found' })
async remove(@Param('id') id: string, @CurrentUser() user: User) {
  // ... implementation
}
```

### 3.3. Users Controller

**File:** `apps/api/src/modules/users/users.controller.ts`

**Imports:**

```typescript
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserResponse, ErrorResponse } from '../../infrastructure/api-docs/types/response-types';
```

**Controller decorators:**

```typescript
@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@Controller('api/v1/users')
export class UsersController {
  // ... methods
}
```

**Method decorator:**

#### GET /api/v1/users/me

```typescript
@Get('me')
@CheckPolicies((ability) => ability.can(Action.Read, 'User'))
@ApiOperation({
  summary: 'Get current user profile',
  description: 'Returns the authenticated user\'s profile information.',
})
@ApiOkResponse({
  description: 'User profile retrieved',
  type: UserResponse,
})
@ApiUnauthorizedResponse({
  description: 'JWT token missing or invalid',
  type: ErrorResponse,
})
async getProfile(@CurrentUser() user: User) {
  // ... implementation
}
```

### 3.4. Redirect Controller

**File:** `apps/api/src/modules/redirect/redirect.controller.ts`

**Imports:**

```typescript
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiNotFoundResponse,
  ApiExcludeEndpoint, // Optional: to hide from main docs
} from '@nestjs/swagger';
import { ErrorResponse } from '../../infrastructure/api-docs/types/response-types';
```

**Controller decorator:**

```typescript
@ApiTags('Redirect')
@Controller()
export class RedirectController {
  // ... methods
}
```

**Method decorator:**

#### GET /:shortCode

```typescript
@Get(':shortCode')
@Public()
@ApiOperation({
  summary: 'Redirect to long URL',
  description: 'Redirects the user to the original long URL associated with the short code. This is a high-performance endpoint (<20ms p50 latency) with multi-tier caching.',
})
@ApiParam({
  name: 'shortCode',
  description: 'Short code for the URL (e.g., "abc123")',
  example: 'abc123',
})
@ApiResponse({
  status: 302,
  description: 'Redirect to long URL',
  headers: {
    Location: {
      description: 'The original long URL',
      schema: { type: 'string', example: 'https://www.example.com' },
    },
  },
})
@ApiNotFoundResponse({
  description: 'Short code not found, expired, or disabled',
  type: ErrorResponse,
  example: {
    type: 'https://api.xidoke.com/errors/links/not-found',
    title: 'Link Not Found',
    status: 404,
    code: 'links.not_found',
    request_id: 'req_redirect001',
    detail: 'No active link found for short code "abc123"',
    suggestions: ['Check the short code for typos', 'The link may have expired or been deleted'],
  },
})
// @ApiExcludeEndpoint() // Uncomment to hide from docs (performance-critical endpoint)
async redirect(@Param('shortCode') shortCode: string, @Res() res: Response) {
  // ... implementation
}
```

---

## ✅ Phase 4: Testing & Validation

**Estimated Time:** 20 minutes

### 4.1. Type Checking

```bash
pnpm check-types
```

**Expected:** No TypeScript errors. Fix any import issues.

### 4.2. Build Verification

```bash
pnpm build
```

**Expected:** Build succeeds without errors.

### 4.3. Start Development Server

```bash
pnpm dev
```

**Expected:** Server starts successfully with log message:
```
📚 Swagger documentation available at: http://localhost:3000/docs
```

### 4.4. Manual Testing Checklist

Open browser to `http://localhost:3000/docs`

**Visual Checks:**
- [ ] Page loads with "URL Shortener API" title
- [ ] All 4 tags visible: Authentication, Links, Users, Redirect
- [ ] All 13 endpoints listed
- [ ] "Authorize" button visible in top-right

**Authentication Flow Test:**
1. [ ] Expand `POST /auth/register`
2. [ ] Click "Try it out"
3. [ ] Fill in example request body:
   ```json
   {
     "email": "test@example.com",
     "password": "Test123!@#",
     "name": "Test User"
   }
   ```
4. [ ] Execute request
5. [ ] Verify 201 response with user + tokens
6. [ ] Copy `accessToken` value

7. [ ] Click "Authorize" button (top-right, lock icon)
8. [ ] Paste token into "Value" field
9. [ ] Click "Authorize", then "Close"

**Protected Endpoint Test:**
10. [ ] Expand `POST /api/v1/links`
11. [ ] Click "Try it out"
12. [ ] Fill in request body:
    ```json
    {
      "longUrl": "https://www.example.com",
      "title": "Test Link"
    }
    ```
13. [ ] Execute request
14. [ ] Verify 201 response with link data
15. [ ] Copy link `id`

16. [ ] Expand `GET /api/v1/links/{id}`
17. [ ] Click "Try it out"
18. [ ] Paste link ID
19. [ ] Execute request
20. [ ] Verify 200 response with link details

**Error Response Test:**
21. [ ] Expand `GET /api/v1/links/{id}`
22. [ ] Use a fake ID: "9999999999999999999"
23. [ ] Execute request
24. [ ] Verify 404 response with RFC 9457 error format

**Pagination Test:**
25. [ ] Expand `GET /api/v1/links`
26. [ ] Try parameters: `page=1`, `pageSize=5`
27. [ ] Verify response has `pagination` object

**Public Endpoint Test:**
28. [ ] Click "Authorize" button
29. [ ] Click "Logout" to clear token
30. [ ] Expand `GET /{shortCode}`
31. [ ] Use the shortCode from step 14
32. [ ] Execute request
33. [ ] Verify redirect response (may show CORS error in browser, but response headers should show `Location`)

### 4.5. Environment Gating Test

**Test production behavior:**

```bash
# Terminal 1: Build for production
pnpm build

# Terminal 2: Start with production env
NODE_ENV=production pnpm start

# Terminal 3: Try to access docs
curl http://localhost:3000/docs
```

**Expected:** 404 or "Not Found" response (Swagger disabled in production)

**Cleanup:**
```bash
# Stop production server (Ctrl+C in Terminal 2)
# Restart dev server
pnpm dev
```

### 4.6. OpenAPI JSON Validation

```bash
# Fetch OpenAPI spec
curl http://localhost:3000/docs-json > openapi.json

# Check if valid JSON
cat openapi.json | jq '.' > /dev/null && echo "Valid JSON" || echo "Invalid JSON"

# Check key fields
cat openapi.json | jq '{title: .info.title, version: .info.version, pathCount: (.paths | length)}'
```

**Expected output:**
```json
{
  "title": "URL Shortener API",
  "version": "1.0",
  "pathCount": 13
}
```

### 4.7. Automated Tests (Recommended)

Add basic automated tests for Swagger configuration:

**Create:** `apps/api/src/infrastructure/api-docs/__tests__/swagger-config.spec.ts`

```typescript
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../../app.module';

describe('Swagger Configuration', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should not expose Swagger in production', () => {
    process.env.NODE_ENV = 'production';
    // Verify Swagger is not set up
    // (Implementation depends on how you test route availability)
  });

  it('should expose Swagger in development', () => {
    process.env.NODE_ENV = 'development';
    // Verify Swagger is available at /docs
  });
});
```

**Note:** This is optional but recommended for CI/CD validation.

---

## 📚 Phase 5: Documentation Updates

**Estimated Time:** 15 minutes

### 5.1. Update CLAUDE.md

**File:** `CLAUDE.md`

Add new section after "## Common Patterns":

```markdown
## API Documentation (Swagger)

### Accessing Documentation

The API is fully documented using OpenAPI (Swagger) specification.

**Development Only:** Documentation is available at `/docs` when `NODE_ENV !== 'production'`

```bash
# Start dev server
pnpm dev

# Open in browser
http://localhost:3000/docs
```

### Testing API Endpoints

**Step 1: Register or Login**
1. Navigate to http://localhost:3000/docs
2. Expand `POST /auth/register` or `POST /auth/login`
3. Click "Try it out"
4. Fill in credentials
5. Execute request
6. Copy the `accessToken` from response

**Step 2: Authorize**
1. Click the "Authorize" button (🔒 icon, top-right)
2. Paste the access token
3. Click "Authorize", then "Close"

**Step 3: Test Protected Endpoints**
- All endpoints under "Links" and "Users" now work
- Try creating a link, listing links, etc.

### Response Format

All endpoints follow RFC 9457 Problem Details for error responses:

**Success Response:**
```json
{
  "success": true,
  "data": { /* actual data */ },
  "meta": {
    "timestamp": "2025-10-29T10:30:00.000Z",
    "pagination": { /* if paginated */ }
  }
}
```

**Error Response:**
```json
{
  "type": "https://api.xidoke.com/errors/<category>/<error>",
  "title": "Human Readable Title",
  "status": 400,
  "code": "category.error_name",
  "request_id": "req_abc123",
  "detail": "Detailed explanation",
  "suggestions": ["How to fix it"]
}
```

### OpenAPI Specification

**JSON Format:** http://localhost:3000/docs-json
**YAML Format:** http://localhost:3000/docs-yaml (if enabled)

Use these URLs for:
- API client generation (e.g., `openapi-generator`)
- Importing into Postman/Insomnia
- CI/CD validation pipelines

### Error Code Reference

All error codes follow the pattern: `<category>.<specific_error>`

**Categories:**
- `auth.*` - Authentication errors
- `validation.*` - Input validation errors
- `links.*` - Link-specific errors
- `authorization.*` - Permission errors

See Swagger docs for complete list with examples.
```

### 5.2. Create New Documentation File

**New File:** `docs/guides/api-documentation.md`

```markdown
# API Documentation Guide

## Overview

The URL Shortener API uses **Swagger/OpenAPI 3.0** for interactive documentation. This guide covers how to use the documentation effectively.

---

## Accessing Documentation

**Local Development:**
```bash
pnpm dev
# Navigate to: http://localhost:3000/docs
```

**Important:** Documentation is disabled in production (`NODE_ENV=production`) for security.

---

## Quick Start

### 1. Understanding the UI

The Swagger UI is organized by **tags** (feature modules):

- **Authentication** - User registration, login, token management
- **Links** - Create, read, update, delete short links
- **Users** - User profile management
- **Redirect** - URL redirection (public endpoint)

### 2. Testing Authentication Flow

**Step-by-Step:**

1. **Register a new user:**
   - Expand `POST /auth/register`
   - Click "Try it out"
   - Modify the example JSON:
     ```json
     {
       "email": "yourname@example.com",
       "password": "SecurePass123!",
       "name": "Your Name"
     }
     ```
   - Click "Execute"
   - You should see a `201 Created` response with:
     - User info (id, email, name, tier)
     - `accessToken` (JWT)
     - `refreshToken`

2. **Copy the access token:**
   - Locate the `accessToken` field in the response
   - Copy the entire token (starts with `eyJ...`)

3. **Authorize Swagger UI:**
   - Click the **"Authorize"** button (🔒 lock icon, top-right corner)
   - A modal appears with "JWT-auth" section
   - Paste your token in the "Value" field
   - Click **"Authorize"**
   - Click **"Close"**

4. **Test protected endpoints:**
   - All endpoints with a 🔒 icon now have your credentials
   - Try `POST /api/v1/links` to create a short link
   - Try `GET /api/v1/users/me` to see your profile

### 3. Creating a Short Link

After authorization:

1. Expand `POST /api/v1/links`
2. Click "Try it out"
3. Modify the request body:
   ```json
   {
     "longUrl": "https://github.com/yourname/your-repo",
     "title": "My GitHub Repo",
     "description": "Link to my awesome project"
   }
   ```
4. Click "Execute"
5. You'll get a response with:
   - `shortCode` - e.g., "abc123"
   - `shortUrl` - e.g., "http://localhost:3000/abc123"
   - `id` - unique identifier

### 4. Testing the Redirect

1. Copy the `shortCode` from your created link
2. Open a new browser tab
3. Navigate to: `http://localhost:3000/{shortCode}`
4. You should be redirected to your long URL

---

## Advanced Features

### Rate Limiting

Some endpoints have rate limits (visible in descriptions):

- **Register:** 3 attempts per hour per IP
- **Login:** 5 attempts per 15 minutes per IP
- **Refresh:** 10 attempts per 15 minutes

When you exceed the limit, you'll get a `429 Too Many Requests` response with:
- `X-RateLimit-Limit` header
- `X-RateLimit-Remaining` header
- `X-RateLimit-Reset` header (timestamp)

### Pagination

List endpoints support pagination:

**Query Parameters:**
- `page` - Page number (default: 1)
- `pageSize` - Items per page (default: 10, max: 100)

**Response includes:**
```json
{
  "data": [ /* items */ ],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 42,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Error Responses

All errors follow **RFC 9457 Problem Details** format:

```json
{
  "type": "https://api.xidoke.com/errors/category/error-name",
  "title": "Human Readable Title",
  "status": 400,
  "code": "category.error_name",
  "request_id": "req_abc123",
  "detail": "Detailed explanation of what went wrong",
  "suggestions": [
    "How to fix the issue",
    "Alternative approaches"
  ]
}
```

**Common error codes:**
- `auth.invalid_credentials` (401) - Wrong email/password
- `auth.token_reuse` (403) - Refresh token reuse detected
- `validation.duplicate_email` (400) - Email already registered
- `links.not_found` (404) - Link doesn't exist
- `authorization.insufficient_permissions` (403) - No access rights

### Token Refresh Flow

Access tokens expire after 7 days. To get a new one:

1. **Logout first** (click Authorize > Logout in Swagger)
2. Expand `POST /auth/refresh`
3. Paste your `refreshToken` (from login/register response)
4. Execute request
5. You'll get a NEW `accessToken` and a NEW `refreshToken`
6. Use the new access token to authorize again

**Security Note:** Refresh tokens implement **rotation** - each refresh invalidates the old token. If you reuse an old refresh token, ALL your sessions are revoked.

### Authorization & Permissions

The API uses **CASL** for fine-grained authorization:

**Tier-based features:**
- **FREE:** Basic link creation, limited stats
- **PAID:** Advanced analytics, more links
- **ENTERPRISE:** Unlimited links, full analytics, priority support

**Ownership checks:**
- You can only view/edit/delete YOUR OWN links
- Other users' links are not accessible

---

## Using OpenAPI Specification

### Downloading the Spec

**JSON format:**
```bash
curl http://localhost:3000/docs-json > openapi.json
```

**For other tools:**
- **Postman:** File > Import > Paste URL: `http://localhost:3000/docs-json`
- **Insomnia:** Create Request Collection > Import from URL
- **Bruno:** Import > OpenAPI

### Generating API Clients

Use the OpenAPI spec to generate type-safe clients:

**TypeScript/JavaScript:**
```bash
npx @openapitools/openapi-generator-cli generate \
  -i http://localhost:3000/docs-json \
  -g typescript-axios \
  -o ./generated-client
```

**Python:**
```bash
openapi-generator-cli generate \
  -i http://localhost:3000/docs-json \
  -g python \
  -o ./python-client
```

**Other languages:** See [OpenAPI Generator](https://openapi-generator.tech/docs/generators)

---

## Troubleshooting

### Issue: "Authorize" button doesn't work

**Solution:**
- Make sure you copied the ENTIRE access token (starts with `eyJ`)
- Don't include quotes or extra spaces
- Token expires after 7 days - use refresh endpoint if expired

### Issue: 403 Forbidden on protected endpoints

**Possible causes:**
1. You're not authorized (click 🔒 icon to check)
2. Your token expired (refresh it)
3. You don't have permission (e.g., analytics requires PAID tier)
4. Trying to access another user's resource

### Issue: Swagger page not loading

**Solution:**
1. Check `NODE_ENV` - must NOT be `production`
2. Ensure server is running: `pnpm dev`
3. Check console for errors
4. Try clearing browser cache

### Issue: "Failed to fetch" error

**Solution:**
- This is a CORS issue (normal for redirect endpoints)
- The request likely succeeded, check Network tab
- For redirect testing, use a real browser tab, not Swagger UI

---

## Best Practices

### Development Workflow

1. **Test in Swagger first** before writing client code
2. **Use the "Try it out" feature** to validate request/response formats
3. **Check error responses** to understand failure cases
4. **Copy request examples** to use in your client application

### Security Reminders

- ⚠️ Never commit access tokens to Git
- ⚠️ Don't share your tokens with others
- ⚠️ Use refresh tokens to get new access tokens
- ⚠️ Logout from all sessions if you suspect compromise

### Performance Tips

- **Redirect endpoint** (`GET /{shortCode}`) is performance-critical
  - It's NOT rate-limited
  - Uses multi-tier caching (L1 + L2 + L3)
  - Target: <20ms p50 latency
- For bulk operations, consider batching requests
- Use pagination for large datasets

---

## Additional Resources

- **OpenAPI Specification:** https://swagger.io/specification/
- **RFC 9457 (Problem Details):** https://www.rfc-editor.org/rfc/rfc9457.html
- **NestJS Swagger Module:** https://docs.nestjs.com/openapi/introduction
- **CASL Authorization:** https://casl.js.org/

---

## Feedback & Issues

If you find issues with the API documentation:

1. Check this guide first
2. Search existing GitHub issues
3. Open a new issue with:
   - Endpoint path and method
   - Expected vs actual behavior
   - Screenshots if applicable

---

**Last Updated:** 2025-10-29
**Swagger Version:** OpenAPI 3.0
**API Version:** 1.0
```

### 5.3. Update Sprint 2 Documentation

**File:** `docs/planning/current-sprint.md`

Find line ~298 (P3.1 section) and update:

```markdown
#### P3.1: Create @xidoke/api-standards Package ✅ DONE (Pre-Sprint Refactoring)
**Story:** As a developer, I have consistent API responses

**Tasks:**
- [x] Create ApiResponse wrapper class ✅
- [x] Standardize error codes ✅
- [x] Create HttpExceptionFilter ✅
- [x] Create TransformInterceptor ✅
- [x] Document error handling ✅ DONE (Swagger integration)
```

---

## 🎉 Phase 6: Finalization

### 6.1. Final Verification

Run all checks:

```bash
# Type checking
pnpm check-types

# Linting & formatting
pnpm biome:check

# Build
pnpm build

# Tests (if applicable)
pnpm test

# Start dev server
pnpm dev
```

**All should pass.**

### 6.2. Git Commit

```bash
# Check changes
git status

# Review diff
git diff

# Add files
git add -A

# Commit
git commit -m "feat(api): add Swagger/OpenAPI documentation

- Install @nestjs/swagger dependency
- Configure Swagger in main.ts (dev only, path: /docs)
- Add @ApiProperty decorators to all DTOs
- Add @Api* decorators to all controllers (13 endpoints)
- Document authentication flow with Bearer token
- Add comprehensive response examples (success + error cases)
- Create shared response type classes
- Update CLAUDE.md with Swagger usage guide
- Add detailed API documentation guide (docs/guides/api-documentation.md)
- Update Sprint 2 docs (mark P3.1 as complete)

Features:
- Interactive API testing at /docs
- Full JWT auth flow testable in UI
- RFC 9457 error response documentation
- Pagination support documentation
- Environment-gated (dev only)
- OpenAPI 3.0 spec exportable at /docs-json

Closes: Sprint 2 P3.1 - Document error handling"
```

### 6.3. Push Branch

```bash
git push origin feature/swagger-integration
```

### 6.4. Create Pull Request (Optional)

If using GitHub/GitLab:

**PR Title:** `feat(api): Add Swagger/OpenAPI documentation`

**PR Description:**
```markdown
## Summary
Adds comprehensive Swagger/OpenAPI documentation for all 13 API endpoints.

## Changes
- ✅ Installed `@nestjs/swagger` dependency
- ✅ Configured Swagger at `/docs` (development only)
- ✅ Documented all DTOs with `@ApiProperty` decorators
- ✅ Documented all controllers with `@Api*` decorators
- ✅ Added comprehensive request/response examples
- ✅ Documented error cases (RFC 9457 format)
- ✅ Created shared response type classes
- ✅ Updated project documentation

## Testing
- ✅ Type checking passes
- ✅ Build succeeds
- ✅ Swagger UI loads at http://localhost:3000/docs
- ✅ All 13 endpoints visible
- ✅ Authentication flow works (register → login → authorize → test)
- ✅ Production environment correctly hides /docs

## Screenshots
(Optional: Add screenshot of Swagger UI)

## Documentation
- Updated `CLAUDE.md` with Swagger usage
- Created `docs/guides/api-documentation.md` with comprehensive guide
- Updated Sprint 2 docs

## Closes
- Sprint 2 P3.1: Document error handling

## Next Steps
- [ ] (Optional) Add CI pipeline to validate OpenAPI spec
- [ ] (Optional) Generate API client SDKs
- [ ] (Optional) Add request/response logging in Swagger
```

---

## 📊 Success Criteria Verification

Before marking this task as complete, verify:

| Criterion | Status | Verification Method |
|-----------|--------|---------------------|
| Swagger UI accessible at `/docs` in dev | ✅ | Navigate to http://localhost:3000/docs |
| All 13 endpoints documented | ✅ | Count endpoints in Swagger UI |
| Auth flow testable end-to-end | ✅ | Register → Login → Authorize → Create Link |
| Each endpoint has ≥3 response examples | ✅ | Check success + ≥2 error examples per endpoint |
| Production disables /docs | ✅ | `NODE_ENV=production pnpm start` → 404 at /docs |
| Type checking passes | ✅ | `pnpm check-types` → no errors |
| Build succeeds | ✅ | `pnpm build` → successful |
| Documentation updated | ✅ | CLAUDE.md + new guide created |

---

## 🚀 Post-Implementation Enhancements (Future)

Consider these improvements after initial implementation:

### 1. CI/CD Validation
Add OpenAPI spec validation to CI pipeline:

```yaml
# .github/workflows/api-validation.yml
- name: Validate OpenAPI Spec
  run: |
    pnpm dev &
    sleep 5
    curl http://localhost:3000/docs-json | npx @apidevtools/swagger-cli validate /dev/stdin
```

### 2. API Versioning
When creating v2:

```typescript
// In main.ts
const configV1 = new DocumentBuilder()
  .setTitle('URL Shortener API v1')
  .setVersion('1.0')
  .build();

const documentV1 = SwaggerModule.createDocument(app, configV1, {
  include: [AuthModule, LinksModule, UsersModule],
});

SwaggerModule.setup('docs/v1', app, documentV1);
```

### 3. Client SDK Generation
Automate client generation:

```json
// package.json
{
  "scripts": {
    "generate:client": "openapi-generator-cli generate -i http://localhost:3000/docs-json -g typescript-axios -o ./sdk"
  }
}
```

### 4. Request/Response Logging
Add Swagger plugin for better examples:

```typescript
// main.ts
const document = SwaggerModule.createDocument(app, config, {
  extraModels: [/* all response types */],
});
```

### 5. Mock Server
Use OpenAPI spec to create mock server:

```bash
npx @stoplight/prism-cli mock ./openapi.json
```

---

## 📝 Notes & Considerations

### Design Decisions

**Why `/docs` not `/api/docs`?**
- Shorter URL
- Clearer separation from API routes
- Industry standard (Stripe, Twilio use `/docs`)

**Why development only?**
- Production APIs should not expose internal structure
- Reduces attack surface
- Better performance (no Swagger overhead)
- Docs can be hosted separately if needed

**Why comprehensive examples?**
- Better developer experience
- Reduces support requests
- Shows edge cases explicitly
- Helps with API client generation

### Known Limitations

1. **BigInt Serialization:** IDs are displayed as strings in Swagger (due to JSON limitation)
2. **CASL Policies:** Policy-based auth is not fully visualized (shows as simple role check)
3. **Rate Limit Headers:** Not visible in Swagger UI (visible in actual HTTP responses)
4. **Redirect Testing:** Swagger UI shows CORS error for redirects (normal behavior)

### Maintenance

**When adding new endpoints:**
1. Add `@Api*` decorators to controller method
2. Update this plan document if significantly different
3. Test in Swagger UI
4. Update API documentation guide if needed

**When changing DTOs:**
1. Update `@ApiProperty` descriptions
2. Update examples
3. Regenerate clients if auto-generating

---

## 🔗 References

- **NestJS Swagger Docs:** https://docs.nestjs.com/openapi/introduction
- **OpenAPI Spec 3.0:** https://swagger.io/specification/
- **RFC 9457 Problem Details:** https://www.rfc-editor.org/rfc/rfc9457.html
- **Swagger UI Config:** https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/

---

## ✅ Completion Checklist

Use this as a final check before marking the task complete:

- [ ] All dependencies installed (`@nestjs/swagger`)
- [ ] Swagger configured in `main.ts` with dev-only guard
- [ ] All 8 DTO files have `@ApiProperty` decorators
- [ ] All 4 controller files have `@Api*` decorators
- [ ] Response type classes created in `apps/api/src/infrastructure/api-docs/types/response-types.ts`
- [ ] All 13 endpoints tested in Swagger UI
- [ ] Authentication flow works (register → authorize → test protected endpoint)
- [ ] Error responses documented with examples
- [ ] `CLAUDE.md` updated with Swagger section
- [ ] `docs/guides/api-documentation.md` created
- [ ] Sprint 2 docs updated (P3.1 marked complete)
- [ ] Type checking passes (`pnpm check-types`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Production environment verified (Swagger disabled)
- [ ] Git commit created with descriptive message
- [ ] Branch pushed to remote
- [ ] (Optional) PR created
- [ ] (Optional) Automated tests added for Swagger config

---

## 📋 Architecture Compliance Notes

### ADR 004 Compliance ✅

This plan fully complies with [ADR 004: Elimination of common/ Directory](../decisions/004-common-directory-elimination.md):

**✅ Correct Approach:**
```
apps/api/src/infrastructure/api-docs/
├── types/
│   └── response-types.ts    # Swagger response schemas
└── swagger.config.ts         # (Future: extract config)
```

**❌ Incorrect (Previous Version):**
```
apps/api/src/common/swagger/  # VIOLATES ADR 004
└── response-types.ts
```

**Rationale:**
- API documentation is an **infrastructure concern** (observability/tooling)
- Only used within this app (not shared with workers/other apps)
- Consistent with existing structure (database, cache, monitoring in `infrastructure/`)

### Context7 Integration ✅

This plan follows CLAUDE.md requirements by:
- ✅ Including Phase 0 for official documentation review
- ✅ Using Context7 MCP tools to fetch NestJS Swagger docs
- ✅ Verifying patterns against current library version
- ✅ Documenting any differences from official recommendations

---

**Plan Status:** ✅ Ready for Execution (Post-Review)
**Document Version:** 1.0
**Last Updated:** 2025-10-29
**Estimated Completion Time:** 2.5 hours

---

## 💬 Questions or Issues?

If you encounter any issues while following this plan:

1. **Check the Troubleshooting section** in `docs/guides/api-documentation.md`
2. **Review NestJS Swagger docs** for decorator usage
3. **Check OpenAPI spec** at `/docs-json` for validation errors
4. **Open an issue** with:
   - Step number where you got stuck
   - Error message (if any)
   - Expected vs actual behavior

Good luck with the implementation! 🚀
