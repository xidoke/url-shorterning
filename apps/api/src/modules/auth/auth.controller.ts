import {
	Controller,
	Post,
	Body,
	UseGuards,
	Headers,
	Ip,
	HttpCode,
	HttpStatus,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { Public, AuthGuard, CurrentUser } from "@xidoke/auth";
import { RateLimit } from "@xidoke/rate-limit";
import { ResponseBuilder } from "@xidoke/api-standards";

/**
 * Authentication Controller
 * Handles user registration, login, token refresh, and logout endpoints
 */
@Controller("auth")
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	/**
	 * Register new user
	 * POST /api/v1/auth/register
	 *
	 * @example
	 * {
	 *   "email": "user@example.com",
	 *   "password": "SecurePass123!",
	 *   "name": "John Doe"
	 * }
	 */
	@Public()
	@RateLimit({ limit: 3, window: 3600 }) // 3 registrations per hour per IP
	@Post("register")
	@HttpCode(HttpStatus.CREATED)
	async register(
		@Body() dto: RegisterDto,
		@Headers("user-agent") userAgent: string,
		@Ip() ipAddress: string,
	) {
		const result = await this.authService.register(dto, userAgent, ipAddress);
		return ResponseBuilder.success(result, {
			message: "Account created successfully",
		});
	}

	/**
	 * Login user
	 * POST /api/v1/auth/login
	 *
	 * @example
	 * {
	 *   "email": "user@example.com",
	 *   "password": "SecurePass123!"
	 * }
	 */
	@Public()
	@RateLimit({ limit: 5, window: 900 }) // 5 login attempts per 15 minutes
	@Post("login")
	@HttpCode(HttpStatus.OK)
	async login(
		@Body() dto: LoginDto,
		@Headers("user-agent") userAgent: string,
		@Ip() ipAddress: string,
	) {
		const result = await this.authService.login(dto, userAgent, ipAddress);
		return ResponseBuilder.success(result, {
			message: "Login successful",
		});
	}

	/**
	 * Refresh access token
	 * POST /api/v1/auth/refresh
	 *
	 * Uses refresh token rotation for security:
	 * - Old refresh token is revoked
	 * - New refresh token is issued
	 * - Reuse detection: If revoked token is reused, all user sessions are revoked
	 *
	 * @example
	 * {
	 *   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
	 * }
	 */
	@Public()
	@RateLimit({ limit: 10, window: 900 }) // 10 refreshes per 15 minutes
	@Post("refresh")
	@HttpCode(HttpStatus.OK)
	async refresh(
		@Body() dto: RefreshTokenDto,
		@Headers("user-agent") userAgent: string,
		@Ip() ipAddress: string,
	) {
		const result = await this.authService.refresh(
			dto.refreshToken,
			userAgent,
			ipAddress,
		);
		return ResponseBuilder.success(result, {
			message: "Token refreshed successfully",
		});
	}

	/**
	 * Logout (revoke current refresh token)
	 * POST /api/v1/auth/logout
	 *
	 * Requires authentication via access token
	 *
	 * @example
	 * {
	 *   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
	 * }
	 */
	@UseGuards(AuthGuard)
	@Post("logout")
	@HttpCode(HttpStatus.OK)
	async logout(@Body() dto: RefreshTokenDto) {
		await this.authService.logout(dto.refreshToken);
		return ResponseBuilder.success(null, {
			message: "Logged out successfully",
		});
	}

	/**
	 * Logout from all devices
	 * POST /api/v1/auth/logout-all
	 *
	 * Revokes all refresh tokens for the current user
	 * Requires authentication via access token
	 */
	@UseGuards(AuthGuard)
	@Post("logout-all")
	@HttpCode(HttpStatus.OK)
	async logoutAll(@CurrentUser() user: { id: bigint }) {
		await this.authService.logoutAll(user.id);
		return ResponseBuilder.success(null, {
			message: "Logged out from all devices",
		});
	}
}
