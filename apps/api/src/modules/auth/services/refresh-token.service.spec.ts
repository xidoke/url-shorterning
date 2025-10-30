/**
 * Unit tests for RefreshTokenService
 * Tests refresh token creation, validation, rotation, and reuse detection
 */

import { Test, type TestingModule } from "@nestjs/testing";
import type { PrismaClient } from "@prisma/client";
import {
	InsufficientPermissionsException,
	InvalidCredentialsException,
} from "@xidoke/api-standards";
import type { UserTier } from "@xidoke/types";
import * as bcrypt from "bcrypt";
import { type DeepMockProxy, mockDeep, mockReset } from "jest-mock-extended";
import { PrismaService } from "../../../infrastructure/database/prisma.service";
import { RefreshTokenService } from "./refresh-token.service";

describe("RefreshTokenService", () => {
	let service: RefreshTokenService;
	let prismaMock: DeepMockProxy<PrismaClient>;

	beforeEach(async () => {
		prismaMock = mockDeep<PrismaClient>();
		mockReset(prismaMock);

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				RefreshTokenService,
				{
					provide: PrismaService,
					useValue: prismaMock,
				},
			],
		}).compile();

		service = module.get<RefreshTokenService>(RefreshTokenService);
	});

	describe("create", () => {
		it("should create refresh token and return plain text token", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";
			const deviceInfo = "Mozilla/5.0";
			const ipAddress = "192.168.1.1";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "hashed-token",
				userId,
				expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
				deviceInfo,
				ipAddress,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			const token = await service.create(userId, tier, deviceInfo, ipAddress);

			expect(token).toBeDefined();
			expect(typeof token).toBe("string");
			expect(token.length).toBeGreaterThan(0);
			expect(prismaMock.refreshToken.create).toHaveBeenCalled();
		});

		it("should hash token before storing", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "hashed-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			const plainToken = await service.create(userId, tier);

			expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
				data: expect.objectContaining({
					token: expect.any(String),
					userId,
				}),
			});

			const createCall = (prismaMock.refreshToken.create as jest.Mock).mock
				.calls[0][0];
			const storedToken = createCall.data.token;

			// Verify stored token is different from plain token (hashed)
			expect(storedToken).not.toBe(plainToken);
		});

		it("should set expiration to 7 days for FREE tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockImplementation((args) => {
				const { expiresAt } = args.data;
				const expectedExpiration = Date.now() + 7 * 24 * 60 * 60 * 1000;
				const timeDiff = Math.abs(
					(expiresAt as Date).getTime() - expectedExpiration,
				);
				expect(timeDiff).toBeLessThan(1000); // Within 1 second

				return Promise.resolve({
					id: BigInt("1"),
					token: "hashed-token",
					userId,
					expiresAt: expiresAt as Date,
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
				}) as any;
			});

			await service.create(userId, tier);
		});

		it("should set expiration to 30 days for PAID tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "PAID";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockImplementation((args) => {
				const { expiresAt } = args.data;
				const expectedExpiration = Date.now() + 30 * 24 * 60 * 60 * 1000;
				const timeDiff = Math.abs(
					(expiresAt as Date).getTime() - expectedExpiration,
				);
				expect(timeDiff).toBeLessThan(1000);

				return Promise.resolve({
					id: BigInt("1"),
					token: "hashed-token",
					userId,
					expiresAt: expiresAt as Date,
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
				}) as any;
			});

			await service.create(userId, tier);
		});

		it("should set expiration to 90 days for ENTERPRISE tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "ENTERPRISE";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockImplementation((args) => {
				const { expiresAt } = args.data;
				const expectedExpiration = Date.now() + 90 * 24 * 60 * 60 * 1000;
				const timeDiff = Math.abs(
					(expiresAt as Date).getTime() - expectedExpiration,
				);
				expect(timeDiff).toBeLessThan(1000);

				return Promise.resolve({
					id: BigInt("1"),
					token: "hashed-token",
					userId,
					expiresAt: expiresAt as Date,
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
				}) as any;
			});

			await service.create(userId, tier);
		});

		it("should store device info and IP address", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";
			const deviceInfo = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
			const ipAddress = "192.168.1.100";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "hashed-token",
				userId,
				expiresAt: new Date(),
				deviceInfo,
				ipAddress,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.create(userId, tier, deviceInfo, ipAddress);

			expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
				data: expect.objectContaining({
					deviceInfo,
					ipAddress,
				}),
			});
		});

		it("should enforce session limit of 1 for FREE tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";

			// Already has 1 active session
			prismaMock.refreshToken.count.mockResolvedValue(1);
			prismaMock.refreshToken.findFirst.mockResolvedValue({
				id: BigInt("999"),
				token: "old-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(Date.now() - 10000),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);
			prismaMock.refreshToken.update.mockResolvedValue({
				id: BigInt("999"),
				token: "old-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: new Date(),
				replacedBy: null,
			} as any);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "new-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.create(userId, tier);

			// Should revoke oldest session
			expect(prismaMock.refreshToken.update).toHaveBeenCalledWith({
				where: { id: BigInt("999") },
				data: { revokedAt: expect.any(Date) },
			});
		});

		it("should enforce session limit of 3 for PAID tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "PAID";

			// Already has 3 active sessions
			prismaMock.refreshToken.count.mockResolvedValue(3);
			prismaMock.refreshToken.findFirst.mockResolvedValue({
				id: BigInt("999"),
				token: "old-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(Date.now() - 10000),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);
			prismaMock.refreshToken.update.mockResolvedValue({
				id: BigInt("999"),
				token: "old-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: new Date(),
				replacedBy: null,
			} as any);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "new-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.create(userId, tier);

			expect(prismaMock.refreshToken.update).toHaveBeenCalled();
		});

		it("should enforce session limit of 10 for ENTERPRISE tier", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "ENTERPRISE";

			// Has 9 sessions, should not revoke
			prismaMock.refreshToken.count.mockResolvedValue(9);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "new-token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.create(userId, tier);

			expect(prismaMock.refreshToken.update).not.toHaveBeenCalled();
		});
	});

	describe("validate", () => {
		it("should return user info for valid token", async () => {
			const plainToken = "plain-text-token";
			const hashedToken = await bcrypt.hash(plainToken, 10);
			const userId = BigInt("12345");
			const tier: UserTier = "PAID";

			prismaMock.refreshToken.findMany.mockResolvedValue([
				{
					id: BigInt("1"),
					token: hashedToken,
					userId,
					expiresAt: new Date(Date.now() + 10000),
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
					user: { id: userId, tier },
				} as any,
			]);
			prismaMock.refreshToken.update.mockResolvedValue({} as any);

			const result = await service.validate(plainToken);

			expect(result).toEqual({ userId, tier });
			expect(prismaMock.refreshToken.update).toHaveBeenCalledWith({
				where: { id: BigInt("1") },
				data: { lastUsedAt: expect.any(Date) },
			});
		});

		it("should return null for invalid token", async () => {
			const invalidToken = "invalid-token";

			prismaMock.refreshToken.findMany.mockResolvedValue([
				{
					id: BigInt("1"),
					token: await bcrypt.hash("different-token", 10),
					userId: BigInt("12345"),
					expiresAt: new Date(Date.now() + 10000),
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
					user: { id: BigInt("12345"), tier: "FREE" },
				} as any,
			]);

			const result = await service.validate(invalidToken);

			expect(result).toBeNull();
		});

		it("should return null for expired token", async () => {
			const plainToken = "plain-text-token";

			// Expired tokens are filtered out by the query (expiresAt > now)
			// So findMany should return empty array
			prismaMock.refreshToken.findMany.mockResolvedValue([]);

			const result = await service.validate(plainToken);

			expect(result).toBeNull();
		});

		it("should return null for revoked token", async () => {
			const plainToken = "plain-text-token";

			prismaMock.refreshToken.findMany.mockResolvedValue([]);

			const result = await service.validate(plainToken);

			expect(result).toBeNull();
		});

		it("should update lastUsedAt timestamp", async () => {
			const plainToken = "plain-text-token";
			const hashedToken = await bcrypt.hash(plainToken, 10);
			const tokenId = BigInt("1");

			prismaMock.refreshToken.findMany.mockResolvedValue([
				{
					id: tokenId,
					token: hashedToken,
					userId: BigInt("12345"),
					expiresAt: new Date(Date.now() + 10000),
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
					user: { id: BigInt("12345"), tier: "FREE" },
				} as any,
			]);
			prismaMock.refreshToken.update.mockResolvedValue({} as any);

			await service.validate(plainToken);

			expect(prismaMock.refreshToken.update).toHaveBeenCalledWith({
				where: { id: tokenId },
				data: { lastUsedAt: expect.any(Date) },
			});
		});
	});

	describe("rotate", () => {
		it("should create new token and revoke old token", async () => {
			const oldPlainToken = "old-plain-token";
			const oldHashedToken = await bcrypt.hash(oldPlainToken, 10);
			const userId = BigInt("12345");
			const tier: UserTier = "PAID";

			const oldTokenWithUser = {
				id: BigInt("1"),
				token: oldHashedToken,
				userId,
				expiresAt: new Date(Date.now() + 10000),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
				user: { id: userId, tier },
			};

			const oldTokenWithoutUser = {
				id: BigInt("1"),
				token: oldHashedToken,
				userId,
				expiresAt: new Date(Date.now() + 10000),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			};

			// Mock findMany for: 1) validate, 2) findTokenByPlainText (old), 3) findTokenByPlainText (new)
			const findManyCalls = [
				[oldTokenWithUser as any], // For validate
				[oldTokenWithoutUser as any], // For findTokenByPlainText (old token)
				[
					{
						id: BigInt("2"),
						token: "new-hashed-token",
						userId,
						expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
						deviceInfo: null,
						ipAddress: null,
						createdAt: new Date(),
						lastUsedAt: null,
						revokedAt: null,
						replacedBy: null,
					} as any,
				], // For findTokenByPlainText (new token)
			];

			prismaMock.refreshToken.findMany.mockImplementation(
				() => Promise.resolve(findManyCalls.shift() || []) as any,
			);

			// Mock update for lastUsedAt during validate
			prismaMock.refreshToken.update.mockResolvedValue({} as any);

			// Mock count and create for new token
			prismaMock.refreshToken.count.mockResolvedValue(0);
			const newHashedToken = "new-hashed-token";
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("2"),
				token: newHashedToken,
				userId,
				expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			const newToken = await service.rotate(oldPlainToken);

			expect(newToken).toBeDefined();
			expect(prismaMock.refreshToken.update).toHaveBeenCalled();
		});

		it("should throw error for invalid old token", async () => {
			const invalidToken = "invalid-token";

			prismaMock.refreshToken.findMany.mockResolvedValue([]);

			await expect(service.rotate(invalidToken)).rejects.toThrow(
				InvalidCredentialsException,
			);
		});

		it("should detect token reuse and revoke all user tokens", async () => {
			const reuseToken = "reused-token";
			const hashedToken = await bcrypt.hash(reuseToken, 10);
			const userId = BigInt("12345");

			// Simulate concurrent rotation: token appears valid during validate(),
			// but is revoked by the time findTokenByPlainText() is called
			const validToken = {
				id: BigInt("1"),
				token: hashedToken,
				userId,
				expiresAt: new Date(Date.now() + 10000),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null, // Valid during validate
				replacedBy: null,
			};

			const revokedToken = {
				...validToken,
				revokedAt: new Date(), // Revoked by the time findTokenByPlainText is called
			};

			// Mock findMany calls using mockResolvedValueOnce:
			// 1st call: validate() - returns valid token with user info
			// 2nd call: findTokenByPlainText() - returns the now-revoked token (concurrent modification)
			(prismaMock.refreshToken.findMany as any)
				.mockResolvedValueOnce([
					{ ...validToken, user: { id: userId, tier: "FREE" } },
				])
				.mockResolvedValueOnce([revokedToken]);

			prismaMock.refreshToken.update.mockResolvedValue({} as any);
			prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 5 });

			// Call rotate and check error
			try {
				await service.rotate(reuseToken);
				fail("Expected InsufficientPermissionsException to be thrown");
			} catch (error: any) {
				expect(error).toBeInstanceOf(InsufficientPermissionsException);
				expect(error.message).toMatch(/Token reuse detected/);
			}

			expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
				where: { userId, revokedAt: null },
				data: { revokedAt: expect.any(Date) },
			});
		});

		it("should preserve device info on rotation", async () => {
			const oldPlainToken = "old-token";
			const oldHashedToken = await bcrypt.hash(oldPlainToken, 10);
			const userId = BigInt("12345");
			const tier: UserTier = "PAID";
			const deviceInfo = "Mozilla/5.0";
			const ipAddress = "192.168.1.1";

			prismaMock.refreshToken.findMany.mockResolvedValue([
				{
					id: BigInt("1"),
					token: oldHashedToken,
					userId,
					expiresAt: new Date(Date.now() + 10000),
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
					user: { id: userId, tier },
				} as any,
			]);
			prismaMock.refreshToken.update.mockResolvedValue({} as any);
			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("2"),
				token: "new-token",
				userId,
				expiresAt: new Date(),
				deviceInfo,
				ipAddress,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.rotate(oldPlainToken, deviceInfo, ipAddress);

			expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
				data: expect.objectContaining({
					deviceInfo,
					ipAddress,
				}),
			});
		});
	});

	describe("revoke", () => {
		it("should revoke specific token", async () => {
			const plainToken = "token-to-revoke";
			const hashedToken = await bcrypt.hash(plainToken, 10);
			const tokenId = BigInt("1");

			prismaMock.refreshToken.findMany.mockResolvedValue([
				{
					id: tokenId,
					token: hashedToken,
					userId: BigInt("12345"),
					expiresAt: new Date(),
					deviceInfo: null,
					ipAddress: null,
					createdAt: new Date(),
					lastUsedAt: null,
					revokedAt: null,
					replacedBy: null,
				} as any,
			]);
			prismaMock.refreshToken.update.mockResolvedValue({} as any);

			await service.revoke(plainToken);

			expect(prismaMock.refreshToken.update).toHaveBeenCalledWith({
				where: { id: tokenId },
				data: { revokedAt: expect.any(Date) },
			});
		});

		it("should handle revoking non-existent token", async () => {
			const nonExistentToken = "non-existent";

			prismaMock.refreshToken.findMany.mockResolvedValue([]);

			await expect(service.revoke(nonExistentToken)).resolves.not.toThrow();
		});
	});

	describe("revokeAllUserTokens", () => {
		it("should revoke all active tokens for user", async () => {
			const userId = BigInt("12345");

			prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 3 });

			await service.revokeAllUserTokens(userId);

			expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
				where: { userId, revokedAt: null },
				data: { revokedAt: expect.any(Date) },
			});
		});

		it("should only revoke non-revoked tokens", async () => {
			const userId = BigInt("12345");

			prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 2 });

			await service.revokeAllUserTokens(userId);

			expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
				where: expect.objectContaining({ revokedAt: null }),
				data: expect.any(Object),
			});
		});
	});

	describe("Edge cases", () => {
		it("should handle very large user IDs", async () => {
			const userId = BigInt("9007199254740991");
			const tier: UserTier = "FREE";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			const token = await service.create(userId, tier);
			expect(token).toBeDefined();
		});

		it("should handle missing device info and IP address", async () => {
			const userId = BigInt("12345");
			const tier: UserTier = "FREE";

			prismaMock.refreshToken.count.mockResolvedValue(0);
			prismaMock.refreshToken.create.mockResolvedValue({
				id: BigInt("1"),
				token: "token",
				userId,
				expiresAt: new Date(),
				deviceInfo: null,
				ipAddress: null,
				createdAt: new Date(),
				lastUsedAt: null,
				revokedAt: null,
				replacedBy: null,
			} as any);

			await service.create(userId, tier);

			expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
				data: expect.objectContaining({
					deviceInfo: undefined,
					ipAddress: undefined,
				}),
			});
		});

		it("should handle empty token list during validation", async () => {
			prismaMock.refreshToken.findMany.mockResolvedValue([]);

			const result = await service.validate("any-token");
			expect(result).toBeNull();
		});
	});
});
