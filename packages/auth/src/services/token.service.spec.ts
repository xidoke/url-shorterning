/**
 * Unit tests for TokenService
 * Tests JWT token generation, verification, and expiration handling
 */

import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import type { UserTier } from '@xidoke/types';
import { TokenService } from './token.service';

describe('TokenService', () => {
  let service: TokenService;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            verify: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TokenService>(TokenService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('generateAccessToken', () => {
    it('should generate access token with correct payload', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tier: UserTier = 'FREE';
      const mockToken = 'mock.access.token';

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const token = service.generateAccessToken(userId, email, tier);

      expect(token).toBe(mockToken);
      expect(jwtService.sign).toHaveBeenCalledWith(
        {
          sub: userId.toString(),
          email,
          tier,
        },
        {
          expiresIn: '15m',
        }
      );
    });

    it('should set expiration to 15 minutes', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tier: UserTier = 'PAID';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({ expiresIn: '15m' })
      );
    });

    it('should convert bigint userId to string in payload', () => {
      const userId = BigInt('999999999999');
      const email = 'test@example.com';
      const tier: UserTier = 'ENTERPRISE';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: '999999999999' }),
        expect.any(Object)
      );
    });

    it('should include email in payload', () => {
      const userId = BigInt('12345');
      const email = 'user@example.com';
      const tier: UserTier = 'FREE';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@example.com' }),
        expect.any(Object)
      );
    });

    it('should include tier in payload', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tier: UserTier = 'PAID';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ tier: 'PAID' }),
        expect.any(Object)
      );
    });

    it('should work with all tier types', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tiers: UserTier[] = ['FREE', 'PAID', 'ENTERPRISE'];

      for (const tier of tiers) {
        jest.clearAllMocks();
        service.generateAccessToken(userId, email, tier);

        expect(jwtService.sign).toHaveBeenCalledWith(
          expect.objectContaining({ tier }),
          expect.any(Object)
        );
      }
    });

    it('should handle special characters in email', () => {
      const userId = BigInt('12345');
      const email = 'user+test@example.com';
      const tier: UserTier = 'FREE';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ email }),
        expect.any(Object)
      );
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate refresh token with user ID', () => {
      const userId = BigInt('12345');
      const mockToken = 'mock.refresh.token';

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const token = service.generateRefreshToken(userId);

      expect(token).toBe(mockToken);
      expect(jwtService.sign).toHaveBeenCalledWith(
        {
          sub: userId.toString(),
        },
        {
          expiresIn: '7d',
        }
      );
    });

    it('should set expiration to 7 days', () => {
      const userId = BigInt('12345');

      service.generateRefreshToken(userId);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({ expiresIn: '7d' })
      );
    });

    it('should only include sub in payload', () => {
      const userId = BigInt('12345');

      service.generateRefreshToken(userId);

      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: userId.toString() },
        expect.any(Object)
      );
    });

    it('should convert bigint userId to string', () => {
      const userId = BigInt('999999999999');

      service.generateRefreshToken(userId);

      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: '999999999999' },
        expect.any(Object)
      );
    });

    it('should handle very large user IDs', () => {
      const userId = BigInt('9007199254740991'); // Max safe integer
      const mockToken = 'mock.token';
      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const token = service.generateRefreshToken(userId);

      expect(token).toBe(mockToken);
      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: '9007199254740991' },
        expect.any(Object)
      );
    });
  });

  describe('verifyToken', () => {
    it('should verify and return payload', () => {
      const token = 'valid.jwt.token';
      const mockPayload = {
        sub: '12345',
        email: 'test@example.com',
        tier: 'FREE' as UserTier,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      const payload = service.verifyToken(token);

      expect(payload).toEqual(mockPayload);
      expect(jwtService.verify).toHaveBeenCalledWith(token);
    });

    it('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => service.verifyToken(invalidToken)).toThrow('Invalid token');
    });

    it('should throw error for expired token', () => {
      const expiredToken = 'expired.token';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Token expired');
      });

      expect(() => service.verifyToken(expiredToken)).toThrow('Token expired');
    });

    it('should return payload with all required fields', () => {
      const token = 'valid.token';
      const mockPayload = {
        sub: '12345',
        email: 'test@example.com',
        tier: 'PAID' as UserTier,
        iat: 1234567890,
        exp: 1234568790,
      };

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      const payload = service.verifyToken(token);

      expect(payload.sub).toBe('12345');
      expect(payload.email).toBe('test@example.com');
      expect(payload.tier).toBe('PAID');
      expect(payload.iat).toBe(1234567890);
      expect(payload.exp).toBe(1234568790);
    });

    it('should work with refresh token payload', () => {
      const token = 'refresh.token';
      const mockPayload = {
        sub: '12345',
        iat: 1234567890,
        exp: 1234567890 + 604800, // 7 days
      };

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      const payload = service.verifyToken(token);

      expect(payload.sub).toBe('12345');
    });

    it('should handle malformed token', () => {
      const malformedToken = 'not-a-valid-jwt-format';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Malformed token');
      });

      expect(() => service.verifyToken(malformedToken)).toThrow();
    });

    it('should handle empty token', () => {
      const emptyToken = '';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Token required');
      });

      expect(() => service.verifyToken(emptyToken)).toThrow();
    });
  });

  describe('Integration scenarios', () => {
    it('should generate and verify access token', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tier: UserTier = 'FREE';
      const mockToken = 'generated.token';
      const mockPayload = {
        sub: userId.toString(),
        email,
        tier,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 900,
      };

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);
      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      // Generate token
      const token = service.generateAccessToken(userId, email, tier);
      expect(token).toBe(mockToken);

      // Verify token
      const payload = service.verifyToken(token);
      expect(payload.sub).toBe(userId.toString());
      expect(payload.email).toBe(email);
      expect(payload.tier).toBe(tier);
    });

    it('should generate and verify refresh token', () => {
      const userId = BigInt('12345');
      const mockToken = 'refresh.token';
      const mockPayload = {
        sub: userId.toString(),
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 604800,
      };

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);
      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      // Generate token
      const token = service.generateRefreshToken(userId);
      expect(token).toBe(mockToken);

      // Verify token
      const payload = service.verifyToken(token);
      expect(payload.sub).toBe(userId.toString());
    });

    it('should handle token refresh flow', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';
      const tier: UserTier = 'PAID';

      // Generate initial tokens
      jest.spyOn(jwtService, 'sign')
        .mockReturnValueOnce('initial.access.token')
        .mockReturnValueOnce('initial.refresh.token');

      const initialAccessToken = service.generateAccessToken(userId, email, tier);
      const initialRefreshToken = service.generateRefreshToken(userId);

      expect(initialAccessToken).toBe('initial.access.token');
      expect(initialRefreshToken).toBe('initial.refresh.token');

      // Verify refresh token
      jest.spyOn(jwtService, 'verify').mockReturnValue({
        sub: userId.toString(),
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 604800,
      });

      const refreshPayload = service.verifyToken(initialRefreshToken);
      expect(refreshPayload.sub).toBe(userId.toString());

      // Generate new tokens
      jest.spyOn(jwtService, 'sign')
        .mockReturnValueOnce('new.access.token')
        .mockReturnValueOnce('new.refresh.token');

      const newAccessToken = service.generateAccessToken(userId, email, tier);
      const newRefreshToken = service.generateRefreshToken(userId);

      expect(newAccessToken).toBe('new.access.token');
      expect(newRefreshToken).toBe('new.refresh.token');
    });
  });

  describe('Edge cases', () => {
    it('should handle userId as zero', () => {
      const userId = BigInt('0');
      const email = 'test@example.com';
      const tier: UserTier = 'FREE';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: '0' }),
        expect.any(Object)
      );
    });

    it('should handle very long email addresses', () => {
      const userId = BigInt('12345');
      const email = 'a'.repeat(100) + '@example.com';
      const tier: UserTier = 'FREE';

      service.generateAccessToken(userId, email, tier);

      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ email }),
        expect.any(Object)
      );
    });

    it('should maintain tier type safety', () => {
      const userId = BigInt('12345');
      const email = 'test@example.com';

      // TypeScript should enforce UserTier type
      const validTiers: UserTier[] = ['FREE', 'PAID', 'ENTERPRISE'];

      for (const tier of validTiers) {
        jest.clearAllMocks();
        service.generateAccessToken(userId, email, tier);
        expect(jwtService.sign).toHaveBeenCalled();
      }
    });
  });
});
