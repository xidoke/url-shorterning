import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

/**
 * Standard pagination metadata
 */
export class PaginationMeta {
	@ApiProperty({ example: 1, description: "Current page number" })
	page!: number;

	@ApiProperty({ example: 10, description: "Items per page" })
	pageSize!: number;

	@ApiProperty({ example: 100, description: "Total number of items" })
	total!: number;

	@ApiProperty({ example: 10, description: "Total number of pages" })
	totalPages!: number;

	@ApiProperty({ example: true, description: "Whether there is a next page" })
	hasNext!: boolean;

	@ApiProperty({
		example: false,
		description: "Whether there is a previous page",
	})
	hasPrev!: boolean;
}

/**
 * Standard response metadata
 */
export class ResponseMeta {
	@ApiProperty({
		example: "2025-10-29T10:30:00.000Z",
		description: "Response timestamp (ISO 8601)",
	})
	timestamp!: string;

	@ApiPropertyOptional({ type: PaginationMeta })
	pagination?: PaginationMeta;
}

/**
 * User object returned in responses
 */
export class UserResponse {
	@ApiProperty({
		example: "1234567890123456789",
		description: "User ID (BigInt as string)",
	})
	id!: string;

	@ApiProperty({ example: "user@example.com" })
	email!: string;

	@ApiProperty({ example: "John Doe" })
	name!: string;

	@ApiProperty({
		enum: ["FREE", "PAID", "ENTERPRISE"],
		example: "FREE",
		description: "User subscription tier",
	})
	tier!: "FREE" | "PAID" | "ENTERPRISE";

	@ApiProperty({ example: "2025-01-15T10:30:00.000Z" })
	createdAt!: string;

	@ApiProperty({ example: "2025-01-15T10:30:00.000Z" })
	updatedAt!: string;
}

/**
 * JWT tokens returned from auth endpoints
 */
export class TokenResponse {
	@ApiProperty({
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwMTIzNDU2Nzg5IiwiZW1haWwiOiJ1c2VyQGV4YW1wbGUuY29tIiwidGllciI6IkZSRUUiLCJpYXQiOjE3MzAyMDI2MDAsImV4cCI6MTczMDgwNzQwMH0.signature",
		description: "JWT access token (expires in 7 days)",
	})
	accessToken!: string;

	@ApiProperty({
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh_token_payload.signature",
		description: "Refresh token (used to get new access token)",
	})
	refreshToken!: string;
}

/**
 * Auth response (login/register)
 */
export class AuthResponse {
	@ApiProperty({ type: UserResponse })
	user!: UserResponse;

	@ApiProperty({ type: TokenResponse })
	tokens!: TokenResponse;
}

/**
 * Link object returned in responses
 */
export class LinkResponse {
	@ApiProperty({
		example: "1234567890123456789",
		description: "Link ID (BigInt as string)",
	})
	id!: string;

	@ApiProperty({
		example: "abc123",
		description: "Short code for the URL",
	})
	shortCode!: string;

	@ApiProperty({
		example: "http://localhost:3000/abc123",
		description: "Full short URL",
	})
	shortUrl!: string;

	@ApiProperty({
		example: "https://www.example.com/very/long/url",
		description: "Original long URL",
	})
	longUrl!: string;

	@ApiPropertyOptional({
		example: "My Important Link",
		description: "Link title",
	})
	title?: string;

	@ApiPropertyOptional({
		example: "This is a description",
		description: "Link description",
	})
	description?: string;

	@ApiProperty({
		enum: ["ACTIVE", "DELETED", "EXPIRED", "DISABLED"],
		example: "ACTIVE",
		description: "Link status",
	})
	status!: string;

	@ApiProperty({
		example: "42",
		description: "Number of times this link has been accessed",
	})
	clickCount!: string;

	@ApiProperty({ example: "2025-01-15T10:30:00.000Z" })
	createdAt!: string;

	@ApiProperty({ example: "2025-01-15T10:30:00.000Z" })
	updatedAt!: string;

	@ApiPropertyOptional({
		example: "2025-12-31T23:59:59.000Z",
		description: "Link expiration date",
	})
	expiresAt?: string;
}

/**
 * Paginated links response
 */
export class PaginatedLinksResponse {
	@ApiProperty({ type: [LinkResponse] })
	data!: LinkResponse[];

	@ApiProperty({ type: PaginationMeta })
	pagination!: PaginationMeta;
}

/**
 * Error response (RFC 9457 Problem Details)
 */
export class ErrorResponse {
	@ApiProperty({
		example: "https://api.xidoke.com/errors/auth/invalid-credentials",
		description: "URI reference identifying the problem type",
	})
	type!: string;

	@ApiProperty({
		example: "Invalid Credentials",
		description: "Short, human-readable summary",
	})
	title!: string;

	@ApiProperty({
		example: 401,
		description: "HTTP status code",
	})
	status!: number;

	@ApiProperty({
		example: "auth.invalid_credentials",
		description: "Application-specific error code",
	})
	code!: string;

	@ApiProperty({
		example: "req_2JfK9x8Pq1ZmN3",
		description: "Unique request identifier for debugging",
	})
	request_id!: string;

	@ApiProperty({
		example: "The email or password you entered is incorrect",
		description: "Detailed explanation of the problem",
	})
	detail!: string;

	@ApiPropertyOptional({
		example: [
			"Check your email and password",
			"Ensure your account is not locked",
		],
		description: "Suggestions for resolving the error",
		type: [String],
	})
	suggestions?: string[];

	@ApiPropertyOptional({
		description: "Additional error-specific details",
		example: { field: "email", constraint: "unique" },
	})
	details?: Record<string, any>;
}
