/**
 * Unit tests for LinksRepository
 * Tests database operations for links
 */

import { Test, type TestingModule } from '@nestjs/testing';
import type { Link } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { LinkEntity } from './entities/link.entity';
import { LinksRepository } from './links.repository';

describe('LinksRepository', () => {
  let repository: LinksRepository;
  let prisma: any;

  const mockLink: Link = {
    id: BigInt('12345'),
    shortCode: 'abc123',
    longUrl: 'https://example.com/very/long/url',
    userId: BigInt('67890'),
    collectionId: null,
    title: 'Test Link',
    description: 'Test description',
    status: 'ACTIVE',
    version: 1,
    clickCount: BigInt('100'),
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
    deletedAt: null,
    expiresAt: null,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      link: {
        create: jest.fn() as any,
        findUnique: jest.fn() as any,
        findFirst: jest.fn() as any,
        findMany: jest.fn() as any,
        count: jest.fn() as any,
        update: jest.fn() as any,
      },
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LinksRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    repository = module.get<LinksRepository>(LinksRepository);
    prisma = module.get(PrismaService) as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create link with all required fields', async () => {
      prisma.link.create.mockResolvedValue(mockLink);

      const result = await repository.create({
        id: BigInt('12345'),
        shortCode: 'abc123',
        longUrl: 'https://example.com/very/long/url',
        userId: BigInt('67890'),
      });

      expect(result).toBeInstanceOf(LinkEntity);
      expect(result.id).toBe(BigInt('12345'));
      expect(result.shortCode).toBe('abc123');
      expect(result.longUrl).toBe('https://example.com/very/long/url');
      expect(result.userId).toBe(BigInt('67890'));

      expect(prisma.link.create).toHaveBeenCalledWith({
        data: {
          id: BigInt('12345'),
          shortCode: 'abc123',
          longUrl: 'https://example.com/very/long/url',
          userId: BigInt('67890'),
        },
      });
    });

    it('should create link with optional fields', async () => {
      const linkWithOptionals = {
        ...mockLink,
        collectionId: BigInt('999'),
        title: 'Custom Title',
        description: 'Custom description',
        expiresAt: new Date('2025-01-01T00:00:00Z'),
      };
      prisma.link.create.mockResolvedValue(linkWithOptionals);

      const result = await repository.create({
        id: BigInt('12345'),
        shortCode: 'abc123',
        longUrl: 'https://example.com/test',
        userId: BigInt('67890'),
        collectionId: BigInt('999'),
        title: 'Custom Title',
        description: 'Custom description',
        expiresAt: new Date('2025-01-01T00:00:00Z'),
      });

      expect(result.collectionId).toBe(BigInt('999'));
      expect(result.title).toBe('Custom Title');
      expect(result.description).toBe('Custom description');
      expect(result.expiresAt).toEqual(new Date('2025-01-01T00:00:00Z'));
    });

    it('should create link with null optional fields', async () => {
      prisma.link.create.mockResolvedValue(mockLink);

      const result = await repository.create({
        id: BigInt('12345'),
        shortCode: 'abc123',
        longUrl: 'https://example.com/test',
        userId: BigInt('67890'),
        collectionId: null,
        title: undefined,
        description: undefined,
        expiresAt: null,
      });

      expect(result.collectionId).toBeNull();
      expect(result.expiresAt).toBeNull();
    });

    it('should handle Snowflake IDs', async () => {
      const snowflakeId = BigInt('1234567890123456789');
      prisma.link.create.mockResolvedValue({
        ...mockLink,
        id: snowflakeId,
      });

      const result = await repository.create({
        id: snowflakeId,
        shortCode: 'test123',
        longUrl: 'https://example.com',
        userId: BigInt('67890'),
      });

      expect(result.id).toBe(snowflakeId);
    });
  });

  describe('findById', () => {
    it('should return LinkEntity when link found', async () => {
      prisma.link.findUnique.mockResolvedValue(mockLink);

      const result = await repository.findById(BigInt('12345'));

      expect(result).toBeInstanceOf(LinkEntity);
      expect(result?.id).toBe(BigInt('12345'));
      expect(result?.shortCode).toBe('abc123');

      expect(prisma.link.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
      });
    });

    it('should return null when link not found', async () => {
      prisma.link.findUnique.mockResolvedValue(null);

      const result = await repository.findById(BigInt('99999'));

      expect(result).toBeNull();
    });

    it('should return null when link is soft-deleted', async () => {
      prisma.link.findUnique.mockResolvedValue({
        ...mockLink,
        deletedAt: new Date(),
      });

      const result = await repository.findById(BigInt('12345'));

      expect(result).toBeNull();
    });

    it('should handle large IDs', async () => {
      const largeId = BigInt('9007199254740991');
      prisma.link.findUnique.mockResolvedValue({
        ...mockLink,
        id: largeId,
      });

      const result = await repository.findById(largeId);

      expect(result?.id).toBe(largeId);
    });

    it('should return link with all fields populated', async () => {
      prisma.link.findUnique.mockResolvedValue(mockLink);

      const result = await repository.findById(BigInt('12345'));

      expect(result?.longUrl).toBe('https://example.com/very/long/url');
      expect(result?.userId).toBe(BigInt('67890'));
      expect(result?.status).toBe('ACTIVE');
      expect(result?.clickCount).toBe(BigInt('100'));
      expect(result?.createdAt).toEqual(new Date('2024-01-01T00:00:00Z'));
    });
  });

  describe('findByShortCode', () => {
    it('should return LinkEntity when short code found', async () => {
      prisma.link.findUnique.mockResolvedValue(mockLink);

      const result = await repository.findByShortCode('abc123');

      expect(result).toBeInstanceOf(LinkEntity);
      expect(result?.shortCode).toBe('abc123');

      expect(prisma.link.findUnique).toHaveBeenCalledWith({
        where: { shortCode: 'abc123' },
      });
    });

    it('should return null when short code not found', async () => {
      prisma.link.findUnique.mockResolvedValue(null);

      const result = await repository.findByShortCode('nonexistent');

      expect(result).toBeNull();
    });

    it('should return null when link is soft-deleted', async () => {
      prisma.link.findUnique.mockResolvedValue({
        ...mockLink,
        deletedAt: new Date(),
      });

      const result = await repository.findByShortCode('abc123');

      expect(result).toBeNull();
    });

    it('should handle different short code formats', async () => {
      const testCases = ['abc123', '0000000', 'ZZZzzzz', 'a1B2c3D'];

      for (const shortCode of testCases) {
        prisma.link.findUnique.mockResolvedValue({
          ...mockLink,
          shortCode,
        });

        const result = await repository.findByShortCode(shortCode);
        expect(result?.shortCode).toBe(shortCode);
      }
    });

    it('should be case-sensitive', async () => {
      prisma.link.findUnique.mockResolvedValue(mockLink);

      await repository.findByShortCode('ABC123');

      expect(prisma.link.findUnique).toHaveBeenCalledWith({
        where: { shortCode: 'ABC123' },
      });
    });
  });

  describe('findByUser', () => {
    it('should return paginated links for user', async () => {
      const links = [mockLink, { ...mockLink, id: BigInt('67891') }];
      prisma.link.findMany.mockResolvedValue(links);
      prisma.link.count.mockResolvedValue(2);

      const result = await repository.findByUser(BigInt('67890'), 1, 10);

      expect(result.links).toHaveLength(2);
      expect(result.links[0]).toBeInstanceOf(LinkEntity);
      expect(result.total).toBe(2);

      expect(prisma.link.findMany).toHaveBeenCalledWith({
        where: {
          userId: BigInt('67890'),
          deletedAt: null,
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });

      expect(prisma.link.count).toHaveBeenCalledWith({
        where: {
          userId: BigInt('67890'),
          deletedAt: null,
        },
      });
    });

    it('should handle empty results', async () => {
      prisma.link.findMany.mockResolvedValue([]);
      prisma.link.count.mockResolvedValue(0);

      const result = await repository.findByUser(BigInt('99999'), 1, 10);

      expect(result.links).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should apply pagination correctly', async () => {
      prisma.link.findMany.mockResolvedValue([mockLink]);
      prisma.link.count.mockResolvedValue(25);

      await repository.findByUser(BigInt('67890'), 3, 10);

      expect(prisma.link.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20, // (page 3 - 1) * 10
          take: 10,
        })
      );
    });

    it('should handle different page sizes', async () => {
      prisma.link.findMany.mockResolvedValue([mockLink]);
      prisma.link.count.mockResolvedValue(100);

      await repository.findByUser(BigInt('67890'), 2, 25);

      expect(prisma.link.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 25, // (page 2 - 1) * 25
          take: 25,
        })
      );
    });

    it('should exclude deleted links', async () => {
      prisma.link.findMany.mockResolvedValue([mockLink]);
      prisma.link.count.mockResolvedValue(1);

      await repository.findByUser(BigInt('67890'), 1, 10);

      expect(prisma.link.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
          }),
        })
      );
    });

    it('should order by createdAt desc', async () => {
      prisma.link.findMany.mockResolvedValue([mockLink]);
      prisma.link.count.mockResolvedValue(1);

      await repository.findByUser(BigInt('67890'), 1, 10);

      expect(prisma.link.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        })
      );
    });

    it('should use default pagination values', async () => {
      prisma.link.findMany.mockResolvedValue([mockLink]);
      prisma.link.count.mockResolvedValue(1);

      await repository.findByUser(BigInt('67890'));

      expect(prisma.link.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0, // page 1
          take: 10, // default pageSize
        })
      );
    });
  });

  describe('update', () => {
    it('should update link with all fields', async () => {
      const updatedLink = {
        ...mockLink,
        title: 'Updated Title',
        description: 'Updated description',
        status: 'DISABLED' as const,
        expiresAt: new Date('2025-12-31T23:59:59Z'),
      };
      prisma.link.update.mockResolvedValue(updatedLink);

      const result = await repository.update(BigInt('12345'), {
        title: 'Updated Title',
        description: 'Updated description',
        status: 'DISABLED',
        expiresAt: new Date('2025-12-31T23:59:59Z'),
      });

      expect(result).toBeInstanceOf(LinkEntity);
      expect(result.title).toBe('Updated Title');
      expect(result.description).toBe('Updated description');
      expect(result.status).toBe('DISABLED');
      expect(result.expiresAt).toEqual(new Date('2025-12-31T23:59:59Z'));

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: {
          title: 'Updated Title',
          description: 'Updated description',
          status: 'DISABLED',
          expiresAt: new Date('2025-12-31T23:59:59Z'),
        },
      });
    });

    it('should update partial fields', async () => {
      const updatedLink = { ...mockLink, title: 'Only Title Updated' };
      prisma.link.update.mockResolvedValue(updatedLink);

      const result = await repository.update(BigInt('12345'), {
        title: 'Only Title Updated',
      });

      expect(result.title).toBe('Only Title Updated');
      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: { title: 'Only Title Updated' },
      });
    });

    it('should handle status changes', async () => {
      const statuses: Array<'ACTIVE' | 'DELETED' | 'EXPIRED' | 'DISABLED'> = [
        'ACTIVE',
        'DELETED',
        'EXPIRED',
        'DISABLED',
      ];

      for (const status of statuses) {
        prisma.link.update.mockResolvedValue({ ...mockLink, status });

        const result = await repository.update(BigInt('12345'), { status });

        expect(result.status).toBe(status);
      }
    });

    it('should preserve unchanged fields', async () => {
      const updatedLink = { ...mockLink, title: 'New Title' };
      prisma.link.update.mockResolvedValue(updatedLink);

      const result = await repository.update(BigInt('12345'), {
        title: 'New Title',
      });

      expect(result.shortCode).toBe(mockLink.shortCode);
      expect(result.longUrl).toBe(mockLink.longUrl);
      expect(result.userId).toBe(mockLink.userId);
    });
  });

  describe('softDelete', () => {
    it('should set status to DELETED and set deletedAt', async () => {
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        status: 'DELETED',
        deletedAt: new Date(),
      });

      await repository.softDelete(BigInt('12345'));

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: {
          status: 'DELETED',
          deletedAt: expect.any(Date),
        },
      });
    });

    it('should not return anything', async () => {
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        status: 'DELETED',
      });

      const result = await repository.softDelete(BigInt('12345'));

      expect(result).toBeUndefined();
    });

    it('should handle multiple soft deletes', async () => {
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        status: 'DELETED',
      });

      await repository.softDelete(BigInt('1'));
      await repository.softDelete(BigInt('2'));
      await repository.softDelete(BigInt('3'));

      expect(prisma.link.update).toHaveBeenCalledTimes(3);
    });
  });

  describe('incrementClickCount', () => {
    it('should increment click count by 1', async () => {
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        clickCount: BigInt('101'),
      });

      await repository.incrementClickCount(BigInt('12345'));

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: {
          clickCount: { increment: 1 },
        },
      });
    });

    it('should not return anything', async () => {
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        clickCount: BigInt('101'),
      });

      const result = await repository.incrementClickCount(BigInt('12345'));

      expect(result).toBeUndefined();
    });

    it('should handle multiple increments', async () => {
      prisma.link.update.mockResolvedValue(mockLink);

      await repository.incrementClickCount(BigInt('12345'));
      await repository.incrementClickCount(BigInt('12345'));
      await repository.incrementClickCount(BigInt('12345'));

      expect(prisma.link.update).toHaveBeenCalledTimes(3);
    });

    it('should handle very large click counts', async () => {
      const largeClickCount = BigInt('999999999999');
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        clickCount: largeClickCount,
      });

      await repository.incrementClickCount(BigInt('12345'));

      expect(prisma.link.update).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        data: {
          clickCount: { increment: 1 },
        },
      });
    });
  });

  describe('Error handling', () => {
    it('should propagate Prisma errors for create', async () => {
      const prismaError = new Error('Unique constraint violation');
      prisma.link.create.mockRejectedValue(prismaError);

      await expect(
        repository.create({
          id: BigInt('12345'),
          shortCode: 'abc123',
          longUrl: 'https://example.com',
          userId: BigInt('67890'),
        })
      ).rejects.toThrow('Unique constraint violation');
    });

    it('should propagate Prisma errors for findById', async () => {
      const prismaError = new Error('Database connection failed');
      prisma.link.findUnique.mockRejectedValue(prismaError);

      await expect(repository.findById(BigInt('12345'))).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should propagate Prisma errors for update', async () => {
      const prismaError = new Error('Record not found');
      prisma.link.update.mockRejectedValue(prismaError);

      await expect(
        repository.update(BigInt('99999'), { title: 'Test' })
      ).rejects.toThrow('Record not found');
    });

    it('should propagate Prisma errors for softDelete', async () => {
      const prismaError = new Error('Record not found');
      prisma.link.update.mockRejectedValue(prismaError);

      await expect(repository.softDelete(BigInt('99999'))).rejects.toThrow(
        'Record not found'
      );
    });
  });

  describe('Integration scenarios', () => {
    it('should support link creation and retrieval flow', async () => {
      // Create link
      prisma.link.create.mockResolvedValue(mockLink);
      const created = await repository.create({
        id: BigInt('12345'),
        shortCode: 'abc123',
        longUrl: 'https://example.com',
        userId: BigInt('67890'),
      });
      expect(created.shortCode).toBe('abc123');

      // Find by short code
      prisma.link.findUnique.mockResolvedValue(mockLink);
      const found = await repository.findByShortCode('abc123');
      expect(found?.id).toBe(BigInt('12345'));
    });

    it('should support link update and soft delete flow', async () => {
      // Update link
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        title: 'Updated',
      });
      const updated = await repository.update(BigInt('12345'), {
        title: 'Updated',
      });
      expect(updated.title).toBe('Updated');

      // Soft delete
      prisma.link.update.mockResolvedValue({
        ...mockLink,
        status: 'DELETED',
      });
      await repository.softDelete(BigInt('12345'));

      expect(prisma.link.update).toHaveBeenLastCalledWith({
        where: { id: BigInt('12345') },
        data: {
          status: 'DELETED',
          deletedAt: expect.any(Date),
        },
      });
    });

    it('should support user links pagination flow', async () => {
      const links = Array.from({ length: 5 }, (_, i) => ({
        ...mockLink,
        id: BigInt(i + 1),
      }));
      prisma.link.findMany.mockResolvedValue(links);
      prisma.link.count.mockResolvedValue(15);

      // Page 1
      const page1 = await repository.findByUser(BigInt('67890'), 1, 5);
      expect(page1.links).toHaveLength(5);
      expect(page1.total).toBe(15);

      // Page 2
      prisma.link.findMany.mockResolvedValue(links);
      const page2 = await repository.findByUser(BigInt('67890'), 2, 5);
      expect(page2.links).toHaveLength(5);

      // Verify skip calculation
      expect(prisma.link.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          skip: 5,
          take: 5,
        })
      );
    });
  });
});
