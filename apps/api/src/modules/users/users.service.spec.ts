/**
 * Unit tests for UsersService
 * Tests user business logic and data operations
 */

import { Test, type TestingModule } from '@nestjs/testing';
import { UserNotFoundException } from '@xidoke/api-standards';
import type { User } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SnowflakeService } from '../../infrastructure/id-generator/snowflake.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: jest.Mocked<PrismaService>;
  let snowflake: jest.Mocked<SnowflakeService>;

  const mockUser: User = {
    id: BigInt('12345'),
    email: 'test@example.com',
    name: 'Test User',
    passwordHash: 'hashed_password',
    tier: 'FREE',
    emailVerified: false,
    lastLoginAt: null,
    passwordChangedAt: null,
    mfaEnabled: false,
    mfaSecret: null,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-01T00:00:00Z'),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const mockSnowflakeService = {
      generateId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: SnowflakeService,
          useValue: mockSnowflakeService,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get(PrismaService) as jest.Mocked<PrismaService>;
    snowflake = module.get(SnowflakeService) as jest.Mocked<SnowflakeService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findById(BigInt('12345'));

      expect(result).toEqual({
        id: '12345',
        email: 'test@example.com',
        name: 'Test User',
        tier: 'FREE',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt('12345') },
        select: {
          id: true,
          email: true,
          name: true,
          tier: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });

    it('should throw UserNotFoundException when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById(BigInt('99999'))).rejects.toThrow(
        UserNotFoundException
      );
      await expect(service.findById(BigInt('99999'))).rejects.toThrow(
        'The user was not found'
      );
    });

    it('should include userId in error context', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      try {
        await service.findById(BigInt('99999'));
        fail('Should have thrown UserNotFoundException');
      } catch (error) {
        expect(error).toBeInstanceOf(UserNotFoundException);
        const context = (error as UserNotFoundException).getContext();
        expect(context?.user_id).toBe('99999');
      }
    });

    it('should convert BigInt ID to string in response', async () => {
      const largeId = BigInt('9007199254740991');
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        id: largeId,
      });

      const result = await service.findById(largeId);

      expect(result.id).toBe('9007199254740991');
      expect(typeof result.id).toBe('string');
    });

    it('should format dates as ISO strings', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findById(BigInt('12345'));

      expect(result.createdAt).toBe('2024-01-01T00:00:00.000Z');
      expect(result.updatedAt).toBe('2024-01-01T00:00:00.000Z');
      expect(typeof result.createdAt).toBe('string');
      expect(typeof result.updatedAt).toBe('string');
    });

    it('should handle different user tiers', async () => {
      const tiers: Array<'FREE' | 'PAID' | 'ENTERPRISE'> = [
        'FREE',
        'PAID',
        'ENTERPRISE',
      ];

      for (const tier of tiers) {
        prisma.user.findUnique.mockResolvedValue({
          ...mockUser,
          tier,
        });

        const result = await service.findById(BigInt('12345'));
        expect(result.tier).toBe(tier);
      }
    });

    it('should exclude sensitive fields from response', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findById(BigInt('12345'));

      expect(result).not.toHaveProperty('passwordHash');
      expect(Object.keys(result)).toEqual([
        'id',
        'email',
        'name',
        'tier',
        'createdAt',
        'updatedAt',
      ]);
    });

    it('should handle users without names', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        name: null,
      });

      const result = await service.findById(BigInt('12345'));

      expect(result.name).toBeNull();
    });

    it('should call Prisma with correct select fields', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      await service.findById(BigInt('12345'));

      const call = (prisma.user.findUnique as jest.Mock).mock.calls[0][0];
      expect(call.select).toEqual({
        id: true,
        email: true,
        name: true,
        tier: true,
        createdAt: true,
        updatedAt: true,
      });
      expect(call.select).not.toHaveProperty('passwordHash');
    });
  });

  describe('findByEmail', () => {
    it('should return user when found by email', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@example.com');

      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
    });

    it('should return null when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await service.findByEmail('nonexistent@example.com');

      expect(result).toBeNull();
    });

    it('should be case-sensitive for email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await service.findByEmail('TEST@EXAMPLE.COM');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'TEST@EXAMPLE.COM' },
      });
    });

    it('should return full user object including passwordHash', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@example.com');

      expect(result?.passwordHash).toBe('hashed_password');
      expect(result).toHaveProperty('passwordHash');
    });

    it('should handle special characters in email', async () => {
      const specialEmail = 'user+test@example.com';
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        email: specialEmail,
      });

      const result = await service.findByEmail(specialEmail);

      expect(result?.email).toBe(specialEmail);
    });

    it('should handle long email addresses', async () => {
      const longEmail = 'a'.repeat(100) + '@example.com';
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        email: longEmail,
      });

      const result = await service.findByEmail(longEmail);

      expect(result?.email).toBe(longEmail);
    });
  });

  describe('create', () => {
    const createData = {
      email: 'new@example.com',
      passwordHash: 'hashed_new_password',
      name: 'New User',
    };

    it('should create user with all fields', async () => {
      const generatedId = BigInt('67890');
      snowflake.generateId.mockReturnValue(generatedId);
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        id: generatedId,
        email: createData.email,
        passwordHash: createData.passwordHash,
        name: createData.name,
      });

      const result = await service.create(createData);

      expect(snowflake.generateId).toHaveBeenCalled();
      expect(result.id).toBe(generatedId);
      expect(result.email).toBe(createData.email);
      expect(result.passwordHash).toBe(createData.passwordHash);
      expect(result.name).toBe(createData.name);

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          id: generatedId,
          ...createData,
        },
      });
    });

    it('should create user without name (optional)', async () => {
      const dataWithoutName = {
        email: 'new@example.com',
        passwordHash: 'hashed_password',
      };
      const generatedId = BigInt('67890');
      snowflake.generateId.mockReturnValue(generatedId);

      prisma.user.create.mockResolvedValue({
        ...mockUser,
        id: generatedId,
        email: dataWithoutName.email,
        passwordHash: dataWithoutName.passwordHash,
        name: null,
      });

      const result = await service.create(dataWithoutName);

      expect(result.email).toBe(dataWithoutName.email);
      expect(result.name).toBeNull();
    });

    it('should return user with generated ID', async () => {
      const generatedId = BigInt('67890');
      snowflake.generateId.mockReturnValue(generatedId);
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        id: generatedId,
        email: createData.email,
      });

      const result = await service.create(createData);

      expect(snowflake.generateId).toHaveBeenCalled();
      expect(result.id).toBe(generatedId);
    });

    it('should return user with timestamps', async () => {
      const now = new Date();
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        email: createData.email,
        createdAt: now,
        updatedAt: now,
      });

      const result = await service.create(createData);

      expect(result.createdAt).toBe(now);
      expect(result.updatedAt).toBe(now);
    });

    it('should create user with default FREE tier', async () => {
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        email: createData.email,
        tier: 'FREE',
      });

      const result = await service.create(createData);

      expect(result.tier).toBe('FREE');
    });

    it('should handle long names', async () => {
      const longName = 'A'.repeat(255);
      snowflake.generateId.mockReturnValue(BigInt('12345'));
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        name: longName,
      });

      const result = await service.create({
        ...createData,
        name: longName,
      });

      expect(result.name).toBe(longName);
    });

    it('should pass data with generated ID to Prisma', async () => {
      const generatedId = BigInt('99999');
      snowflake.generateId.mockReturnValue(generatedId);
      prisma.user.create.mockResolvedValue(mockUser);

      await service.create(createData);

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          id: generatedId,
          ...createData,
        },
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle very large user IDs', async () => {
      const veryLargeId = BigInt('9'.repeat(18));
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        id: veryLargeId,
      });

      const result = await service.findById(veryLargeId);

      expect(result.id).toBe(veryLargeId.toString());
    });

    it('should handle unicode characters in name', async () => {
      const unicodeName = '测试用户 👤';
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        name: unicodeName,
      });

      const result = await service.findById(BigInt('12345'));

      expect(result.name).toBe(unicodeName);
    });

    it('should handle emails with multiple special characters', async () => {
      const complexEmail = 'user+tag.name@sub.example.co.uk';
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        email: complexEmail,
      });

      const result = await service.findByEmail(complexEmail);

      expect(result?.email).toBe(complexEmail);
    });

    it('should preserve timezone information in dates', async () => {
      const specificDate = new Date('2024-12-25T15:30:00.123Z');
      prisma.user.findUnique.mockResolvedValue({
        ...mockUser,
        createdAt: specificDate,
        updatedAt: specificDate,
      });

      const result = await service.findById(BigInt('12345'));

      expect(result.createdAt).toBe('2024-12-25T15:30:00.123Z');
      expect(result.updatedAt).toBe('2024-12-25T15:30:00.123Z');
    });
  });

  describe('Error handling', () => {
    it('should propagate Prisma errors for findById', async () => {
      const prismaError = new Error('Database connection failed');
      prisma.user.findUnique.mockRejectedValue(prismaError);

      await expect(service.findById(BigInt('12345'))).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should propagate Prisma errors for findByEmail', async () => {
      const prismaError = new Error('Database query failed');
      prisma.user.findUnique.mockRejectedValue(prismaError);

      await expect(
        service.findByEmail('test@example.com')
      ).rejects.toThrow('Database query failed');
    });

    it('should propagate Prisma errors for create', async () => {
      const prismaError = new Error('Unique constraint violation');
      prisma.user.create.mockRejectedValue(prismaError);

      await expect(
        service.create({
          email: 'test@example.com',
          passwordHash: 'hash',
        })
      ).rejects.toThrow('Unique constraint violation');
    });
  });

  describe('Integration scenarios', () => {
    it('should support user registration flow', async () => {
      // Check if email exists
      prisma.user.findUnique.mockResolvedValueOnce(null);

      const emailExists = await service.findByEmail('new@example.com');
      expect(emailExists).toBeNull();

      // Create user
      prisma.user.create.mockResolvedValue({
        ...mockUser,
        email: 'new@example.com',
      });

      const newUser = await service.create({
        email: 'new@example.com',
        passwordHash: 'hashed',
        name: 'New User',
      });

      expect(newUser.email).toBe('new@example.com');
    });

    it('should support user login flow', async () => {
      // Find user by email for login
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const user = await service.findByEmail('test@example.com');

      expect(user).not.toBeNull();
      expect(user?.passwordHash).toBeDefined();
    });

    it('should support profile retrieval', async () => {
      // Get user profile by ID
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const profile = await service.findById(BigInt('12345'));

      expect(profile.email).toBe('test@example.com');
      expect(profile).not.toHaveProperty('passwordHash');
    });
  });
});
