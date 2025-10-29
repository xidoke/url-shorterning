import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import {
	InsufficientPermissionsException,
	InvalidCredentialsException,
} from "@xidoke/api-standards";
import type { UserTier } from "@xidoke/types";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../../../infrastructure/database/prisma.service";

/**
 * Refresh Token Service
 * Handles refresh token creation, validation, rotation, and revocation
 * Uses bcrypt hashing for security and implements token rotation with reuse detection
 */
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
		tier: UserTier,
		deviceInfo?: string,
		ipAddress?: string,
	): Promise<string> {
		// Generate secure random token
		const token = randomBytes(32).toString("base64url");

		// Hash token before storing
		const tokenHash = await bcrypt.hash(token, 10);

		// Determine expiration based on tier
		const expirationDays = this.getExpirationDays(tier);
		const expiresAt = new Date(
			Date.now() + expirationDays * 24 * 60 * 60 * 1000,
		);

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
	 * @returns User ID and tier if valid, null otherwise
	 */
	async validate(
		token: string,
	): Promise<{ userId: bigint; tier: UserTier } | null> {
		// Find all non-revoked, non-expired tokens
		const tokens = await this.prisma.refreshToken.findMany({
			where: {
				revokedAt: null,
				expiresAt: { gt: new Date() },
			},
			include: {
				user: { select: { id: true, tier: true } },
			},
		});

		// Compare token with each hash (need to hash-compare since we can't query by hash)
		for (const record of tokens) {
			const isMatch = await bcrypt.compare(token, record.token);
			if (isMatch) {
				// Update last used timestamp
				await this.prisma.refreshToken.update({
					where: { id: record.id },
					data: { lastUsedAt: new Date() },
				});

				return {
					userId: record.user.id,
					tier: record.user.tier as UserTier,
				};
			}
		}

		return null; // Token not found or invalid
	}

	/**
	 * Rotate refresh token (revoke old, issue new)
	 * Implements token reuse detection for security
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
			throw new InvalidCredentialsException("Invalid refresh token");
		}

		// Find the old token record
		const oldTokenRecord = await this.findTokenByPlainText(oldToken);
		if (!oldTokenRecord) {
			throw new InvalidCredentialsException("Token not found");
		}

		// Check for token reuse (security breach detection)
		if (oldTokenRecord.revokedAt) {
			// Token was already revoked but is being reused → stolen token
			await this.revokeAllUserTokens(validation.userId);
			throw new InsufficientPermissionsException(
				"Token reuse detected. All sessions revoked for security.",
			);
		}

		// Create new token
		const newToken = await this.create(
			validation.userId,
			validation.tier,
			deviceInfo,
			ipAddress,
		);

		// Get new token ID
		const newTokenRecord = await this.findTokenByPlainText(newToken);

		// Revoke old token and link to new one
		await this.prisma.refreshToken.update({
			where: { id: oldTokenRecord.id },
			data: {
				revokedAt: new Date(),
				replacedBy: newTokenRecord?.id,
			},
		});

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
	private getExpirationDays(tier: UserTier): number {
		switch (tier) {
			case "FREE":
				return 7;
			case "PAID":
				return 30;
			case "ENTERPRISE":
				return 90;
			default:
				return 7;
		}
	}

	/**
	 * Enforce session limits per tier
	 * FREE: 1 device, PAID: 3 devices, ENTERPRISE: 10 devices
	 */
	private async enforceSessionLimits(
		userId: bigint,
		tier: UserTier,
	): Promise<void> {
		const limits: Record<UserTier, number> = {
			FREE: 1,
			PAID: 3,
			ENTERPRISE: 10,
		};
		const limit = limits[tier];

		// Count active sessions
		const activeSessions = await this.prisma.refreshToken.count({
			where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
		});

		// If at limit, revoke oldest session
		if (activeSessions >= limit) {
			const oldest = await this.prisma.refreshToken.findFirst({
				where: { userId, revokedAt: null },
				orderBy: { createdAt: "asc" },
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
		const tokens = await this.prisma.refreshToken.findMany();

		for (const record of tokens) {
			const isMatch = await bcrypt.compare(token, record.token);
			if (isMatch) return record;
		}

		return null;
	}
}
