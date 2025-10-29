import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SnowflakeService } from '../../infrastructure/id-generator/snowflake.service';
import { PasswordService, TokenService } from '@xidoke/auth';
import { RefreshTokenService } from './services/refresh-token.service';
import { InsufficientPermissionsException } from '@xidoke/api-standards';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let snowflake: any;
  let password: any;
  let refreshTokens: any;
  let tokens: any;

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    snowflake = { generateId: jest.fn(() => 111n) };
    password = {
      validateStrength: jest.fn(() => ({ valid: true, errors: [] })),
      hash: jest.fn(async () => 'hashed'),
      compare: jest.fn(async () => true),
    };
    refreshTokens = {
      create: jest.fn(async () => 'refreshToken'),
      rotate: jest.fn(async () => 'newRefresh'),
      validate: jest.fn(async () => ({ userId: 111n, tier: 'FREE' })),
      revoke: jest.fn(async () => undefined),
      revokeAllUserTokens: jest.fn(async () => undefined),
    };
    tokens = {
      generateAccessToken: jest.fn(() => 'accessToken'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: SnowflakeService, useValue: snowflake },
        { provide: PasswordService, useValue: password },
        { provide: RefreshTokenService, useValue: refreshTokens },
        { provide: TokenService, useValue: tokens },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('register', () => {
    it('should create user, generate tokens and return payload', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 111n, email: 'u@example.com', name: 'User', tier: 'FREE',
      });

      const res = await service.register(
        { email: 'u@example.com', password: 'Passw0rd!', name: 'User' } as any,
        'UA', '1.2.3.4'
      );

      expect(password.validateStrength).toHaveBeenCalled();
      expect(snowflake.generateId).toHaveBeenCalled();
      expect(prisma.user.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({ id: 111n }),
      }));
      expect(tokens.generateAccessToken).toHaveBeenCalledWith(111n, 'u@example.com', 'FREE');
      expect(refreshTokens.create).toHaveBeenCalledWith(111n, 'FREE', 'UA', '1.2.3.4');
      expect(res).toEqual({
        accessToken: 'accessToken',
        refreshToken: 'refreshToken',
        user: { id: '111', email: 'u@example.com', name: 'User', tier: 'FREE' },
      });
    });

    it('should reject weak password', async () => {
      password.validateStrength.mockReturnValue({ valid: false, errors: ['too short'] });
      await expect(service.register({ email: 'e', password: 'x', name: 'n' } as any))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });

    it('should reject duplicate email', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1n });
      await expect(service.register({ email: 'e', password: 'Passw0rd!', name: 'n' } as any))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });
  });

  describe('login', () => {
    it('should reject when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'e', password: 'p' } as any, 'UA', 'ip'))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });

    it('should reject when password mismatch', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1n, email: 'e', passwordHash: 'h', tier: 'FREE' });
      password.compare.mockResolvedValue(false);
      await expect(service.login({ email: 'e', password: 'p' } as any, 'UA', 'ip'))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });

    it('should return tokens on success', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 7n, email: 'e', passwordHash: 'h', tier: 'FREE' });
      password.compare.mockResolvedValue(true);
      prisma.user.update.mockResolvedValue({});
      const res = await service.login({ email: 'e', password: 'p' } as any, 'UA', 'ip');
      expect(tokens.generateAccessToken).toHaveBeenCalledWith(7n, 'e', 'FREE');
      expect(refreshTokens.create).toHaveBeenCalledWith(7n, 'FREE', 'UA', 'ip');
      expect(res.accessToken).toBe('accessToken');
      expect(res.refreshToken).toBe('refreshToken');
    });
  });

  describe('refresh', () => {
    it('should rotate token, validate and issue new access token', async () => {
      refreshTokens.rotate.mockResolvedValue('newRT');
      refreshTokens.validate.mockResolvedValue({ userId: 9n, tier: 'FREE' });
      prisma.user.findUnique.mockResolvedValue({ id: 9n, email: 'e', tier: 'FREE' });

      const res = await service.refresh('oldRT', 'UA', 'ip');
      expect(refreshTokens.rotate).toHaveBeenCalledWith('oldRT', 'UA', 'ip');
      expect(refreshTokens.validate).toHaveBeenCalledWith('newRT');
      expect(tokens.generateAccessToken).toHaveBeenCalledWith(9n, 'e', 'FREE');
      expect(res).toEqual({ accessToken: 'accessToken', refreshToken: 'newRT' });
    });

    it('should reject when validation fails', async () => {
      refreshTokens.rotate.mockResolvedValue('newRT');
      refreshTokens.validate.mockResolvedValue(null);
      await expect(service.refresh('old', 'UA', 'ip'))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });

    it('should reject when user not found', async () => {
      refreshTokens.rotate.mockResolvedValue('newRT');
      refreshTokens.validate.mockResolvedValue({ userId: 99n, tier: 'FREE' });
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.refresh('old', 'UA', 'ip'))
        .rejects.toBeInstanceOf(InsufficientPermissionsException);
    });
  });

  describe('logout', () => {
    it('should delegate to RefreshTokenService.revoke', async () => {
      await service.logout('rt');
      expect(refreshTokens.revoke).toHaveBeenCalledWith('rt');
    });
  });

  describe('logoutAll', () => {
    it('should delegate to RefreshTokenService.revokeAllUserTokens', async () => {
      await service.logoutAll(42n);
      expect(refreshTokens.revokeAllUserTokens).toHaveBeenCalledWith(42n);
    });
  });
});