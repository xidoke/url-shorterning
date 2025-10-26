/**
 * Modern Exception Classes (String-Based Error Codes)
 *
 * These exception classes use the new namespaced string error codes
 * instead of numeric ErrorCode enum.
 *
 * Usage:
 * ```typescript
 * throw new InvalidCredentialsException('Email or password is incorrect');
 * throw new LinkNotFoundException({ shortCode: 'abc123' });
 * ```
 *
 * Migration Strategy:
 * - Use these classes for all new code
 * - Gradually migrate existing code from custom-exceptions.ts
 * - Once migration complete, remove legacy classes
 */

import { HttpStatus } from "@nestjs/common";
import { AppException } from "./custom-exceptions";

// ========================================
// AUTHENTICATION EXCEPTIONS (auth.*)
// ========================================

/**
 * Invalid Credentials Exception
 *
 * Use when email/password authentication fails.
 * Error code: auth.invalid_credentials
 * Status: 401 Unauthorized
 */
export class InvalidCredentialsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"auth.invalid_credentials",
			message || "The email or password you entered is incorrect",
			context,
			HttpStatus.UNAUTHORIZED,
		);
	}
}

/**
 * Token Expired Exception
 *
 * Use when JWT or access token has expired.
 * Error code: auth.token_expired
 * Status: 401 Unauthorized
 */
export class TokenExpiredException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"auth.token_expired",
			message || "Your access token has expired",
			context,
			HttpStatus.UNAUTHORIZED,
		);
	}
}

/**
 * Token Invalid Exception
 *
 * Use when JWT or access token is malformed or invalid.
 * Error code: auth.token_invalid
 * Status: 401 Unauthorized
 */
export class TokenInvalidException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"auth.token_invalid",
			message || "The access token is invalid or malformed",
			context,
			HttpStatus.UNAUTHORIZED,
		);
	}
}

/**
 * Unauthorized Exception
 *
 * Use when user is not authenticated.
 * Error code: auth.unauthorized
 * Status: 401 Unauthorized
 */
export class UnauthorizedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"auth.unauthorized",
			message || "Authentication required to access this resource",
			context,
			HttpStatus.UNAUTHORIZED,
		);
	}
}

/**
 * Insufficient Permissions Exception
 *
 * Use when user lacks required permissions.
 * Error code: auth.insufficient_permissions
 * Status: 403 Forbidden
 */
export class InsufficientPermissionsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"auth.insufficient_permissions",
			message || "You do not have permission to perform this action",
			context,
			HttpStatus.FORBIDDEN,
		);
	}
}

// ========================================
// RATE LIMITING EXCEPTIONS (rate_limit.*)
// ========================================

/**
 * Rate Limit Exceeded Exception
 *
 * Use when user exceeds rate limit.
 * Error code: rate_limit.exceeded
 * Status: 429 Too Many Requests
 */
export class RateLimitExceededException extends AppException {
	constructor(resetAt?: Date, context?: Record<string, any>) {
		const finalContext = resetAt
			? { ...context, reset_at: resetAt.toISOString() }
			: context;

		super(
			"rate_limit.exceeded",
			"Too many requests, please slow down",
			finalContext,
			HttpStatus.TOO_MANY_REQUESTS,
		);
	}
}

/**
 * Quota Exhausted Exception
 *
 * Use when user exhausts monthly/daily quota.
 * Error code: rate_limit.quota_exhausted
 * Status: 429 Too Many Requests
 */
export class QuotaExhaustedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"rate_limit.quota_exhausted",
			message || "You have exhausted your monthly quota",
			context,
			HttpStatus.TOO_MANY_REQUESTS,
		);
	}
}

// ========================================
// VALIDATION EXCEPTIONS (validation.*)
// ========================================

/**
 * Validation Failed Exception
 *
 * Use for general validation errors.
 * Error code: validation.failed
 * Status: 400 Bad Request
 */
export class ValidationFailedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"validation.failed",
			message || "The request contains invalid data",
			context,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * Invalid URL Exception
 *
 * Use when URL format is invalid.
 * Error code: validation.invalid_url
 * Status: 400 Bad Request
 */
export class InvalidUrlException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"validation.invalid_url",
			message || "The URL format is invalid",
			context,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * Invalid Short Code Exception
 *
 * Use when short code format is invalid.
 * Error code: validation.invalid_short_code
 * Status: 400 Bad Request
 */
export class InvalidShortCodeException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"validation.invalid_short_code",
			message || "The short code format is invalid",
			context,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * Custom Alias Taken Exception
 *
 * Use when custom alias is already in use.
 * Error code: validation.custom_alias_taken
 * Status: 400 Bad Request
 */
export class CustomAliasTakenException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"validation.custom_alias_taken",
			message || "This custom alias is already in use",
			context,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * Missing Field Exception
 *
 * Use when required field is missing.
 * Error code: validation.missing_field
 * Status: 400 Bad Request
 */
export class MissingFieldException extends AppException {
	constructor(field: string, context?: Record<string, any>) {
		const finalContext = { ...context, field };
		super(
			"validation.missing_field",
			`Required field '${field}' is missing`,
			finalContext,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * Invalid Format Exception
 *
 * Use when data format is invalid.
 * Error code: validation.invalid_format
 * Status: 400 Bad Request
 */
export class InvalidFormatException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"validation.invalid_format",
			message || "The provided data format is invalid",
			context,
			HttpStatus.BAD_REQUEST,
		);
	}
}

// ========================================
// RESOURCE EXCEPTIONS (resource.*)
// ========================================

/**
 * Resource Not Found Exception
 *
 * Use for generic resource not found.
 * Error code: resource.not_found
 * Status: 404 Not Found
 */
export class ResourceNotFoundException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.not_found",
			message || "The requested resource was not found",
			context,
			HttpStatus.NOT_FOUND,
		);
	}
}

/**
 * Link Not Found Exception
 *
 * Use when short link is not found.
 * Error code: resource.link_not_found
 * Status: 404 Not Found
 */
export class LinkNotFoundException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.link_not_found",
			message || "The short link was not found",
			context,
			HttpStatus.NOT_FOUND,
		);
	}
}

/**
 * User Not Found Exception
 *
 * Use when user is not found.
 * Error code: resource.user_not_found
 * Status: 404 Not Found
 */
export class UserNotFoundException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.user_not_found",
			message || "The user was not found",
			context,
			HttpStatus.NOT_FOUND,
		);
	}
}

/**
 * Collection Not Found Exception
 *
 * Use when collection is not found.
 * Error code: resource.collection_not_found
 * Status: 404 Not Found
 */
export class CollectionNotFoundException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.collection_not_found",
			message || "The collection was not found",
			context,
			HttpStatus.NOT_FOUND,
		);
	}
}

/**
 * Resource Already Exists Exception
 *
 * Use when resource with identifier already exists.
 * Error code: resource.already_exists
 * Status: 409 Conflict
 */
export class ResourceAlreadyExistsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.already_exists",
			message || "A resource with this identifier already exists",
			context,
			HttpStatus.CONFLICT,
		);
	}
}

/**
 * Resource Conflict Exception
 *
 * Use when request conflicts with current state.
 * Error code: resource.conflict
 * Status: 409 Conflict
 */
export class ResourceConflictException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"resource.conflict",
			message || "The request conflicts with the current state",
			context,
			HttpStatus.CONFLICT,
		);
	}
}

// ========================================
// BUSINESS LOGIC EXCEPTIONS (business.*)
// ========================================

/**
 * Link Expired Exception
 *
 * Use when link has expired.
 * Error code: business.link_expired
 * Status: 410 Gone
 */
export class LinkExpiredException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"business.link_expired",
			message || "This short link has expired",
			context,
			HttpStatus.GONE,
		);
	}
}

/**
 * Link Disabled Exception
 *
 * Use when link has been disabled.
 * Error code: business.link_disabled
 * Status: 410 Gone
 */
export class LinkDisabledException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"business.link_disabled",
			message || "This short link has been disabled",
			context,
			HttpStatus.GONE,
		);
	}
}

/**
 * Ownership Required Exception
 *
 * Use when action requires ownership.
 * Error code: business.ownership_required
 * Status: 403 Forbidden
 */
export class OwnershipRequiredException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"business.ownership_required",
			message || "You do not own this resource",
			context,
			HttpStatus.FORBIDDEN,
		);
	}
}

/**
 * Tier Limit Exceeded Exception
 *
 * Use when user reaches plan limit.
 * Error code: business.tier_limit_exceeded
 * Status: 403 Forbidden
 */
export class TierLimitExceededException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"business.tier_limit_exceeded",
			message || "You have reached your plan limit",
			context,
			HttpStatus.FORBIDDEN,
		);
	}
}

/**
 * Feature Not Available Exception
 *
 * Use when feature not available on current plan.
 * Error code: business.feature_not_available
 * Status: 403 Forbidden
 */
export class FeatureNotAvailableException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"business.feature_not_available",
			message || "This feature is not available on your current plan",
			context,
			HttpStatus.FORBIDDEN,
		);
	}
}

// ========================================
// SYSTEM EXCEPTIONS (system.*)
// ========================================

/**
 * Internal Error Exception
 *
 * Use for unexpected system errors.
 * Error code: system.internal_error
 * Status: 500 Internal Server Error
 */
export class InternalErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"system.internal_error",
			message || "An unexpected error occurred",
			context,
			HttpStatus.INTERNAL_SERVER_ERROR,
		);
	}
}

/**
 * Database Error Exception
 *
 * Use for database errors.
 * Error code: system.database_error
 * Status: 500 Internal Server Error
 */
export class DatabaseErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"system.database_error",
			message || "A database error occurred",
			context,
			HttpStatus.INTERNAL_SERVER_ERROR,
		);
	}
}

/**
 * Cache Error Exception
 *
 * Use for caching errors.
 * Error code: system.cache_error
 * Status: 500 Internal Server Error
 */
export class CacheErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"system.cache_error",
			message || "A caching error occurred",
			context,
			HttpStatus.INTERNAL_SERVER_ERROR,
		);
	}
}

/**
 * Service Unavailable Exception
 *
 * Use when service is temporarily unavailable.
 * Error code: system.service_unavailable
 * Status: 503 Service Unavailable
 */
export class ServiceUnavailableException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"system.service_unavailable",
			message || "The service is temporarily unavailable",
			context,
			HttpStatus.SERVICE_UNAVAILABLE,
		);
	}
}

// ========================================
// IDEMPOTENCY EXCEPTIONS (idempotency.*)
// ========================================

/**
 * Idempotency Key Reused Exception
 *
 * Use when idempotency key has been reused.
 * Error code: idempotency.key_reused
 * Status: 409 Conflict
 */
export class IdempotencyKeyReusedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super(
			"idempotency.key_reused",
			message || "This idempotency key has already been used",
			context,
			HttpStatus.CONFLICT,
		);
	}
}
