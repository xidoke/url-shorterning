import { HttpException, HttpStatus } from "@nestjs/common";
import { getErrorDefinition } from "./error-registry";

/**
 * Base Application Exception
 *
 * All custom exceptions should extend this class.
 * Uses namespaced string error codes (e.g., 'auth.invalid_credentials').
 *
 * Example:
 * ```typescript
 * throw new AppException('auth.invalid_credentials', 'Invalid password');
 * throw new AppException('validation.invalid_url', 'Must start with https://');
 * ```
 */
export class AppException extends HttpException {
	private readonly errorCode: string;
	private readonly context?: Record<string, any>;

	constructor(
		errorCode: string,
		message?: string,
		context?: Record<string, any>,
		statusCode?: HttpStatus,
	) {
		// Get error definition from registry
		const definition = getErrorDefinition(errorCode);

		// Determine message and status
		const finalMessage =
			message || definition?.defaultMessage || "An error occurred";
		const finalStatus =
			statusCode || definition?.status || HttpStatus.BAD_REQUEST;

		super(
			{
				errorCode,
				message: finalMessage,
				context,
			},
			finalStatus,
		);

		this.errorCode = errorCode;
		this.context = context;
	}

	/**
	 * Get the namespaced error code
	 *
	 * Returns error code in format: {domain}.{category}.{specific}
	 * Example: 'auth.invalid_credentials'
	 */
	getErrorCode(): string {
		return this.errorCode;
	}

	/**
	 * Get additional context
	 *
	 * Context is additional data to include in the error response.
	 * Examples: { field: 'email', attempted_value: 'invalid@' }
	 */
	getContext(): Record<string, any> | undefined {
		return this.context;
	}
}

// ========================================
// AUTHENTICATION EXCEPTIONS
// ========================================

/**
 * Invalid credentials exception
 *
 * Use when email/password is incorrect.
 */
export class InvalidCredentialsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("auth.invalid_credentials", message, context);
	}
}

/**
 * Token expired exception
 *
 * Use when JWT token has expired.
 */
export class TokenExpiredException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("auth.token_expired", message, context);
	}
}

/**
 * Token invalid exception
 *
 * Use when JWT token is malformed or invalid.
 */
export class TokenInvalidException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("auth.token_invalid", message, context);
	}
}

/**
 * Unauthorized exception
 *
 * Use when authentication is required but not provided.
 */
export class UnauthorizedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("auth.unauthorized", message, context);
	}
}

/**
 * Insufficient permissions exception
 *
 * Use when user doesn't have permission to perform action.
 */
export class InsufficientPermissionsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("auth.insufficient_permissions", message, context);
	}
}

/**
 * Email already exists exception
 *
 * Use when user tries to register with an email that already exists.
 */
export class EmailAlreadyExistsException extends AppException {
	constructor(email?: string, context?: Record<string, any>) {
		super("auth.email_already_exists", undefined, {
			...context,
			email,
		});
	}
}

// ========================================
// RATE LIMITING EXCEPTIONS
// ========================================

/**
 * Rate limit exceeded exception
 *
 * Use when user exceeds rate limit.
 */
export class RateLimitExceededException extends AppException {
	constructor(resetAt: Date, context?: Record<string, any>) {
		super("rate_limit.exceeded", undefined, {
			...context,
			reset_at: resetAt.toISOString(),
		});
	}
}

/**
 * Quota exhausted exception
 *
 * Use when user exhausts monthly quota.
 */
export class QuotaExhaustedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("rate_limit.quota_exhausted", message, context);
	}
}

// ========================================
// VALIDATION EXCEPTIONS
// ========================================

/**
 * Validation failed exception
 *
 * Use for general validation errors.
 */
export class ValidationFailedException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("validation.failed", message, context);
	}
}

/**
 * Invalid URL exception
 *
 * Use when URL format is invalid.
 */
export class InvalidUrlException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("validation.invalid_url", message, context);
	}
}

/**
 * Invalid short code exception
 *
 * Use when short code format is invalid.
 */
export class InvalidShortCodeException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("validation.invalid_short_code", message, context);
	}
}

/**
 * Custom alias taken exception
 *
 * Use when custom alias is already in use.
 */
export class CustomAliasTakenException extends AppException {
	constructor(alias: string, context?: Record<string, any>) {
		super("validation.custom_alias_taken", undefined, {
			...context,
			alias,
		});
	}
}

// ========================================
// RESOURCE EXCEPTIONS
// ========================================

/**
 * Resource not found exception
 *
 * Use for general resource not found errors.
 */
export class ResourceNotFoundException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("resource.not_found", message, context);
	}
}

/**
 * Link not found exception
 *
 * Use when short link is not found.
 */
export class LinkNotFoundException extends AppException {
	constructor(shortCode: string, context?: Record<string, any>) {
		super("resource.link_not_found", undefined, {
			...context,
			short_code: shortCode,
		});
	}
}

/**
 * User not found exception
 *
 * Use when user is not found.
 */
export class UserNotFoundException extends AppException {
	constructor(userId: string, context?: Record<string, any>) {
		super("resource.user_not_found", undefined, {
			...context,
			user_id: userId,
		});
	}
}

/**
 * Collection not found exception
 *
 * Use when collection is not found.
 */
export class CollectionNotFoundException extends AppException {
	constructor(collectionId: string, context?: Record<string, any>) {
		super("resource.collection_not_found", undefined, {
			...context,
			collection_id: collectionId,
		});
	}
}

/**
 * Resource already exists exception
 *
 * Use when trying to create a resource that already exists.
 */
export class ResourceAlreadyExistsException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("resource.already_exists", message, context);
	}
}

/**
 * Resource conflict exception
 *
 * Use when request conflicts with current state.
 */
export class ResourceConflictException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("resource.conflict", message, context);
	}
}

// ========================================
// BUSINESS LOGIC EXCEPTIONS
// ========================================

/**
 * Link expired exception
 *
 * Use when link has expired.
 */
export class LinkExpiredException extends AppException {
	constructor(shortCode: string, context?: Record<string, any>) {
		super("business.link_expired", undefined, {
			...context,
			short_code: shortCode,
		});
	}
}

/**
 * Link disabled exception
 *
 * Use when link has been disabled.
 */
export class LinkDisabledException extends AppException {
	constructor(shortCode: string, context?: Record<string, any>) {
		super("business.link_disabled", undefined, {
			...context,
			short_code: shortCode,
		});
	}
}

/**
 * Ownership required exception
 *
 * Use when user doesn't own the resource.
 */
export class OwnershipRequiredException extends AppException {
	constructor(
		resourceType: string,
		resourceId: string,
		context?: Record<string, any>,
	) {
		super("business.ownership_required", undefined, {
			...context,
			resource_type: resourceType,
			resource_id: resourceId,
		});
	}
}

/**
 * Tier limit exceeded exception
 *
 * Use when user reaches plan limit.
 */
export class TierLimitExceededException extends AppException {
	constructor(limit: number, context?: Record<string, any>) {
		super("business.tier_limit_exceeded", undefined, {
			...context,
			limit,
		});
	}
}

/**
 * Feature not available exception
 *
 * Use when feature is not available on current plan.
 */
export class FeatureNotAvailableException extends AppException {
	constructor(feature: string, context?: Record<string, any>) {
		super("business.feature_not_available", undefined, {
			...context,
			feature,
		});
	}
}

// ========================================
// SYSTEM EXCEPTIONS
// ========================================

/**
 * Internal error exception
 *
 * Use for unexpected internal errors.
 */
export class InternalErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("system.internal_error", message, context);
	}
}

/**
 * Database error exception
 *
 * Use when database operations fail.
 */
export class DatabaseErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("system.database_error", message, context);
	}
}

/**
 * Cache error exception
 *
 * Use when cache operations fail.
 */
export class CacheErrorException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("system.cache_error", message, context);
	}
}

/**
 * Service unavailable exception
 *
 * Use when service is temporarily unavailable.
 */
export class ServiceUnavailableException extends AppException {
	constructor(message?: string, context?: Record<string, any>) {
		super("system.service_unavailable", message, context);
	}
}

// ========================================
// IDEMPOTENCY EXCEPTIONS
// ========================================

/**
 * Idempotency key reused exception
 *
 * Use when idempotency key has already been used.
 */
export class IdempotencyKeyReusedException extends AppException {
	constructor(key: string, context?: Record<string, any>) {
		super("idempotency.key_reused", undefined, {
			...context,
			idempotency_key: key,
		});
	}
}

// ========================================
// LEGACY ALIASES (for backwards compatibility during migration)
// ========================================

/**
 * @deprecated Use InvalidCredentialsException instead
 */
export class AuthenticationException extends InvalidCredentialsException {}

/**
 * @deprecated Use RateLimitExceededException instead
 */
export class RateLimitException extends RateLimitExceededException {}

/**
 * @deprecated Use ValidationFailedException instead
 */
export class ValidationException extends ValidationFailedException {}

/**
 * @deprecated Use OwnershipRequiredException instead
 */
export class OwnershipException extends AppException {
	constructor() {
		super("business.ownership_required");
	}
}

/**
 * @deprecated Use ResourceNotFoundException from this module instead
 */
export class LegacyResourceNotFoundException extends ResourceNotFoundException {}
