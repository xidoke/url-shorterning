import { HttpException, HttpStatus } from "@nestjs/common";
import { ERROR_MESSAGES, ErrorCode } from "./error-codes";

/**
 * Base Application Exception
 *
 * All custom exceptions should extend this class.
 *
 * **Migration Support**:
 * - Supports both numeric ErrorCode enum (legacy) and string error codes (new)
 * - Use string codes for new code: `new AppException('auth.invalid_credentials', 'Invalid password')`
 * - Old numeric codes still work: `new AppException(ErrorCode.INVALID_CREDENTIALS, 'Invalid password')`
 * - Once migration is complete, numeric support can be removed
 */
export class AppException extends HttpException {
	private readonly errorCode: ErrorCode | string;
	private readonly context?: Record<string, any>;

	constructor(
		errorCode: ErrorCode | string,
		message?: string,
		contextOrDetails?: any,
		statusCode?: HttpStatus,
	) {
		// Determine message
		const finalMessage =
			message ||
			(typeof errorCode === "number" ? ERROR_MESSAGES[errorCode] : undefined) ||
			"An error occurred";

		super(
			{
				errorCode,
				message: finalMessage,
				details: contextOrDetails, // For backwards compatibility
			},
			statusCode ||
				(typeof errorCode === "number"
					? AppException.getStatusCodeForErrorCode(errorCode)
					: HttpStatus.BAD_REQUEST), // Default for string codes
		);

		this.errorCode = errorCode;
		this.context = contextOrDetails;
	}

	/**
	 * Get the error code
	 *
	 * Returns either:
	 * - Numeric ErrorCode enum (legacy)
	 * - String error code (new, namespaced format like 'auth.invalid_credentials')
	 */
	getErrorCode(): ErrorCode | string {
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

	/**
	 * Get additional details (legacy alias for getContext)
	 *
	 * @deprecated Use getContext() instead
	 */
	getDetails(): any {
		return this.context;
	}

	private static getStatusCodeForErrorCode(errorCode: ErrorCode): HttpStatus {
		// Map error codes to HTTP status codes
		if (errorCode >= 1000 && errorCode < 2000) {
			return HttpStatus.UNAUTHORIZED;
		}
		if (errorCode >= 2000 && errorCode < 3000) {
			return HttpStatus.TOO_MANY_REQUESTS;
		}
		if (errorCode >= 3000 && errorCode < 4000) {
			return HttpStatus.BAD_REQUEST;
		}
		if (errorCode >= 4000 && errorCode < 5000) {
			return HttpStatus.NOT_FOUND;
		}
		if (errorCode >= 5000 && errorCode < 6000) {
			return HttpStatus.CONFLICT;
		}
		return HttpStatus.INTERNAL_SERVER_ERROR;
	}
}

// Specific exception classes
export class AuthenticationException extends AppException {
	constructor(message?: string, details?: any) {
		super(
			ErrorCode.INVALID_CREDENTIALS,
			message,
			details,
			HttpStatus.UNAUTHORIZED,
		);
	}
}

export class RateLimitException extends AppException {
	constructor(resetAt: Date) {
		super(
			ErrorCode.RATE_LIMIT_EXCEEDED,
			undefined,
			{ resetAt },
			HttpStatus.TOO_MANY_REQUESTS,
		);
	}
}

export class ValidationException extends AppException {
	constructor(message?: string, details?: any) {
		super(
			ErrorCode.VALIDATION_FAILED,
			message,
			details,
			HttpStatus.BAD_REQUEST,
		);
	}
}

/**
 * @deprecated Use ResourceNotFoundException from ./exceptions.ts instead
 */
export class LegacyResourceNotFoundException extends AppException {
	constructor(errorCode: ErrorCode, message?: string) {
		super(errorCode, message, undefined, HttpStatus.NOT_FOUND);
	}
}

export class OwnershipException extends AppException {
	constructor() {
		super(
			ErrorCode.OWNERSHIP_REQUIRED,
			undefined,
			undefined,
			HttpStatus.FORBIDDEN,
		);
	}
}
