/**
 * Unit tests for LinksService
 * Tests business logic for link operations
 */

import { Test, type TestingModule } from '@nestjs/testing';
import {
  CustomAliasTakenException,
  InvalidUrlException,
  LinkNotFoundException,
  OwnershipRequiredException,
} from '@xidoke/api-standards';
import { LocalCacheService } from '../../infrastructure/cache/local-cache.service';
import { Base62Service } from '../../infrastructure/id-generator/base62.service';
import { SnowflakeService } from '../../infrastructure/id-generator/snowflake.service';
import type { CreateLinkDto } from './dto/create-link.dto';
import type { UpdateLinkDto } from './dto/update-link.dto';
import { LinkEntity } from './entities/link.entity';
import { LinksRepository } from './links.repository';
import { LinksService } from './links.service';

describe('LinksService', () => {
  let service: LinksService;
  let repository: jest.Mocked<LinksRepository>;
  let snowflake: jest.Mocked<SnowflakeService>;
  let base62: jest.Mocked<Base62Service>;
  let cache: jest.Mocked<LocalCacheService>;

  const mockLinkEntity = new LinkEntity({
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
  });

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByShortCode: jest.fn(),
      findByUser: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    };

    const mockSnowflake = {
      generateId: jest.fn(),
    };

    const mockBase62 = {
      encode: jest.fn(),
    };

    const mockCache = {
      delete: jest.fn(),
      get: jest.fn(),
      set: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LinksService,
        {
          provide: LinksRepository,
          useValue: mockRepository,
        },
        {
          provide: SnowflakeService,
          useValue: mockSnowflake,
        },
        {
          provide: Base62Service,
          useValue: mockBase62,
        },
        {
          provide: LocalCacheService,
          useValue: mockCache,
        },
      ],
    }).compile();

    service = module.get<LinksService>(LinksService);
    repository = module.get(LinksRepository) as jest.Mocked<LinksRepository>;
    snowflake = module.get(SnowflakeService) as jest.Mocked<SnowflakeService>;
    base62 = module.get(Base62Service) as jest.Mocked<Base62Service>;
    cache = module.get(LocalCacheService) as jest.Mocked<LocalCacheService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createDto: CreateLinkDto = {
      longUrl: 'https://example.com/very/long/url',
      title: 'Test Link',
      description: 'Test description',
    };

    it('should create link with auto-generated short code', async () => {
      const generatedId = BigInt('12345');
      snowflake.generateId.mockReturnValue(generatedId);
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue(mockLinkEntity);

      const result = await service.create(createDto, BigInt('67890'));

      expect(snowflake.generateId).toHaveBeenCalled();
      expect(base62.encode).toHaveBeenCalledWith(generatedId);
      expect(repository.create).toHaveBeenCalledWith({
        id: generatedId,
        shortCode: 'abc123',
        longUrl: 'https://example.com/very/long/url',
        userId: BigInt('67890'),
        collectionId: null,
        title: 'Test Link',
        description: 'Test description',
        expiresAt: null,
      });

      expect(result).toEqual({
        id: '12345',
        shortCode: 'abc123',
        shortUrl: expect.stringContaining('abc123'),
        longUrl: 'https://example.com/very/long/url',
        title: 'Test Link',
        description: 'Test description',
        status: 'ACTIVE',
        clickCount: '100',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        expiresAt: undefined,
      });
    });

    it('should create link with custom alias', async () => {
      const dtoWithAlias: CreateLinkDto = {
        ...createDto,
        customAlias: 'my-custom-link',
      };

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      repository.findByShortCode.mockResolvedValue(null);
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        shortCode: 'my-custom-link',
      });

      const result = await service.create(dtoWithAlias, BigInt('67890'));

      expect(repository.findByShortCode).toHaveBeenCalledWith('my-custom-link');
      expect(base62.encode).not.toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          shortCode: 'my-custom-link',
        })
      );
      expect(result.shortCode).toBe('my-custom-link');
    });

    it('should throw CustomAliasTakenException when alias exists', async () => {
      const dtoWithAlias: CreateLinkDto = {
        ...createDto,
        customAlias: 'taken-alias',
      };

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      repository.findByShortCode.mockResolvedValue(mockLinkEntity);

      await expect(
        service.create(dtoWithAlias, BigInt('67890'))
      ).rejects.toThrow(CustomAliasTakenException);

      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidUrlException for invalid URL', async () => {
      const invalidDto: CreateLinkDto = {
        longUrl: 'not-a-valid-url',
      };

      await expect(service.create(invalidDto, BigInt('67890'))).rejects.toThrow(
        InvalidUrlException
      );

      expect(snowflake.generateId).not.toHaveBeenCalled();
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should create link with collection', async () => {
      const dtoWithCollection: CreateLinkDto = {
        ...createDto,
        collectionId: '999',
      };

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        collectionId: BigInt('999'),
      });

      await service.create(dtoWithCollection, BigInt('67890'));

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          collectionId: BigInt('999'),
        })
      );
    });

    it('should create link with expiration date', async () => {
      const expiresAt = '2025-12-31T23:59:59Z';
      const dtoWithExpiry: CreateLinkDto = {
        ...createDto,
        expiresAt,
      };

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        expiresAt: new Date(expiresAt),
      });

      await service.create(dtoWithExpiry, BigInt('67890'));

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: new Date(expiresAt),
        })
      );
    });

    it('should handle minimal DTO (longUrl only)', async () => {
      const minimalDto: CreateLinkDto = {
        longUrl: 'https://example.com',
      };

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue(mockLinkEntity);

      const result = await service.create(minimalDto, BigInt('67890'));

      expect(result).toBeDefined();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          longUrl: 'https://example.com',
          title: undefined,
          description: undefined,
        })
      );
    });

    it('should convert BigInt IDs to strings in response', async () => {
      const largeId = BigInt('9007199254740991');
      snowflake.generateId.mockReturnValue(largeId);
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        id: largeId,
      });

      const result = await service.create(createDto, BigInt('67890'));

      expect(result.id).toBe('9007199254740991');
      expect(typeof result.id).toBe('string');
    });

    it('should format dates as ISO strings', async () => {
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue(mockLinkEntity);

      const result = await service.create(createDto, BigInt('67890'));

      expect(result.createdAt).toBe('2024-01-01T00:00:00.000Z');
      expect(result.updatedAt).toBe('2024-01-01T00:00:00.000Z');
      expect(typeof result.createdAt).toBe('string');
    });

    it('should generate short URL with BASE_URL', async () => {
      process.env.BASE_URL = 'https://short.link';
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue(mockLinkEntity);

      const result = await service.create(createDto, BigInt('67890'));

      expect(result.shortUrl).toBe('https://short.link/abc123');
    });
  });

  describe('findAllByUser', () => {
    it('should return paginated links for user', async () => {
      const links = [mockLinkEntity, mockLinkEntity];
      repository.findByUser.mockResolvedValue({ links, total: 15 });

      const result = await service.findAllByUser(BigInt('67890'), 1, 10);

      expect(result.data).toHaveLength(2);
      expect(result.pagination).toEqual({
        page: 1,
        pageSize: 10,
        total: 15,
        totalPages: 2,
      });

      expect(repository.findByUser).toHaveBeenCalledWith(
        BigInt('67890'),
        1,
        10
      );
    });

    it('should handle empty results', async () => {
      repository.findByUser.mockResolvedValue({ links: [], total: 0 });

      const result = await service.findAllByUser(BigInt('99999'), 1, 10);

      expect(result.data).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it('should use default pagination values', async () => {
      repository.findByUser.mockResolvedValue({
        links: [mockLinkEntity],
        total: 1,
      });

      await service.findAllByUser(BigInt('67890'));

      expect(repository.findByUser).toHaveBeenCalledWith(
        BigInt('67890'),
        1,
        10
      );
    });

    it('should calculate totalPages correctly', async () => {
      repository.findByUser.mockResolvedValue({
        links: [mockLinkEntity],
        total: 25,
      });

      const result = await service.findAllByUser(BigInt('67890'), 1, 10);

      expect(result.pagination.totalPages).toBe(3); // Math.ceil(25 / 10)
    });

    it('should handle different page sizes', async () => {
      repository.findByUser.mockResolvedValue({
        links: [mockLinkEntity],
        total: 100,
      });

      const result = await service.findAllByUser(BigInt('67890'), 2, 25);

      expect(result.pagination.pageSize).toBe(25);
      expect(result.pagination.totalPages).toBe(4); // Math.ceil(100 / 25)
    });

    it('should format all links in response', async () => {
      const links = [
        mockLinkEntity,
        { ...mockLinkEntity, id: BigInt('67891') },
      ];
      repository.findByUser.mockResolvedValue({ links, total: 2 });

      const result = await service.findAllByUser(BigInt('67890'), 1, 10);

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toHaveProperty('shortUrl');
      expect(result.data[0].id).toBe('12345');
      expect(result.data[1].id).toBe('67891');
    });
  });

  describe('findOne', () => {
    it('should return link when found and user owns it', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      const result = await service.findOne(BigInt('12345'), BigInt('67890'));

      expect(result).toEqual({
        id: '12345',
        shortCode: 'abc123',
        shortUrl: expect.stringContaining('abc123'),
        longUrl: 'https://example.com/very/long/url',
        title: 'Test Link',
        description: 'Test description',
        status: 'ACTIVE',
        clickCount: '100',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        expiresAt: undefined,
      });
    });

    it('should throw LinkNotFoundException when link not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.findOne(BigInt('99999'), BigInt('67890'))
      ).rejects.toThrow(LinkNotFoundException);

      await expect(
        service.findOne(BigInt('99999'), BigInt('67890'))
      ).rejects.toThrow('The short link was not found');
    });

    it('should throw OwnershipRequiredException when user does not own link', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      await expect(
        service.findOne(BigInt('12345'), BigInt('99999'))
      ).rejects.toThrow(OwnershipRequiredException);

      const error = await service
        .findOne(BigInt('12345'), BigInt('99999'))
        .catch((e) => e);
      const context = error.getContext();
      expect(context?.resource_type).toBe('link');
      expect(context?.resource_id).toBe('12345');
      expect(context?.userId).toBe('99999');
    });

    it('should check ownership before returning', async () => {
      const differentOwnerLink = {
        ...mockLinkEntity,
        userId: BigInt('11111'),
      };
      repository.findById.mockResolvedValue(differentOwnerLink);

      await expect(
        service.findOne(BigInt('12345'), BigInt('67890'))
      ).rejects.toThrow(OwnershipRequiredException);
    });
  });

  describe('update', () => {
    const updateDto: UpdateLinkDto = {
      title: 'Updated Title',
      description: 'Updated description',
      status: 'DISABLED',
    };

    it('should update link when user owns it', async () => {
      const updatedLink = {
        ...mockLinkEntity,
        ...updateDto,
      };
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.update.mockResolvedValue(updatedLink);

      const result = await service.update(
        BigInt('12345'),
        updateDto,
        BigInt('67890')
      );

      expect(repository.update).toHaveBeenCalledWith(BigInt('12345'), {
        title: 'Updated Title',
        description: 'Updated description',
        status: 'DISABLED',
        expiresAt: undefined,
      });

      expect(result.title).toBe('Updated Title');
      expect(result.description).toBe('Updated description');
      expect(result.status).toBe('DISABLED');
    });

    it('should invalidate cache after update', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.update.mockResolvedValue(mockLinkEntity);

      await service.update(BigInt('12345'), updateDto, BigInt('67890'));

      expect(cache.delete).toHaveBeenCalledWith('link:abc123');
    });

    it('should throw LinkNotFoundException when link not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.update(BigInt('99999'), updateDto, BigInt('67890'))
      ).rejects.toThrow(LinkNotFoundException);

      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw OwnershipRequiredException when user does not own link', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      await expect(
        service.update(BigInt('12345'), updateDto, BigInt('99999'))
      ).rejects.toThrow(OwnershipRequiredException);

      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should handle partial updates', async () => {
      const partialDto: UpdateLinkDto = { title: 'Only Title' };
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.update.mockResolvedValue({
        ...mockLinkEntity,
        title: 'Only Title',
      });

      await service.update(BigInt('12345'), partialDto, BigInt('67890'));

      expect(repository.update).toHaveBeenCalledWith(BigInt('12345'), {
        title: 'Only Title',
        expiresAt: undefined,
      });
    });

    it('should handle expiration date update', async () => {
      const expiresAt = '2025-12-31T23:59:59Z';
      const dtoWithExpiry: UpdateLinkDto = { expiresAt };
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.update.mockResolvedValue(mockLinkEntity);

      await service.update(BigInt('12345'), dtoWithExpiry, BigInt('67890'));

      expect(repository.update).toHaveBeenCalledWith(
        BigInt('12345'),
        expect.objectContaining({
          expiresAt: new Date(expiresAt),
        })
      );
    });
  });

  describe('remove', () => {
    it('should soft delete link when user owns it', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.softDelete.mockResolvedValue();

      const result = await service.remove(BigInt('12345'), BigInt('67890'));

      expect(repository.softDelete).toHaveBeenCalledWith(BigInt('12345'));
      expect(result).toEqual({ message: 'Link deleted successfully' });
    });

    it('should invalidate cache after delete', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.softDelete.mockResolvedValue();

      await service.remove(BigInt('12345'), BigInt('67890'));

      expect(cache.delete).toHaveBeenCalledWith('link:abc123');
    });

    it('should throw LinkNotFoundException when link not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.remove(BigInt('99999'), BigInt('67890'))
      ).rejects.toThrow(LinkNotFoundException);

      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw OwnershipRequiredException when user does not own link', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      await expect(
        service.remove(BigInt('12345'), BigInt('99999'))
      ).rejects.toThrow(OwnershipRequiredException);

      expect(repository.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('getStats', () => {
    it('should return stats when user owns link', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      const result = await service.getStats(BigInt('12345'), BigInt('67890'));

      expect(result).toEqual({
        linkId: '12345',
        shortCode: 'abc123',
        totalClicks: '100',
      });
    });

    it('should throw LinkNotFoundException when link not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.getStats(BigInt('99999'), BigInt('67890'))
      ).rejects.toThrow(LinkNotFoundException);
    });

    it('should throw OwnershipRequiredException when user does not own link', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);

      await expect(
        service.getStats(BigInt('12345'), BigInt('99999'))
      ).rejects.toThrow(OwnershipRequiredException);
    });

    it('should convert BigInt click count to string', async () => {
      const linkWithManyClicks = {
        ...mockLinkEntity,
        clickCount: BigInt('999999999999'),
      };
      repository.findById.mockResolvedValue(linkWithManyClicks);

      const result = await service.getStats(BigInt('12345'), BigInt('67890'));

      expect(result.totalClicks).toBe('999999999999');
      expect(typeof result.totalClicks).toBe('string');
    });
  });

  describe('formatResponse', () => {
    it('should include shortUrl with BASE_URL', async () => {
      process.env.BASE_URL = 'https://custom.domain';
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('xyz789');
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        shortCode: 'xyz789',
      });

      const result = await service.create(
        { longUrl: 'https://example.com' },
        BigInt('67890')
      );

      expect(result.shortUrl).toBe('https://custom.domain/xyz789');
    });

    it('should use localhost as fallback when BASE_URL not set', async () => {
      delete process.env.BASE_URL;
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('xyz789');
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        shortCode: 'xyz789',
      });

      const result = await service.create(
        { longUrl: 'https://example.com' },
        BigInt('67890')
      );

      expect(result.shortUrl).toBe('http://localhost:3000/xyz789');
    });

    it('should handle null optional fields', async () => {
      const linkWithNulls = new LinkEntity({
        ...mockLinkEntity,
        title: null,
        description: null,
        expiresAt: null,
      });
      repository.findById.mockResolvedValue(linkWithNulls);

      const result = await service.findOne(BigInt('12345'), BigInt('67890'));

      expect(result.title).toBeNull();
      expect(result.description).toBeNull();
      expect(result.expiresAt).toBeUndefined();
    });

    it('should format expiresAt when present', async () => {
      const linkWithExpiry = new LinkEntity({
        ...mockLinkEntity,
        expiresAt: new Date('2025-12-31T23:59:59Z'),
      });
      repository.findById.mockResolvedValue(linkWithExpiry);

      const result = await service.findOne(BigInt('12345'), BigInt('67890'));

      expect(result.expiresAt).toBe('2025-12-31T23:59:59.000Z');
    });
  });

  describe('Integration scenarios', () => {
    it('should support full link lifecycle', async () => {
      // Create link
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');
      repository.create.mockResolvedValue(mockLinkEntity);

      const created = await service.create(
        { longUrl: 'https://example.com' },
        BigInt('67890')
      );
      expect(created.shortCode).toBe('abc123');

      // Find link
      repository.findById.mockResolvedValue(mockLinkEntity);
      const found = await service.findOne(BigInt('12345'), BigInt('67890'));
      expect(found.id).toBe('12345');

      // Update link
      repository.update.mockResolvedValue({
        ...mockLinkEntity,
        title: 'Updated',
      });
      const updated = await service.update(
        BigInt('12345'),
        { title: 'Updated' },
        BigInt('67890')
      );
      expect(updated.title).toBe('Updated');

      // Delete link
      repository.softDelete.mockResolvedValue();
      const deleted = await service.remove(BigInt('12345'), BigInt('67890'));
      expect(deleted.message).toBe('Link deleted successfully');
    });

    it('should enforce ownership across all operations', async () => {
      const wrongUserId = BigInt('99999');
      repository.findById.mockResolvedValue(mockLinkEntity);

      await expect(
        service.findOne(BigInt('12345'), wrongUserId)
      ).rejects.toThrow(OwnershipRequiredException);

      await expect(
        service.update(BigInt('12345'), { title: 'Test' }, wrongUserId)
      ).rejects.toThrow(OwnershipRequiredException);

      await expect(
        service.remove(BigInt('12345'), wrongUserId)
      ).rejects.toThrow(OwnershipRequiredException);

      await expect(
        service.getStats(BigInt('12345'), wrongUserId)
      ).rejects.toThrow(OwnershipRequiredException);
    });

    it('should handle custom alias creation flow', async () => {
      // Check alias available
      repository.findByShortCode.mockResolvedValueOnce(null);

      // Create with custom alias
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      repository.create.mockResolvedValue({
        ...mockLinkEntity,
        shortCode: 'my-link',
      });

      const result = await service.create(
        {
          longUrl: 'https://example.com',
          customAlias: 'my-link',
        },
        BigInt('67890')
      );

      expect(result.shortCode).toBe('my-link');
      expect(base62.encode).not.toHaveBeenCalled();
    });

    it('should maintain cache consistency on updates', async () => {
      repository.findById.mockResolvedValue(mockLinkEntity);
      repository.update.mockResolvedValue(mockLinkEntity);

      await service.update(
        BigInt('12345'),
        { title: 'Updated' },
        BigInt('67890')
      );

      expect(cache.delete).toHaveBeenCalledWith('link:abc123');
      expect(cache.delete).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error handling', () => {
    it('should propagate repository errors', async () => {
      const repositoryError = new Error('Database error');
      repository.create.mockRejectedValue(repositoryError);

      snowflake.generateId.mockReturnValue(BigInt('12345'));
      base62.encode.mockReturnValue('abc123');

      await expect(
        service.create({ longUrl: 'https://example.com' }, BigInt('67890'))
      ).rejects.toThrow('Database error');
    });

    it('should handle Snowflake ID generation errors', async () => {
      const snowflakeError = new Error('ID generation failed');
      snowflake.generateId.mockImplementation(() => {
        throw snowflakeError;
      });

      await expect(
        service.create({ longUrl: 'https://example.com' }, BigInt('67890'))
      ).rejects.toThrow('ID generation failed');
    });

    it('should validate URLs before any operations', async () => {
      await expect(
        service.create({ longUrl: 'invalid-url' }, BigInt('67890'))
      ).rejects.toThrow(InvalidUrlException);

      expect(snowflake.generateId).not.toHaveBeenCalled();
      expect(repository.create).not.toHaveBeenCalled();
    });
  });
});
