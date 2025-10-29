import {
	Body,
	Controller,
	Headers,
	HttpCode,
	HttpStatus,
	Ip,
	Post,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBadRequestResponse,
	ApiBearerAuth,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiForbiddenResponse,
	ApiHeader,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiTooManyRequestsResponse,
	ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { ResponseBuilder } from "@xidoke/api-standards";
import { AuthGuard, CurrentUser, Public } from "@xidoke/auth";
import { RateLimit } from "@xidoke/rate-limit";
import {
	AuthResponse,
	ErrorResponse,
} from "../../infrastructure/api-docs/types/response-types";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";

/**
 * Authentication Controller
 * Handles user registration, login, token refresh, and logout endpoints
 */
@ApiTags("Authentication")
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
	@RateLimit({ limit: 3, windowMs: 3600000 }) // 3 registrations per hour per IP
	@Post("register")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		summary: "Register a new user",
		description:
			"Creates a new user account with email and password. Returns user info and JWT tokens. Rate limited to 3 attempts per hour per IP.",
	})
	@ApiCreatedResponse({
		description: "User successfully registered",
		type: AuthResponse,
	})
	@ApiBadRequestResponse({
		description:
			"Validation failed (invalid email format, weak password, etc.)",
		type: ErrorResponse,
	})
	@ApiConflictResponse({
		description: "Email already exists",
		type: ErrorResponse,
	})
	@ApiTooManyRequestsResponse({
		description: "Rate limit exceeded (3 per hour)",
		type: ErrorResponse,
	})
	@ApiHeader({
		name: "user-agent",
		description: "Browser user agent (automatically sent by browser)",
		required: false,
		schema: { type: "string", default: "swagger-ui" },
	})
	async register(
		@Body() dto: RegisterDto,
		@Headers("user-agent") userAgent: string,
		@Ip() ipAddress: string,
	) {
		const result = await this.authService.register(dto, userAgent, ipAddress);
		return ResponseBuilder.success(result);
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
	@RateLimit({ limit: 5, windowMs: 900000 }) // 5 login attempts per 15 minutes
	@Post("login")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: "Login with email and password",
		description:
			"Authenticates user and returns JWT tokens. Rate limited to 5 attempts per 15 minutes per IP.",
	})
	@ApiOkResponse({
		description: "Successfully authenticated",
		type: AuthResponse,
	})
	@ApiUnauthorizedResponse({
		description: "Invalid email or password",
		type: ErrorResponse,
	})
	@ApiTooManyRequestsResponse({
		description: "Rate limit exceeded (5 per 15 minutes)",
		type: ErrorResponse,
	})
	@ApiHeader({
		name: "user-agent",
		description: "Browser user agent (automatically sent by browser)",
		required: false,
		schema: { type: "string", default: "swagger-ui" },
	})
	async login(
		@Body() dto: LoginDto,
		@Headers("user-agent") userAgent: string,
		@Ip() ipAddress: string,
	) {
		const result = await this.authService.login(dto, userAgent, ipAddress);
		return ResponseBuilder.success(result);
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
	@RateLimit({ limit: 10, windowMs: 900000 }) // 10 refreshes per 15 minutes
	@Post("refresh")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: "Refresh access token",
		description:
			"Exchanges a refresh token for a new access token and refresh token. Implements token rotation for security. Rate limited to 10 per 15 minutes.",
	})
	@ApiOkResponse({
		description: "New tokens issued",
		schema: {
			type: "object",
			properties: {
				accessToken: {
					type: "string",
					example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
				},
				refreshToken: {
					type: "string",
					example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Invalid or expired refresh token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "Token reuse detected - all sessions revoked",
		type: ErrorResponse,
	})
	@ApiHeader({
		name: "user-agent",
		description: "Browser user agent (automatically sent by browser)",
		required: false,
		schema: { type: "string", default: "swagger-ui" },
	})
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
		return ResponseBuilder.success(result);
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
	@ApiBearerAuth("JWT-auth")
	@ApiOperation({
		summary: "Logout (revoke refresh token)",
		description:
			"Revokes the provided refresh token. Other active sessions remain valid.",
	})
	@ApiOkResponse({
		description: "Successfully logged out",
		schema: {
			type: "object",
			properties: {
				success: { type: "boolean", example: true },
				data: { type: "null", example: null },
				meta: {
					type: "object",
					properties: {
						timestamp: {
							type: "string",
							example: "2025-10-29T10:30:00.000Z",
						},
					},
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	async logout(@Body() dto: RefreshTokenDto) {
		await this.authService.logout(dto.refreshToken);
		return ResponseBuilder.success(null);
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
	@ApiBearerAuth("JWT-auth")
	@ApiOperation({
		summary: "Logout all sessions",
		description:
			"Revokes all refresh tokens for the authenticated user. Useful for security incidents.",
	})
	@ApiOkResponse({
		description: "All sessions revoked",
		schema: {
			type: "object",
			properties: {
				success: { type: "boolean", example: true },
				data: { type: "null", example: null },
				meta: {
					type: "object",
					properties: {
						timestamp: {
							type: "string",
							example: "2025-10-29T10:30:00.000Z",
						},
					},
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	async logoutAll(@CurrentUser() user: { id: bigint }) {
		await this.authService.logoutAll(user.id);
		return ResponseBuilder.success(null);
	}
}
