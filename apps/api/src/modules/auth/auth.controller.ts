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
	 * Register a new user account
	 *
	 * Creates a new user with the provided credentials and returns access/refresh tokens.
	 * Limited to 3 registrations per hour per IP address.
	 *
	 * @param dto - User registration data (email, password, name)
	 * @param userAgent - Browser user agent string (automatically extracted from headers)
	 * @param ipAddress - Client IP address (automatically extracted from request)
	 * @returns Access token, refresh token, and user profile
	 * @throws {EmailAlreadyExistsException} If email is already registered
	 * @throws {ValidationFailedException} If password is too weak or email is invalid
	 * @throws {RateLimitExceededException} If registration limit exceeded (3/hour)
	 *
	 * @example
	 * ```typescript
	 * const result = await authController.register({
	 *   email: 'user@example.com',
	 *   password: 'SecurePass123!',
	 *   name: 'John Doe'
	 * }, 'Mozilla/5.0...', '192.168.1.1');
	 *
	 * // Result:
	 * // {
	 * //   success: true,
	 * //   data: {
	 * //     accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
	 * //     refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
	 * //     user: { id: '123', email: 'user@example.com', name: 'John Doe', tier: 'FREE' }
	 * //   }
	 * // }
	 * ```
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
	 * Login with email and password
	 *
	 * Authenticates user credentials and returns JWT access and refresh tokens.
	 * Implements rate limiting to prevent brute force attacks (5 attempts per 15 minutes per IP).
	 *
	 * @param dto - Login credentials (email and password)
	 * @param userAgent - Browser user agent string (automatically extracted from headers)
	 * @param ipAddress - Client IP address (automatically extracted from request)
	 * @returns Access token, refresh token, and user profile
	 * @throws {InvalidCredentialsException} If email or password is incorrect
	 * @throws {RateLimitExceededException} If login limit exceeded (5 per 15 minutes)
	 *
	 * @example
	 * ```typescript
	 * const result = await authController.login({
	 *   email: 'user@example.com',
	 *   password: 'SecurePass123!'
	 * }, 'Mozilla/5.0...', '192.168.1.1');
	 *
	 * // Result:
	 * // {
	 * //   success: true,
	 * //   data: {
	 * //     accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
	 * //     refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
	 * //     user: { id: '123', email: 'user@example.com', name: 'John Doe', tier: 'FREE' }
	 * //   }
	 * // }
	 * ```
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
	 * Refresh access token using refresh token
	 *
	 * Exchanges a refresh token for a new access token and refresh token.
	 * Implements refresh token rotation for enhanced security:
	 * - Old refresh token is revoked immediately
	 * - New refresh token is issued
	 * - Reuse detection: If a revoked token is reused, all user sessions are revoked
	 *
	 * Rate limited to 10 refreshes per 15 minutes per IP.
	 *
	 * @param dto - Refresh token request containing the refresh token
	 * @param userAgent - Browser user agent string (automatically extracted from headers)
	 * @param ipAddress - Client IP address (automatically extracted from request)
	 * @returns New access token and refresh token pair
	 * @throws {TokenExpiredException} If refresh token has expired
	 * @throws {TokenInvalidException} If refresh token is invalid or malformed
	 * @throws {RateLimitExceededException} If refresh limit exceeded (10 per 15 minutes)
	 *
	 * @example
	 * ```typescript
	 * const result = await authController.refresh({
	 *   refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	 * }, 'Mozilla/5.0...', '192.168.1.1');
	 *
	 * // Result:
	 * // {
	 * //   success: true,
	 * //   data: {
	 * //     accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
	 * //     refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' // New token
	 * //   }
	 * // }
	 * ```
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
	 * Logout and revoke current refresh token
	 *
	 * Revokes the provided refresh token, invalidating the current session.
	 * Other active sessions (refresh tokens) remain valid.
	 *
	 * Requires authentication via access token in Authorization header.
	 *
	 * @param dto - Refresh token request containing the refresh token to revoke
	 * @returns Success response with null data
	 * @throws {UnauthorizedException} If access token is missing or invalid
	 * @throws {TokenInvalidException} If refresh token is invalid or already revoked
	 *
	 * @example
	 * ```typescript
	 * // Requires: Authorization: Bearer <access_token>
	 * const result = await authController.logout({
	 *   refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
	 * });
	 *
	 * // Result:
	 * // {
	 * //   success: true,
	 * //   data: null,
	 * //   meta: { timestamp: '2025-10-30T12:00:00.000Z' }
	 * // }
	 * ```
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
	 * Logout from all devices and revoke all sessions
	 *
	 * Revokes all refresh tokens for the authenticated user, effectively logging
	 * them out from all devices and browser sessions. Useful for security incidents
	 * or when a user wants to invalidate all sessions.
	 *
	 * Requires authentication via access token in Authorization header.
	 *
	 * @param user - Current authenticated user (automatically extracted from JWT token)
	 * @returns Success response with null data
	 * @throws {UnauthorizedException} If access token is missing or invalid
	 *
	 * @example
	 * ```typescript
	 * // Requires: Authorization: Bearer <access_token>
	 * const result = await authController.logoutAll({ id: 123n });
	 *
	 * // Result:
	 * // {
	 * //   success: true,
	 * //   data: null,
	 * //   meta: { timestamp: '2025-10-30T12:00:00.000Z' }
	 * // }
	 * ```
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
