/**
 * Problem Details Exception Filter (RFC 9457)
 *
 * Global exception filter that converts all exceptions to RFC 9457 Problem Details format.
 * Replaces the legacy HttpExceptionFilter with modern error handling.
 *
 * Features:
 * - RFC 9457 compliant responses
 * - Stripe-style request ID tracking
 * - Backwards compatibility with numeric ErrorCode enum
 * - Automatic error code mapping
 * - Support for validation errors from class-validator
 *
 * @see https://www.rfc-editor.org/rfc/rfc9457.html
 */

import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import {
	BadRequestException,
	Catch,
	HttpException,
	HttpStatus,
	Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AppException } from "../errors/custom-exceptions";
import { ErrorCode } from "../errors/error-codes";
import { getErrorDefinition } from "../errors/error-registry";
import { ErrorResponse } from "../errors/error-response";

/**
 * Mapping from numeric ErrorCode enum to namespaced string codes
 *
 * This provides backwards compatibility during migration.
 * Once all code is migrated to use string codes, this can be removed.
 */
const ERROR_CODE_MIGRATION_MAP: Record<number, string> = {
	// Authentication errors (1xxx)
	[ErrorCode.INVALID_CREDENTIALS]: "auth.invalid_credentials",
	[ErrorCode.TOKEN_EXPIRED]: "auth.token_expired",
	[ErrorCode.TOKEN_INVALID]: "auth.token_invalid",
	[ErrorCode.UNAUTHORIZED]: "auth.unauthorized",
	[ErrorCode.INSUFFICIENT_PERMISSIONS]: "auth.insufficient_permissions",

	// Rate limiting errors (2xxx)
	[ErrorCode.RATE_LIMIT_EXCEEDED]: "rate_limit.exceeded",

	// Validation errors (3xxx)
	[ErrorCode.VALIDATION_FAILED]: "validation.failed",
	[ErrorCode.INVALID_URL]: "validation.invalid_url",
	[ErrorCode.INVALID_SHORT_CODE]: "validation.invalid_short_code",
	[ErrorCode.CUSTOM_ALIAS_TAKEN]: "validation.custom_alias_taken",

	// Resource errors (4xxx)
	[ErrorCode.RESOURCE_NOT_FOUND]: "resource.not_found",
	[ErrorCode.LINK_NOT_FOUND]: "resource.link_not_found",
	[ErrorCode.USER_NOT_FOUND]: "resource.user_not_found",
	[ErrorCode.COLLECTION_NOT_FOUND]: "resource.collection_not_found",
	[ErrorCode.RESOURCE_ALREADY_EXISTS]: "resource.already_exists",

	// Business logic errors (5xxx)
	[ErrorCode.LINK_EXPIRED]: "business.link_expired",
	[ErrorCode.LINK_DISABLED]: "business.link_disabled",
	[ErrorCode.OWNERSHIP_REQUIRED]: "business.ownership_required",
	[ErrorCode.TIER_LIMIT_EXCEEDED]: "business.tier_limit_exceeded",
	[ErrorCode.FEATURE_NOT_AVAILABLE]: "business.feature_not_available",

	// System errors (9xxx)
	[ErrorCode.INTERNAL_ERROR]: "system.internal_error",
	[ErrorCode.DATABASE_ERROR]: "system.database_error",
	[ErrorCode.CACHE_ERROR]: "system.cache_error",
	[ErrorCode.SERVICE_UNAVAILABLE]: "system.service_unavailable",
};

/**
 * Problem Details Exception Filter
 *
 * Catches all exceptions and formats them as RFC 9457 Problem Details.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
	private readonly logger = new Logger(ProblemDetailsFilter.name);

	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const request = ctx.getRequest<Request>();
		const response = ctx.getResponse<Response>();

		// Extract request ID (from RequestIdMiddleware)
		const requestId =
			(request as any).requestId || (request as any).id || "unknown";

		// Build error response based on exception type
		const errorResponse = this.buildErrorResponse(
			exception,
			request.url,
			requestId,
		);

		// Log error for monitoring
		this.logError(exception, errorResponse, request);

		// Send RFC 9457 compliant response
		response
			.status(errorResponse.status)
			.setHeader("Content-Type", "application/problem+json")
			.json(errorResponse.toJSON());
	}

	/**
	 * Build error response from exception
	 */
	private buildErrorResponse(
		exception: unknown,
		instance: string,
		requestId: string,
	): ErrorResponse {
		// Handle AppException (our custom exceptions)
		if (exception instanceof AppException) {
			return this.handleAppException(exception, instance, requestId);
		}

		// Handle NestJS HttpException
		if (exception instanceof HttpException) {
			return this.handleHttpException(exception, instance, requestId);
		}

		// Handle unknown errors (system errors)
		return this.handleUnknownError(exception, instance, requestId);
	}

	/**
	 * Handle AppException
	 *
	 * AppException may contain:
	 * - Numeric error code (legacy, from ErrorCode enum)
	 * - String error code (new, namespaced)
	 */
	private handleAppException(
		exception: AppException,
		instance: string,
		requestId: string,
	): ErrorResponse {
		const errorCode = exception.getErrorCode();

		// Determine if error code is numeric (legacy) or string (new)
		let stringCode: string;

		if (typeof errorCode === "number") {
			// Legacy numeric code - map to string code
			stringCode =
				ERROR_CODE_MIGRATION_MAP[errorCode] || "system.internal_error";
		} else {
			// New string code
			stringCode = errorCode;
		}

		// Get error definition from registry
		const definition = getErrorDefinition(stringCode);

		if (!definition) {
			// Error code not in registry - fall back to system.internal_error
			this.logger.warn(
				`Error code "${stringCode}" not found in registry. Falling back to system.internal_error`,
			);
			return this.createSystemError(instance, requestId, exception.message);
		}

		// Build error response from definition
		return new ErrorResponse({
			code: definition.code,
			status: definition.status,
			title: definition.title,
			detail: exception.message || definition.defaultMessage,
			instance,
			request_id: requestId,
			context: exception.getContext(),
			suggestions: definition.suggestions,
		});
	}

	/**
	 * Handle NestJS HttpException
	 *
	 * Includes:
	 * - BadRequestException (class-validator errors)
	 * - NotFoundException
	 * - UnauthorizedException
	 * - ForbiddenException
	 * - etc.
	 */
	private handleHttpException(
		exception: HttpException,
		instance: string,
		requestId: string,
	): ErrorResponse {
		const status = exception.getStatus();
		const exceptionResponse = exception.getResponse();

		// Handle BadRequestException with validation errors
		if (exception instanceof BadRequestException) {
			return this.handleValidationError(exceptionResponse, instance, requestId);
		}

		// Map HTTP status to error code
		const errorCode = this.mapStatusToErrorCode(status);
		const definition = getErrorDefinition(errorCode);

		if (!definition) {
			return this.createSystemError(instance, requestId, exception.message);
		}

		// Extract detail message
		let detail = definition.defaultMessage;
		if (typeof exceptionResponse === "string") {
			detail = exceptionResponse;
		} else if (
			typeof exceptionResponse === "object" &&
			exceptionResponse !== null &&
			"message" in exceptionResponse
		) {
			const msg = (exceptionResponse as any).message;
			detail = Array.isArray(msg) ? msg.join(", ") : msg;
		}

		return new ErrorResponse({
			code: definition.code,
			status: definition.status,
			title: definition.title,
			detail,
			instance,
			request_id: requestId,
			suggestions: definition.suggestions,
		});
	}

	/**
	 * Handle class-validator validation errors
	 */
	private handleValidationError(
		exceptionResponse: string | object,
		instance: string,
		requestId: string,
	): ErrorResponse {
		const definition = getErrorDefinition("validation.failed");

		if (!definition) {
			return this.createSystemError(instance, requestId);
		}

		// Extract validation messages
		let detail = definition.defaultMessage;
		let context: Record<string, any> | undefined;

		if (typeof exceptionResponse === "object" && exceptionResponse !== null) {
			const response = exceptionResponse as any;
			if (Array.isArray(response.message)) {
				detail = response.message.join(", ");
				context = { validation_errors: response.message };
			} else if (typeof response.message === "string") {
				detail = response.message;
			}
		}

		return new ErrorResponse({
			code: definition.code,
			status: definition.status,
			title: definition.title,
			detail,
			instance,
			request_id: requestId,
			context,
			suggestions: definition.suggestions,
		});
	}

	/**
	 * Handle unknown errors (system errors)
	 */
	private handleUnknownError(
		_exception: unknown,
		instance: string,
		requestId: string,
		message?: string,
	): ErrorResponse {
		return this.createSystemError(instance, requestId, message);
	}

	/**
	 * Create system.internal_error response
	 */
	private createSystemError(
		instance: string,
		requestId: string,
		message?: string,
	): ErrorResponse {
		const definition = getErrorDefinition("system.internal_error");

		if (!definition) {
			// Fallback if even system.internal_error is missing
			return new ErrorResponse({
				code: "system.internal_error",
				status: 500,
				title: "Internal Server Error",
				detail: message || "An unexpected error occurred",
				instance,
				request_id: requestId,
			});
		}

		return new ErrorResponse({
			code: definition.code,
			status: definition.status,
			title: definition.title,
			detail: message || definition.defaultMessage,
			instance,
			request_id: requestId,
			suggestions: definition.suggestions,
		});
	}

	/**
	 * Map HTTP status code to error code
	 */
	private mapStatusToErrorCode(status: number): string {
		switch (status) {
			case HttpStatus.UNAUTHORIZED:
				return "auth.unauthorized";
			case HttpStatus.FORBIDDEN:
				return "auth.insufficient_permissions";
			case HttpStatus.NOT_FOUND:
				return "resource.not_found";
			case HttpStatus.CONFLICT:
				return "resource.conflict";
			case HttpStatus.TOO_MANY_REQUESTS:
				return "rate_limit.exceeded";
			case HttpStatus.GONE:
				return "business.link_expired";
			case HttpStatus.SERVICE_UNAVAILABLE:
				return "system.service_unavailable";
			default:
				return "validation.failed";
		}
	}

	/**
	 * Log error for monitoring
	 */
	private logError(
		exception: unknown,
		errorResponse: ErrorResponse,
		request: Request,
	) {
		const logContext = {
			request_id: errorResponse.request_id,
			error_code: errorResponse.code,
			status: errorResponse.status,
			path: request.url,
			method: request.method,
			user_agent: request.headers["user-agent"],
		};

		// Log 5xx errors as errors, 4xx as warnings
		if (errorResponse.status >= 500) {
			this.logger.error(
				`${errorResponse.code}: ${errorResponse.detail}`,
				exception instanceof Error ? exception.stack : undefined,
				JSON.stringify(logContext),
			);
		} else {
			this.logger.warn(
				`${errorResponse.code}: ${errorResponse.detail}`,
				JSON.stringify(logContext),
			);
		}
	}
}
