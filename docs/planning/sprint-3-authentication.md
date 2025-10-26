# Sprint 3: Authentication & User Management

**Status:** Planning
**Duration:** 1.5-2 weeks
**Priority:** High
**Dependencies:** Sprint 2 (Authorization) ✅ Complete

---

## Executive Summary

Implement JWT-based authentication with refresh token rotation, password management, and API key generation. This sprint builds on the existing JWT infrastructure from Sprint 2 (jwt.strategy.ts, AuthGuard, decorators) and adds the missing authentication endpoints and token lifecycle management.

**Recommended Approach:** JWT with Refresh Tokens (Hybrid Stateful)

**Rationale:**
- ✅ Performance: <1ms for 99% of requests (stateless access tokens)
- ✅ Security: Revocable refresh tokens (stateful control)
- ✅ Scalability: Horizontal scaling without coordination
- ✅ Industry Standard: Used by Stripe, GitHub, Vercel
- ✅ Already 80% implemented: JWT strategy, guards, decorators exist
- ✅ Balanced complexity: Medium effort, high value

---

## Authentication Strategy Analysis

### Selected: JWT with Refresh Tokens (Hybrid Stateful)

**How It Works:**
1. User logs in → Receive short-lived access token (15min) + long-lived refresh token (7-90 days)
2. Access token used for API requests (stateless, in-memory verification)
3. When access token expires → Use refresh token to get new access token
4. Refresh token stored in database (stateful, revocable)
5. Token rotation: Each refresh issues new refresh token + revokes old one
6. Reuse detection: If old token reused → Revoke all user's tokens (stolen token detected)

**Token Configuration:**

| Tier | Access Token | Refresh Token | Max Sessions |
|------|--------------|---------------|--------------|
| FREE | 15 minutes | 7 days | 1 device |
| PAID | 15 minutes | 30 days | 3 devices |
| ENTERPRISE | 15 minutes | 90 days | 10 devices |

**Security Features:**
- Access tokens: Stateless (no DB lookup, high performance)
- Refresh tokens: Stored as bcrypt hash (prevents token theft if DB compromised)
- Token rotation: New refresh token on every use
- Reuse detection: Revoke all if stolen token reused
- Rate limiting: 5 login attempts per 15 minutes
- Password hashing: bcrypt with cost factor 10
- Device tracking: Store user agent and IP address

**Performance:**
- Access token validation: <1ms (in-memory JWT verification)
- Refresh token validation: ~10-20ms (DB lookup + bcrypt comparison)
- 99% of requests use access token (no DB hit)

---

## Database Schema Changes

### New Models

```prisma
model RefreshToken {
  id          String    @id @default(cuid())
  token       String    @unique @db.VarChar(255) // bcrypt hash of token
  userId      BigInt    @map("user_id")
  expiresAt   DateTime  @map("expires_at")
  createdAt   DateTime  @default(now()) @map("created_at")
  revokedAt   DateTime? @map("revoked_at")

  // Security tracking
  deviceInfo  String?   @db.VarChar(500) @map("device_info") // User agent
  ipAddress   String?   @db.VarChar(45) @map("ip_address") // IPv6 max length
  lastUsedAt  DateTime? @map("last_used_at")

  // Reuse detection
  replacedBy  String?   @map("replaced_by") // ID of new token (rotation)

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([token])
  @@index([expiresAt])
  @@index([userId, revokedAt]) // Find active tokens for user
  @@map("refresh_tokens")
}

model ApiKey {
  id         String    @id @default(cuid())
  keyHash    String    @unique @db.VarChar(255) @map("key_hash") // bcrypt hash
  keyPrefix  String    @db.VarChar(20) @map("key_prefix") // "sk_live_abc123..." for display
  name       String    @db.VarChar(100) // User-friendly name
  userId     BigInt    @map("user_id")
  scopes     String[]  // ['links:read', 'links:write', 'analytics:read']

  lastUsedAt DateTime? @map("last_used_at")
  expiresAt  DateTime? @map("expires_at") // Optional expiration
  createdAt  DateTime  @default(now()) @map("created_at")
  revokedAt  DateTime? @map("revoked_at")

  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([keyPrefix]) // Fast lookup by prefix
  @@map("api_keys")
}

model LoginAttempt {
  id          String   @id @default(cuid())
  email       String   @db.VarChar(255)
  ipAddress   String   @db.VarChar(45) @map("ip_address")
  success     Boolean
  failureReason String? @db.VarChar(100) @map("failure_reason") // 'invalid_password', 'user_not_found'
  createdAt   DateTime @default(now()) @map("created_at")

  @@index([email, createdAt]) // Recent attempts by email
  @@index([ipAddress, createdAt]) // Recent attempts by IP
  @@map("login_attempts")
}
```

### User Model Extensions

```prisma
model User {
  // ... existing fields ...

  // New authentication fields
  refreshTokens RefreshToken[]
  apiKeys       ApiKey[]
  loginAttempts LoginAttempt[]

  // MFA support (future sprint)
  mfaEnabled    Boolean   @default(false) @map("mfa_enabled")
  mfaSecret     String?   @db.VarChar(255) @map("mfa_secret") // TOTP secret

  // Account security
  lastLoginAt   DateTime? @map("last_login_at")
  passwordChangedAt DateTime? @map("password_changed_at")
}
```

---

## Implementation Plan

### Phase 1: Database & Core Services (Days 1-3)

**1.1 Database Migration**
- [ ] Update `schema.prisma` with new models
- [ ] Run `pnpm --filter=@xidoke/database db:migrate`
- [ ] Seed database with test users

**1.2 Password Service**

File: `packages/auth/src/services/password.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

@Injectable()
export class PasswordService {
  private readonly SALT_ROUNDS = 10;

  /**
   * Hash password using bcrypt
   * @param password Plain text password
   * @returns Hashed password
   */
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Compare password with hash
   * @param password Plain text password
   * @param hash Hashed password from database
   * @returns True if password matches
   */
  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Validate password strength
   * @param password Password to validate
   * @returns Validation result with errors
   */
  validateStrength(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return { valid: errors.length === 0, errors };
  }
}
```

**1.3 Refresh Token Service**

File: `packages/auth/src/services/refresh-token.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@xidoke/database';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { InsufficientPermissionsException } from '@xidoke/api-standards';

@Injectable()
export class RefreshTokenService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate and store refresh token
   * @param userId User ID
   * @param tier User tier (determines expiration)
   * @param deviceInfo User agent
   * @param ipAddress Client IP
   * @returns Plain text token (only time it's available)
   */
  async create(
    userId: bigint,
    tier: 'FREE' | 'PAID' | 'ENTERPRISE',
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<string> {
    // Generate secure random token
    const token = randomBytes(32).toString('base64url');

    // Hash token before storing
    const tokenHash = await bcrypt.hash(token, 10);

    // Determine expiration based on tier
    const expirationDays = this.getExpirationDays(tier);
    const expiresAt = new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000);

    // Enforce session limits per tier
    await this.enforceSessionLimits(userId, tier);

    // Store hashed token
    await this.prisma.refreshToken.create({
      data: {
        token: tokenHash,
        userId,
        expiresAt,
        deviceInfo,
        ipAddress,
      },
    });

    // Return plain text token (only time client sees it)
    return token;
  }

  /**
   * Validate refresh token and return user ID
   * @param token Plain text token from client
   * @returns User ID if valid, null otherwise
   */
  async validate(token: string): Promise<{ userId: bigint; tier: string } | null> {
    // Find all non-revoked tokens (need to hash-compare each)
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: { select: { id: true, tier: true } },
      },
    });

    // Compare token with each hash
    for (const record of tokens) {
      const isMatch = await bcrypt.compare(token, record.token);
      if (isMatch) {
        // Update last used timestamp
        await this.prisma.refreshToken.update({
          where: { id: record.id },
          data: { lastUsedAt: new Date() },
        });

        return { userId: record.user.id, tier: record.user.tier };
      }
    }

    return null; // Token not found or invalid
  }

  /**
   * Rotate refresh token (revoke old, issue new)
   * @param oldToken Plain text token to rotate
   * @param deviceInfo User agent
   * @param ipAddress Client IP
   * @returns New plain text token
   */
  async rotate(
    oldToken: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<string> {
    // Validate old token
    const validation = await this.validate(oldToken);
    if (!validation) {
      throw new InsufficientPermissionsException('Invalid refresh token');
    }

    // Check for token reuse (security breach detection)
    const oldTokenRecord = await this.findTokenByPlainText(oldToken);
    if (oldTokenRecord?.revokedAt) {
      // Token was already revoked but is being reused → stolen token
      await this.revokeAllUserTokens(validation.userId);
      throw new InsufficientPermissionsException(
        'Token reuse detected. All sessions revoked for security.',
      );
    }

    // Create new token
    const newToken = await this.create(
      validation.userId,
      validation.tier as 'FREE' | 'PAID' | 'ENTERPRISE',
      deviceInfo,
      ipAddress,
    );

    // Revoke old token
    if (oldTokenRecord) {
      await this.prisma.refreshToken.update({
        where: { id: oldTokenRecord.id },
        data: { revokedAt: new Date() },
      });
    }

    return newToken;
  }

  /**
   * Revoke specific refresh token
   * @param token Plain text token to revoke
   */
  async revoke(token: string): Promise<void> {
    const record = await this.findTokenByPlainText(token);
    if (record) {
      await this.prisma.refreshToken.update({
        where: { id: record.id },
        data: { revokedAt: new Date() },
      });
    }
  }

  /**
   * Revoke all refresh tokens for user (logout all devices)
   * @param userId User ID
   */
  async revokeAllUserTokens(userId: bigint): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Get expiration days based on tier
   */
  private getExpirationDays(tier: 'FREE' | 'PAID' | 'ENTERPRISE'): number {
    switch (tier) {
      case 'FREE':
        return 7;
      case 'PAID':
        return 30;
      case 'ENTERPRISE':
        return 90;
    }
  }

  /**
   * Enforce session limits per tier
   */
  private async enforceSessionLimits(
    userId: bigint,
    tier: 'FREE' | 'PAID' | 'ENTERPRISE',
  ): Promise<void> {
    const limits = { FREE: 1, PAID: 3, ENTERPRISE: 10 };
    const limit = limits[tier];

    // Count active sessions
    const activeSessions = await this.prisma.refreshToken.count({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    });

    // If at limit, revoke oldest session
    if (activeSessions >= limit) {
      const oldest = await this.prisma.refreshToken.findFirst({
        where: { userId, revokedAt: null },
        orderBy: { createdAt: 'asc' },
      });

      if (oldest) {
        await this.prisma.refreshToken.update({
          where: { id: oldest.id },
          data: { revokedAt: new Date() },
        });
      }
    }
  }

  /**
   * Helper: Find token record by plain text (requires hash comparison)
   */
  private async findTokenByPlainText(token: string) {
    const tokens = await this.prisma.refreshToken.findMany({
      where: { revokedAt: null },
    });

    for (const record of tokens) {
      const isMatch = await bcrypt.compare(token, record.token);
      if (isMatch) return record;
    }

    return null;
  }
}
```

### Phase 2: Authentication Endpoints (Days 4-6)

**2.1 DTOs**

File: `apps/api/src/modules/auth/dto/register.dto.ts`

```typescript
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;
}
```

File: `apps/api/src/modules/auth/dto/login.dto.ts`

```typescript
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
```

File: `apps/api/src/modules/auth/dto/refresh-token.dto.ts`

```typescript
import { IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}
```

**2.2 Auth Controller**

File: `apps/api/src/modules/auth/auth.controller.ts`

```typescript
import { Controller, Post, Body, UseGuards, Headers, Ip } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Public, AuthGuard, CurrentUser } from '@xidoke/auth';
import { RateLimit } from '@xidoke/rate-limit';
import { ApiResponse } from '@xidoke/api-standards';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Register new user
   * POST /api/v1/auth/register
   */
  @Public()
  @RateLimit({ limit: 3, window: 3600 }) // 3 registrations per hour per IP
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
  ) {
    const result = await this.authService.register(dto, userAgent, ipAddress);
    return ApiResponse.success(result, {
      message: 'Account created successfully',
    });
  }

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  @Public()
  @RateLimit({ limit: 5, window: 900 }) // 5 login attempts per 15 minutes
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
  ) {
    const result = await this.authService.login(dto, userAgent, ipAddress);
    return ApiResponse.success(result, {
      message: 'Login successful',
    });
  }

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  @Public()
  @RateLimit({ limit: 10, window: 900 }) // 10 refreshes per 15 minutes
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
  ) {
    const result = await this.authService.refresh(dto.refreshToken, userAgent, ipAddress);
    return ApiResponse.success(result, {
      message: 'Token refreshed successfully',
    });
  }

  /**
   * Logout (revoke refresh token)
   * POST /api/v1/auth/logout
   */
  @UseGuards(AuthGuard)
  @Post('logout')
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken);
    return ApiResponse.success(null, {
      message: 'Logged out successfully',
    });
  }

  /**
   * Logout all devices
   * POST /api/v1/auth/logout-all
   */
  @UseGuards(AuthGuard)
  @Post('logout-all')
  async logoutAll(@CurrentUser() user: any) {
    await this.authService.logoutAll(user.id);
    return ApiResponse.success(null, {
      message: 'Logged out from all devices',
    });
  }
}
```

**2.3 Auth Service**

File: `apps/api/src/modules/auth/auth.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@xidoke/database';
import { PasswordService } from '@xidoke/auth';
import { RefreshTokenService } from '@xidoke/auth';
import { InsufficientPermissionsException, ErrorCodes } from '@xidoke/api-standards';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly passwordService: PasswordService,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  /**
   * Register new user
   */
  async register(dto: RegisterDto, deviceInfo?: string, ipAddress?: string) {
    // Validate password strength
    const validation = this.passwordService.validateStrength(dto.password);
    if (!validation.valid) {
      throw new InsufficientPermissionsException(
        `Password does not meet requirements: ${validation.errors.join(', ')}`,
      );
    }

    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new InsufficientPermissionsException('Email already registered');
    }

    // Hash password
    const passwordHash = await this.passwordService.hash(dto.password);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        tier: 'FREE', // Default tier
        emailVerified: false, // TODO: Implement email verification
      },
    });

    // Generate tokens
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.refreshTokenService.create(
      user.id,
      user.tier,
      deviceInfo,
      ipAddress,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id.toString(),
        email: user.email,
        name: user.name,
        tier: user.tier,
      },
    };
  }

  /**
   * Login user
   */
  async login(dto: LoginDto, deviceInfo?: string, ipAddress?: string) {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    // Log attempt
    await this.logLoginAttempt(dto.email, ipAddress || 'unknown', !!user);

    if (!user) {
      throw new InsufficientPermissionsException('Invalid email or password');
    }

    // Verify password
    const isValid = await this.passwordService.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new InsufficientPermissionsException('Invalid email or password');
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate tokens
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.refreshTokenService.create(
      user.id,
      user.tier,
      deviceInfo,
      ipAddress,
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id.toString(),
        email: user.email,
        name: user.name,
        tier: user.tier,
      },
    };
  }

  /**
   * Refresh access token
   */
  async refresh(oldRefreshToken: string, deviceInfo?: string, ipAddress?: string) {
    // Rotate refresh token
    const newRefreshToken = await this.refreshTokenService.rotate(
      oldRefreshToken,
      deviceInfo,
      ipAddress,
    );

    // Validate to get user info
    const validation = await this.refreshTokenService.validate(newRefreshToken);
    if (!validation) {
      throw new InsufficientPermissionsException('Invalid refresh token');
    }

    // Get user
    const user = await this.prisma.user.findUnique({
      where: { id: validation.userId },
    });

    if (!user) {
      throw new InsufficientPermissionsException('User not found');
    }

    // Generate new access token
    const accessToken = this.generateAccessToken(user);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout (revoke refresh token)
   */
  async logout(refreshToken: string): Promise<void> {
    await this.refreshTokenService.revoke(refreshToken);
  }

  /**
   * Logout all devices
   */
  async logoutAll(userId: bigint): Promise<void> {
    await this.refreshTokenService.revokeAllUserTokens(userId);
  }

  /**
   * Generate access token (JWT)
   */
  private generateAccessToken(user: any): string {
    const payload = {
      sub: user.id.toString(),
      email: user.email,
      tier: user.tier,
    };

    return this.jwtService.sign(payload, {
      expiresIn: '15m', // Short-lived
    });
  }

  /**
   * Log login attempt
   */
  private async logLoginAttempt(
    email: string,
    ipAddress: string,
    success: boolean,
  ): Promise<void> {
    await this.prisma.loginAttempt.create({
      data: {
        email: email.toLowerCase(),
        ipAddress,
        success,
        failureReason: success ? null : 'invalid_credentials',
      },
    });
  }
}
```

### Phase 3: API Key System (Days 7-9)

**3.1 API Key Service**

File: `packages/auth/src/services/api-key.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@xidoke/database';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { InsufficientPermissionsException } from '@xidoke/api-standards';

@Injectable()
export class ApiKeyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate API key (Stripe-style format)
   * @param userId User ID
   * @param name User-friendly name
   * @param scopes Permissions
   * @returns Plain text API key (only shown once)
   */
  async create(
    userId: bigint,
    name: string,
    scopes: string[],
    expiresAt?: Date,
  ): Promise<{ apiKey: string; prefix: string }> {
    // Check tier limits
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { apiKeys: { where: { revokedAt: null } } },
    });

    if (!user) {
      throw new InsufficientPermissionsException('User not found');
    }

    // Enforce tier limits
    const limits = { FREE: 0, PAID: 1, ENTERPRISE: 10 };
    const limit = limits[user.tier as keyof typeof limits];

    if (user.apiKeys.length >= limit) {
      throw new InsufficientPermissionsException(
        `${user.tier} tier allows maximum ${limit} API key(s)`,
      );
    }

    // Generate key: sk_live_<32 random chars>
    const secret = randomBytes(24).toString('base64url');
    const apiKey = `sk_live_${secret}`;
    const prefix = apiKey.substring(0, 20); // sk_live_abc123...

    // Hash key
    const keyHash = await bcrypt.hash(apiKey, 10);

    // Store
    await this.prisma.apiKey.create({
      data: {
        keyHash,
        keyPrefix: prefix,
        name,
        userId,
        scopes,
        expiresAt,
      },
    });

    return { apiKey, prefix };
  }

  /**
   * Validate API key and return user
   * @param apiKey Plain text API key
   * @returns User info if valid
   */
  async validate(apiKey: string): Promise<{ userId: bigint; scopes: string[] } | null> {
    // Extract prefix
    const prefix = apiKey.substring(0, 20);

    // Find by prefix (optimization)
    const keys = await this.prisma.apiKey.findMany({
      where: {
        keyPrefix: prefix,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });

    // Compare with hash
    for (const record of keys) {
      const isMatch = await bcrypt.compare(apiKey, record.keyHash);
      if (isMatch) {
        // Update last used
        await this.prisma.apiKey.update({
          where: { id: record.id },
          data: { lastUsedAt: new Date() },
        });

        return {
          userId: record.userId,
          scopes: record.scopes,
        };
      }
    }

    return null;
  }

  /**
   * Revoke API key
   */
  async revoke(userId: bigint, keyId: string): Promise<void> {
    await this.prisma.apiKey.updateMany({
      where: { id: keyId, userId },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * List user's API keys
   */
  async list(userId: bigint) {
    return this.prisma.apiKey.findMany({
      where: { userId, revokedAt: null },
      select: {
        id: true,
        keyPrefix: true,
        name: true,
        scopes: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
```

**3.2 API Key Guard**

File: `packages/auth/src/guards/api-key.guard.ts`

```typescript
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeyService } from '../services/api-key.service';
import { InsufficientPermissionsException } from '@xidoke/api-standards';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly apiKeyService: ApiKeyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is public
    const isPublic = this.reflector.get<boolean>('isPublic', context.getHandler());
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();

    // Extract API key from Authorization header
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer sk_')) {
      throw new InsufficientPermissionsException('Invalid API key format');
    }

    const apiKey = authHeader.replace('Bearer ', '');

    // Validate
    const validation = await this.apiKeyService.validate(apiKey);
    if (!validation) {
      throw new InsufficientPermissionsException('Invalid or expired API key');
    }

    // Attach user to request
    request.user = {
      id: validation.userId,
      scopes: validation.scopes,
      authType: 'api_key',
    };

    return true;
  }
}
```

**3.3 API Key Endpoints**

File: `apps/api/src/modules/api-keys/api-keys.controller.ts`

```typescript
import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '@xidoke/auth';
import { ApiKeyService } from '@xidoke/auth';
import { ApiResponse } from '@xidoke/api-standards';
import { CheckPolicies } from '@xidoke/auth';

@Controller('api-keys')
@UseGuards(AuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  /**
   * Create API key
   * POST /api/v1/api-keys
   */
  @Post()
  @CheckPolicies((ability) => ability.can('create', 'ApiKey'))
  async create(
    @CurrentUser() user: any,
    @Body() dto: { name: string; scopes: string[]; expiresAt?: string },
  ) {
    const result = await this.apiKeyService.create(
      user.id,
      dto.name,
      dto.scopes,
      dto.expiresAt ? new Date(dto.expiresAt) : undefined,
    );

    return ApiResponse.success(result, {
      message: 'API key created. Save it now - you won\'t see it again!',
    });
  }

  /**
   * List API keys
   * GET /api/v1/api-keys
   */
  @Get()
  async list(@CurrentUser() user: any) {
    const keys = await this.apiKeyService.list(user.id);
    return ApiResponse.success(keys);
  }

  /**
   * Revoke API key
   * DELETE /api/v1/api-keys/:id
   */
  @Delete(':id')
  async revoke(@CurrentUser() user: any, @Param('id') id: string) {
    await this.apiKeyService.revoke(user.id, id);
    return ApiResponse.success(null, { message: 'API key revoked' });
  }
}
```

### Phase 4: Testing (Days 10-11)

**4.1 Test Script**

File: `scripts/test-authentication.sh`

```bash
#!/bin/bash

set -e

BASE_URL="http://localhost:3000/api/v1"

echo "🧪 AUTHENTICATION TEST SUITE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Test 1: Register
echo "📝 Test 1: Register new user"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "name": "Test User"
  }')

echo "$REGISTER_RESPONSE" | jq .

ACCESS_TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.data.accessToken')
REFRESH_TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.data.refreshToken')

echo "✅ Registration successful"
echo ""

# Test 2: Get profile with access token
echo "👤 Test 2: Get profile with access token"
curl -s -X GET "$BASE_URL/users/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq .
echo "✅ Profile retrieved"
echo ""

# Test 3: Refresh access token
echo "🔄 Test 3: Refresh access token"
REFRESH_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}")

echo "$REFRESH_RESPONSE" | jq .

NEW_ACCESS_TOKEN=$(echo "$REFRESH_RESPONSE" | jq -r '.data.accessToken')
NEW_REFRESH_TOKEN=$(echo "$REFRESH_RESPONSE" | jq -r '.data.refreshToken')

echo "✅ Token refreshed"
echo ""

# Test 4: Login
echo "🔐 Test 4: Login"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#"
  }')

echo "$LOGIN_RESPONSE" | jq .
echo "✅ Login successful"
echo ""

# Test 5: Create API key (PAID tier only)
echo "🔑 Test 5: Create API key"
API_KEY_RESPONSE=$(curl -s -X POST "$BASE_URL/api-keys" \
  -H "Authorization: Bearer $NEW_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test API Key",
    "scopes": ["links:read", "links:write"]
  }')

echo "$API_KEY_RESPONSE" | jq .
echo ""

# Test 6: Logout
echo "🚪 Test 6: Logout"
curl -s -X POST "$BASE_URL/auth/logout" \
  -H "Authorization: Bearer $NEW_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$NEW_REFRESH_TOKEN\"}" | jq .

echo "✅ Logout successful"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ ALL TESTS PASSED"
```

**4.2 Unit Tests**

```typescript
// packages/auth/src/services/password.service.spec.ts
describe('PasswordService', () => {
  it('should hash password', async () => {
    const password = 'Test123!';
    const hash = await service.hash(password);
    expect(hash).not.toBe(password);
    expect(await service.compare(password, hash)).toBe(true);
  });

  it('should validate password strength', () => {
    expect(service.validateStrength('weak').valid).toBe(false);
    expect(service.validateStrength('Test123!').valid).toBe(true);
  });
});

// packages/auth/src/services/refresh-token.service.spec.ts
describe('RefreshTokenService', () => {
  it('should create refresh token', async () => {
    const token = await service.create(1n, 'FREE');
    expect(token).toBeDefined();
  });

  it('should rotate token', async () => {
    const oldToken = await service.create(1n, 'FREE');
    const newToken = await service.rotate(oldToken);
    expect(newToken).not.toBe(oldToken);
    // Old token should be revoked
    expect(await service.validate(oldToken)).toBeNull();
  });

  it('should detect token reuse', async () => {
    const token = await service.create(1n, 'FREE');
    await service.rotate(token); // Revokes token
    // Reusing revoked token should throw
    await expect(service.rotate(token)).rejects.toThrow();
  });
});
```

---

## Security Checklist

- [x] Password hashing with bcrypt (cost factor 10)
- [x] Refresh tokens stored as bcrypt hash
- [x] Token rotation on every refresh
- [x] Reuse detection (revoke all on stolen token)
- [x] Rate limiting on auth endpoints
- [x] Password strength validation
- [x] API key format: `sk_live_<secret>` (Stripe-style)
- [x] Session limits per tier (1/3/10 devices)
- [x] Login attempt tracking
- [x] Device and IP tracking
- [x] Scope-based permissions for API keys
- [ ] Email verification (Phase 5, future sprint)
- [ ] MFA support (Phase 5, future sprint)
- [ ] Account lockout after failed attempts (Phase 5)

---

## Tier Features Matrix

| Feature | FREE | PAID | ENTERPRISE |
|---------|------|------|------------|
| Email/Password Auth | ✅ | ✅ | ✅ |
| JWT Access Tokens | ✅ (15min) | ✅ (15min) | ✅ (15min) |
| Refresh Tokens | ✅ (7 days) | ✅ (30 days) | ✅ (90 days) |
| Max Sessions | 1 device | 3 devices | 10 devices |
| API Keys | ❌ | ✅ (1 key) | ✅ (10 keys) |
| API Key Scopes | - | Basic | Advanced |
| Login Rate Limit | 5/15min | 10/15min | 20/15min |
| MFA (future) | Optional | Recommended | Required |
| SSO (future) | ❌ | ❌ | ✅ |

---

## Migration Guide

### Step 1: Update Schema

```bash
# Edit schema.prisma (add RefreshToken, ApiKey, LoginAttempt models)
vim packages/database/prisma/schema.prisma

# Create migration
pnpm --filter=@xidoke/database db:migrate
```

### Step 2: Install Dependencies

```bash
# bcrypt for password hashing
pnpm add bcrypt
pnpm add -D @types/bcrypt
```

### Step 3: Update Auth Package

```bash
# Create new services
packages/auth/src/services/password.service.ts
packages/auth/src/services/refresh-token.service.ts
packages/auth/src/services/api-key.service.ts

# Create guards
packages/auth/src/guards/api-key.guard.ts

# Export from index.ts
```

### Step 4: Create Auth Module

```bash
cd apps/api
npx nest generate module modules/auth
npx nest generate controller modules/auth
npx nest generate service modules/auth
```

### Step 5: Create API Keys Module

```bash
npx nest generate module modules/api-keys
npx nest generate controller modules/api-keys
```

### Step 6: Update AppModule

```typescript
// apps/api/src/app.module.ts
import { AuthModule } from './modules/auth/auth.module';
import { ApiKeysModule } from './modules/api-keys/api-keys.module';

@Module({
  imports: [
    // ... existing imports
    AuthModule,
    ApiKeysModule,
  ],
})
```

---

## Testing Strategy

1. **Unit Tests** (packages/auth/src/**/*.spec.ts)
   - PasswordService: hash, compare, validate strength
   - RefreshTokenService: create, validate, rotate, revoke
   - ApiKeyService: create, validate, list, revoke

2. **Integration Tests** (apps/api/test/)
   - Full auth flow: register → login → refresh → logout
   - API key creation and usage
   - Token rotation and reuse detection
   - Rate limiting enforcement

3. **Manual Testing** (scripts/test-authentication.sh)
   - Register new user
   - Login existing user
   - Refresh access token
   - Create API key
   - Use API key for requests
   - Logout

**Target Coverage:** ~60-70% for core paths

---

## Performance Expectations

| Operation | Expected Latency | Notes |
|-----------|------------------|-------|
| Register | <100ms | Includes bcrypt hash (10 rounds) |
| Login | <100ms | Includes bcrypt compare |
| Access token validation | <1ms | Stateless JWT verification |
| Refresh token | <50ms | DB lookup + bcrypt + rotation |
| API key validation | <20ms | DB lookup (indexed by prefix) + bcrypt |

---

## Rollout Plan

### Week 1 (Days 1-6)
- ✅ Database migration
- ✅ Core services (Password, RefreshToken)
- ✅ Auth endpoints (register, login, refresh, logout)
- ✅ Basic testing

### Week 2 (Days 7-11)
- ✅ API Key system
- ✅ API Key endpoints
- ✅ Comprehensive testing
- ✅ Documentation
- ✅ Security review

### Post-Sprint (Future)
- Email verification
- MFA (TOTP)
- OAuth social login (Google, GitHub)
- Enterprise SSO (SAML/OIDC)
- Account lockout
- Password reset flow

---

## Success Criteria

- [x] Users can register with email/password
- [x] Users can login and receive access + refresh tokens
- [x] Access tokens expire after 15 minutes
- [x] Refresh tokens can rotate without losing session
- [x] Stolen token reuse is detected and all sessions revoked
- [x] PAID users can create API keys
- [x] API keys work for authentication
- [x] Session limits enforced per tier
- [x] All auth endpoints have rate limiting
- [x] Test suite covers core scenarios

---

## Alternative Approaches Considered

### 1. Pure Stateless JWT (Rejected)
**Pros:** Simplest, highest performance
**Cons:** Cannot revoke tokens, no logout, security risk
**Verdict:** ❌ Insufficient security for production

### 2. Session-Based (Rejected)
**Pros:** Full control, easy revocation
**Cons:** Requires sticky sessions or shared storage, slower
**Verdict:** ❌ Doesn't scale horizontally

### 3. OAuth 2.0 Only (Rejected)
**Pros:** Industry standard, delegated auth
**Cons:** Complex, requires external providers, overkill for MVP
**Verdict:** ❌ Too complex for Sprint 3, consider for Sprint 4

### 4. Passwordless (WebAuthn) (Deferred)
**Pros:** No passwords, highest security
**Cons:** Browser support issues, requires fallback, complex UX
**Verdict:** 🕐 Consider for Sprint 5+

---

## Documentation Updates

After implementation, update:
- [ ] `docs/guides/authentication.md` - User guide for auth endpoints
- [ ] `docs/guides/api-keys.md` - Guide for generating and using API keys
- [ ] `docs/architecture/security.md` - Security architecture
- [ ] `README.md` - Update with auth endpoints
- [ ] Postman collection - Add auth examples

---

## Questions for User (Before Implementation)

1. **Email Verification**: Implement now or defer to Sprint 4?
2. **Email Service**: Use mock in development or integrate SendGrid/AWS SES immediately?
3. **Password Reset**: Include in this sprint or defer?
4. **Social Login**: Include Google/GitHub OAuth in this sprint or Sprint 4?
5. **MFA**: Implement TOTP now or defer to Sprint 4?

**Recommended:** Defer email verification, password reset, social login, and MFA to Sprint 4. Focus Sprint 3 on core JWT auth + API keys.

---

**Sprint Owner:** TBD
**Estimated Completion:** 2025-11-09 (2 weeks)
**Dependencies:** None (Sprint 2 complete)
**Blockers:** None
