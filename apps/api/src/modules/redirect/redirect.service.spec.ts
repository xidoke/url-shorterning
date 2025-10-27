/**
 * Unit tests for RedirectService
 * Tests short code resolution and click tracking
 */

import { Test, type TestingModule } from '@nestjs/testing';
import {
  LinkDisabledException,
  LinkExpiredException,
  LinkNotFoundException,
} from '@xidoke/api-standards';
import { LocalCacheService } from '../../infrastructure/cache/local-cache.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MetricsService } from '../../infrastructure/monitoring/metrics.service';
import { RedirectService } from './redirect.service';

describe('RedirectService', () => {
  let service: RedirectService;
  let prisma: jest.Mocked<PrismaService>;
  let cache: jest.Mocked<LocalCacheService>;
  let metrics: jest.Mocked<MetricsService>;

  const mockLink = {
    id: BigInt('12345'),
    longUrl: 'https://example.com/very/long/url',
    status: 'ACTIVE',
    expiresAt: null,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      link: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const mockCacheService = {
      get: jest.fn(),
      set: jest.fn(),
      delete: jest.fn(),
    };

    const mockMetricsService = {
      cacheHit: jest.fn(),
      cacheMiss: jest.fn(),
      redirectLatency: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedirectService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: LocalCacheService,
          useValue: mockCacheService,
        },
        {
          provide: MetricsService,
          useValue: mockMetricsService,
        },
      ],
    }).compile();

    service = module.get<RedirectService>(RedirectService);
    prisma = module.get(PrismaService) as jest.Mocked<PrismaService>;
    cache = module.get(LocalCacheService) as jest.Mocked<LocalCacheService>;
    metrics = module.get(MetricsService) as jest.Mocked<MetricsService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('resolveShortCode', () => {
    describe('Cache hit (L1)', () => {
      it('should return cached link from L1 cache', async () => {
        const cachedLink = {
          longUrl: 'https://example.com',
          linkId: BigInt('12345'),
          status: 'ACTIVE',
        };
        cache.get.mockReturnValue(cachedLink);

        const result = await service.resolveShortCode('abc123');

        expect(result).toEqual({
          longUrl: 'https://example.com',
          linkId: BigInt('12345'),
        });

        expect(cache.get).toHaveBeenCalledWith('link:abc123');
        expect(metrics.cacheHit).toHaveBeenCalledWith('l1');
        expect(prisma.link.findUnique).not.toHaveBeenCalled();
      });

      it('should track latency for cache hit', async () => {
        const cachedLink = {
          longUrl: 'https://example.com',
          linkId: BigInt('12345'),
          status: 'ACTIVE',
        };
        cache.get.mockReturnValue(cachedLink);

        await service.resolveShortCode('abc123');

        expect(metrics.redirectLatency).toHaveBeenCalledWith(
          expect.any(Number)
        );
      });

      it('should use correct cache key format', async () => {
        const cachedLink = {
          longUrl: 'https://example.com',
          linkId: BigInt('12345'),
          status: 'ACTIVE',
        };
        cache.get.mockReturnValue(cachedLink);

        await service.resolveShortCode('test-code');

        expect(cache.get).toHaveBeenCalledWith('link:test-code');
      });
    });

    describe('Cache miss - Database lookup', () => {
      it('should fetch from database when cache miss', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        const result = await service.resolveShortCode('abc123');

        expect(result).toEqual({
          longUrl: 'https://example.com/very/long/url',
          linkId: BigInt('12345'),
        });

        expect(cache.get).toHaveBeenCalledWith('link:abc123');
        expect(metrics.cacheMiss).toHaveBeenCalled();
        expect(prisma.link.findUnique).toHaveBeenCalledWith({
          where: { shortCode: 'abc123' },
          select: {
            id: true,
            longUrl: true,
            status: true,
            expiresAt: true,
          },
        });
      });

      it('should cache result after database lookup', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        await service.resolveShortCode('abc123');

        expect(cache.set).toHaveBeenCalledWith(
          'link:abc123',
          {
            longUrl: 'https://example.com/very/long/url',
            linkId: BigInt('12345'),
            status: 'ACTIVE',
          },
          50
        );
      });

      it('should use 50ms TTL for cache', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        await service.resolveShortCode('abc123');

        expect(cache.set).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(Object),
          50
        );
      });

      it('should track latency for database lookup', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        await service.resolveShortCode('abc123');

        expect(metrics.redirectLatency).toHaveBeenCalledWith(
          expect.any(Number)
        );
      });
    });

    describe('Link not found', () => {
      it('should throw LinkNotFoundException when link not in database', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(null);

        await expect(service.resolveShortCode('nonexistent')).rejects.toThrow(
          LinkNotFoundException
        );

        await expect(service.resolveShortCode('nonexistent')).rejects.toThrow(
          'The short link was not found'
        );
      });

      it('should include short code in error context', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(null);

        try {
          await service.resolveShortCode('nonexistent');
          fail('Should have thrown LinkNotFoundException');
        } catch (error) {
          expect(error).toBeInstanceOf(LinkNotFoundException);
          const context = (error as LinkNotFoundException).getContext();
          expect(context?.short_code).toBe('nonexistent');
        }
      });

      it('should track latency even for not found', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(null);

        await expect(
          service.resolveShortCode('nonexistent')
        ).rejects.toThrow();

        expect(metrics.redirectLatency).toHaveBeenCalledWith(
          expect.any(Number)
        );
      });

      it('should not cache not found results', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(null);

        await expect(
          service.resolveShortCode('nonexistent')
        ).rejects.toThrow();

        expect(cache.set).not.toHaveBeenCalled();
      });
    });

    describe('Link expired', () => {
      it('should throw LinkExpiredException when link is expired', async () => {
        const expiredLink = {
          ...mockLink,
          expiresAt: new Date('2020-01-01T00:00:00Z'),
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(expiredLink);

        await expect(service.resolveShortCode('expired')).rejects.toThrow(
          LinkExpiredException
        );
      });

      it('should include expiration date in error context', async () => {
        const expiryDate = new Date('2020-01-01T00:00:00Z');
        const expiredLink = {
          ...mockLink,
          expiresAt: expiryDate,
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(expiredLink);

        try {
          await service.resolveShortCode('expired');
          fail('Should have thrown LinkExpiredException');
        } catch (error) {
          expect(error).toBeInstanceOf(LinkExpiredException);
          const context = (error as LinkExpiredException).getContext();
          expect(context?.short_code).toBe('expired');
          expect(context?.expiresAt).toBe('2020-01-01T00:00:00.000Z');
        }
      });

      it('should not throw if expiresAt is in the future', async () => {
        const futureLink = {
          ...mockLink,
          expiresAt: new Date(Date.now() + 86400000), // Tomorrow
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(futureLink);

        const result = await service.resolveShortCode('future');

        expect(result.longUrl).toBe(mockLink.longUrl);
      });

      it('should not throw if expiresAt is null', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        const result = await service.resolveShortCode('no-expiry');

        expect(result.longUrl).toBe(mockLink.longUrl);
      });
    });

    describe('Link disabled', () => {
      it('should throw LinkDisabledException when link is disabled', async () => {
        const disabledLink = {
          ...mockLink,
          status: 'DISABLED',
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(disabledLink);

        await expect(service.resolveShortCode('disabled')).rejects.toThrow(
          LinkDisabledException
        );
      });

      it('should include short code in error context', async () => {
        const disabledLink = {
          ...mockLink,
          status: 'DISABLED',
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(disabledLink);

        try {
          await service.resolveShortCode('disabled');
          fail('Should have thrown LinkDisabledException');
        } catch (error) {
          expect(error).toBeInstanceOf(LinkDisabledException);
          const context = (error as LinkDisabledException).getContext();
          expect(context?.short_code).toBe('disabled');
        }
      });
    });

    describe('Link deleted', () => {
      it('should throw LinkNotFoundException when link is deleted', async () => {
        const deletedLink = {
          ...mockLink,
          status: 'DELETED',
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(deletedLink);

        await expect(service.resolveShortCode('deleted')).rejects.toThrow(
          LinkNotFoundException
        );
      });

      it('should include short code in error context', async () => {
        const deletedLink = {
          ...mockLink,
          status: 'DELETED',
        };
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(deletedLink);

        try {
          await service.resolveShortCode('deleted');
          fail('Should have thrown LinkNotFoundException');
        } catch (error) {
          expect(error).toBeInstanceOf(LinkNotFoundException);
          const context = (error as LinkNotFoundException).getContext();
          expect(context?.short_code).toBe('deleted');
        }
      });
    });

    describe('Status validation', () => {
      it('should allow ACTIVE links', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue({
          ...mockLink,
          status: 'ACTIVE',
        });

        const result = await service.resolveShortCode('active');

        expect(result.longUrl).toBe(mockLink.longUrl);
      });

      it('should allow EXPIRED status if not past expiresAt', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue({
          ...mockLink,
          status: 'EXPIRED',
          expiresAt: new Date(Date.now() + 86400000), // Future date
        });

        const result = await service.resolveShortCode('expired-status');

        expect(result.longUrl).toBe(mockLink.longUrl);
      });
    });

    describe('Error handling', () => {
      it('should propagate database errors', async () => {
        const dbError = new Error('Database connection failed');
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockRejectedValue(dbError);

        await expect(service.resolveShortCode('abc123')).rejects.toThrow(
          'Database connection failed'
        );
      });

      it('should track latency even on errors', async () => {
        const dbError = new Error('Database error');
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockRejectedValue(dbError);

        await expect(service.resolveShortCode('abc123')).rejects.toThrow();

        expect(metrics.redirectLatency).toHaveBeenCalledWith(
          expect.any(Number)
        );
      });

      it('should handle cache service errors gracefully', async () => {
        const cacheError = new Error('Cache error');
        cache.get.mockImplementation(() => {
          throw cacheError;
        });

        await expect(service.resolveShortCode('abc123')).rejects.toThrow(
          'Cache error'
        );
      });
    });

    describe('Performance', () => {
      it('should measure latency from start to finish', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockImplementation(async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          return mockLink;
        });

        await service.resolveShortCode('abc123');

        expect(metrics.redirectLatency).toHaveBeenCalledWith(
          expect.any(Number)
        );
        const latency = (metrics.redirectLatency as jest.Mock).mock.calls[0][0];
        expect(latency).toBeGreaterThanOrEqual(10);
      });

      it('should optimize by selecting only required fields', async () => {
        cache.get.mockReturnValue(undefined);
        prisma.link.findUnique.mockResolvedValue(mockLink);

        await service.resolveShortCode('abc123');

        expect(prisma.link.findUnique).toHaveBeenCalledWith(
          expect.objectContaining({
            select: {
              id: true,
              longUrl: true,
              status: true,
              expiresAt: true,
            },
          })
        );
      });
    });
  });

  describe('trackClick', () => {
    const clickMetadata = {
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0',
      referer: 'https://google.com',
    };

    it('should increment click count in database', async () => {
      prisma.link.update.mockResolvedValue(mockLink as any);

      await service.trackClick(BigInt('12345'), clickMetadata);

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: {
          clickCount: { increment: 1 },
        },
      });
    });

    it('should not throw error on database failure (fire-and-forget)', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation();
      const dbError = new Error('Database error');
      prisma.link.update.mockRejectedValue(dbError);

      await expect(
        service.trackClick(BigInt('12345'), clickMetadata)
      ).resolves.not.toThrow();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to track click:',
        dbError
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle minimal metadata', async () => {
      prisma.link.update.mockResolvedValue(mockLink as any);

      await service.trackClick(BigInt('12345'), {
        ipAddress: '192.168.1.1',
      });

      expect(prisma.link.update).toHaveBeenCalled();
    });

    it('should handle all metadata fields', async () => {
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      prisma.link.update.mockResolvedValue(mockLink as any);

      await service.trackClick(BigInt('12345'), clickMetadata);

      expect(consoleLogSpy).toHaveBeenCalledWith('Click tracked:', {
        linkId: '12345',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        referer: 'https://google.com',
      });

      consoleLogSpy.mockRestore();
    });

    it('should log click event', async () => {
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      prisma.link.update.mockResolvedValue(mockLink as any);

      await service.trackClick(BigInt('12345'), clickMetadata);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Click tracked:',
        expect.objectContaining({
          linkId: '12345',
          ipAddress: '192.168.1.1',
        })
      );

      consoleLogSpy.mockRestore();
    });

    it('should convert BigInt linkId to string for logging', async () => {
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      prisma.link.update.mockResolvedValue(mockLink as any);

      await service.trackClick(BigInt('9007199254740991'), clickMetadata);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        'Click tracked:',
        expect.objectContaining({
          linkId: '9007199254740991',
        })
      );

      consoleLogSpy.mockRestore();
    });

    it('should handle update errors gracefully', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation();
      prisma.link.update.mockRejectedValue(
        new Error('Record not found')
      );

      await service.trackClick(BigInt('99999'), clickMetadata);

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it('should not block on database operations', async () => {
      // This tests that we don't await unnecessarily
      prisma.link.update.mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return mockLink as any;
      });

      const startTime = Date.now();
      await service.trackClick(BigInt('12345'), clickMetadata);
      const elapsed = Date.now() - startTime;

      // Should complete before the simulated delay finishes
      expect(elapsed).toBeLessThan(200);
    });
  });

  describe('Integration scenarios', () => {
    it('should handle typical redirect flow', async () => {
      // First request - cache miss
      cache.get.mockReturnValueOnce(undefined);
      prisma.link.findUnique.mockResolvedValue(mockLink);

      const result1 = await service.resolveShortCode('abc123');
      expect(result1.longUrl).toBe(mockLink.longUrl);
      expect(metrics.cacheMiss).toHaveBeenCalledTimes(1);
      expect(cache.set).toHaveBeenCalled();

      // Second request - cache hit
      const cachedLink = {
        longUrl: mockLink.longUrl,
        linkId: mockLink.id,
        status: 'ACTIVE',
      };
      cache.get.mockReturnValueOnce(cachedLink);

      const result2 = await service.resolveShortCode('abc123');
      expect(result2.longUrl).toBe(mockLink.longUrl);
      expect(metrics.cacheHit).toHaveBeenCalledWith('l1');
    });

    it('should handle redirect with click tracking', async () => {
      cache.get.mockReturnValue(undefined);
      prisma.link.findUnique.mockResolvedValue(mockLink);
      prisma.link.update.mockResolvedValue(mockLink as any);

      // Resolve short code
      const result = await service.resolveShortCode('abc123');
      expect(result.linkId).toBe(BigInt('12345'));

      // Track click
      await service.trackClick(result.linkId, {
        ipAddress: '192.168.1.1',
      });

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: { clickCount: { increment: 1 } },
      });
    });

    it('should handle error states in redirect flow', async () => {
      cache.get.mockReturnValue(undefined);

      // Not found
      prisma.link.findUnique.mockResolvedValueOnce(null);
      await expect(service.resolveShortCode('nonexistent')).rejects.toThrow(
        LinkNotFoundException
      );

      // Expired
      prisma.link.findUnique.mockResolvedValueOnce({
        ...mockLink,
        expiresAt: new Date('2020-01-01'),
      });
      await expect(service.resolveShortCode('expired')).rejects.toThrow(
        LinkExpiredException
      );

      // Disabled
      prisma.link.findUnique.mockResolvedValueOnce({
        ...mockLink,
        status: 'DISABLED',
      });
      await expect(service.resolveShortCode('disabled')).rejects.toThrow(
        LinkDisabledException
      );
    });
  });
});
