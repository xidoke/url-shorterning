import { Injectable, Logger } from "@nestjs/common";
import {
	EmailAlreadyExistsException,
	InsufficientPermissionsException,
	InvalidCredentialsException,
} from "@xidoke/api-standards";
import { PasswordService, TokenService } from "@xidoke/auth";
import { PrismaService } from "../../infrastructure/database/prisma.service";
import { SnowflakeService } from "../../infrastructure/id-generator/snowflake.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";
import { RefreshTokenService } from "./services/refresh-token.service";

/**
 * Authentication Service
 * Handles user registration, login, token refresh, and logout
 */
@Injectable()
export class AuthService {
	private readonly logger = new Logger(AuthService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly snowflake: SnowflakeService,
		private readonly passwordService: PasswordService,
		private readonly refreshTokenService: RefreshTokenService,
		private readonly tokenService: TokenService,
	) {}

	/**
	 * Register new user
	 * @param dto Registration data
	 * @param deviceInfo User agent
	 * @param ipAddress Client IP
	 * @returns Access token, refresh token, and user data
	 */
	async register(dto: RegisterDto, deviceInfo?: string, ipAddress?: string) {
		// Validate password strength
		const validation = this.passwordService.validateStrength(dto.password);
		if (!validation.valid) {
			throw new InsufficientPermissionsException(
				`Password does not meet requirements: ${validation.errors.join(", ")}`,
			);
		}

		// Check if user exists
		const existingUser = await this.prisma.user.findUnique({
			where: { email: dto.email.toLowerCase() },
		});

		if (existingUser) {
			throw new EmailAlreadyExistsException(dto.email.toLowerCase());
		}

		// Hash password
		const passwordHash = await this.passwordService.hash(dto.password);

		// Generate Snowflake ID
		const userId = this.snowflake.generateId();

		// Create user
		const user = await this.prisma.user.create({
			data: {
				id: userId,
				email: dto.email.toLowerCase(),
				passwordHash,
				name: dto.name,
				tier: "FREE", // Default tier
				emailVerified: false, // TODO: Implement email verification in Sprint 4
			},
		});

		// Generate tokens
		const accessToken = this.tokenService.generateAccessToken(
			user.id,
			user.email,
			user.tier,
		);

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
	 * @param dto Login credentials
	 * @param deviceInfo User agent
	 * @param ipAddress Client IP
	 * @returns Access token, refresh token, and user data
	 */
	async login(dto: LoginDto, deviceInfo?: string, ipAddress?: string) {
		// Find user
		const user = await this.prisma.user.findUnique({
			where: { email: dto.email.toLowerCase() },
		});

		// Log attempt (for security monitoring)
		await this.logLoginAttempt(dto.email, ipAddress || "unknown", !!user);

		if (!user) {
			// Generic error to prevent email enumeration
			throw new InvalidCredentialsException("Invalid email or password");
		}

		// Verify password
		const isValid = await this.passwordService.compare(
			dto.password,
			user.passwordHash,
		);

		if (!isValid) {
			// Update failed attempt log
			await this.logLoginAttempt(dto.email, ipAddress || "unknown", false);
			throw new InvalidCredentialsException("Invalid email or password");
		}

		// Update last login timestamp
		await this.prisma.user.update({
			where: { id: user.id },
			data: { lastLoginAt: new Date() },
		});

		// Generate tokens
		const accessToken = this.tokenService.generateAccessToken(
			user.id,
			user.email,
			user.tier,
		);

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
	 * Refresh access token using refresh token
	 * @param oldRefreshToken Current refresh token
	 * @param deviceInfo User agent
	 * @param ipAddress Client IP
	 * @returns New access token and refresh token
	 */
	async refresh(
		oldRefreshToken: string,
		deviceInfo?: string,
		ipAddress?: string,
	) {
		// Rotate refresh token (validates old token, issues new one)
		const newRefreshToken = await this.refreshTokenService.rotate(
			oldRefreshToken,
			deviceInfo,
			ipAddress,
		);

		// Validate new token to get user info
		const validation = await this.refreshTokenService.validate(newRefreshToken);

		if (!validation) {
			throw new InvalidCredentialsException("Invalid refresh token");
		}

		// Get user data
		const user = await this.prisma.user.findUnique({
			where: { id: validation.userId },
		});

		if (!user) {
			throw new InvalidCredentialsException("Invalid refresh token");
		}

		// Generate new access token
		const accessToken = this.tokenService.generateAccessToken(
			user.id,
			user.email,
			user.tier,
		);

		return {
			accessToken,
			refreshToken: newRefreshToken,
		};
	}

	/**
	 * Logout (revoke refresh token)
	 * @param refreshToken Refresh token to revoke
	 */
	async logout(refreshToken: string): Promise<void> {
		await this.refreshTokenService.revoke(refreshToken);
	}

	/**
	 * Logout from all devices (revoke all refresh tokens)
	 * @param userId User ID
	 */
	async logoutAll(userId: bigint): Promise<void> {
		await this.refreshTokenService.revokeAllUserTokens(userId);
	}

	/**
	 * Log login attempt for security monitoring
	 * @param email User email
	 * @param ipAddress Client IP
	 * @param success Whether login was successful
	 */
	private async logLoginAttempt(
		email: string,
		ipAddress: string,
		success: boolean,
	): Promise<void> {
		try {
			await this.prisma.loginAttempt.create({
				data: {
					email: email.toLowerCase(),
					ipAddress,
					success,
					failureReason: success ? null : "invalid_credentials",
				},
			});
		} catch (error) {
			// Don't fail login if logging fails
			const errorMessage = error instanceof Error ? error.stack : String(error);
			this.logger.error("Failed to log login attempt", errorMessage);
			// Don't throw - login should succeed even if audit log fails
		}
	}
}
