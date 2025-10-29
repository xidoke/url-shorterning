/**
 * Error Registry
 *
 * Centralized registry of all error codes with their definitions.
 * Uses namespaced codes for microservices scalability.
 *
 * Format: {domain}.{category}.{specific_error}
 * Examples:
 * - auth.invalid_credentials
 * - validation.invalid_url
 * - resource.not_found
 *
 * Benefits:
 * - Microservices-ready (collision-free namespaces)
 * - Self-documenting (clear ownership)
 * - Filterable (easy to filter logs by domain)
 * - Versionable (can add v2.auth.* if needed)
 */

/**
 * Error Definition
 *
 * Defines the structure and default behavior of an error code.
 */
export interface ErrorDefinition {
	code: string; // Namespaced error code
	title: string; // Short summary
	status: number; // HTTP status code
	defaultMessage: string; // Default detail message
	suggestions?: string[]; // Optional suggestions for client
}

/**
 * Error Registry Map
 *
 * Maps error codes to their definitions.
 * Used by exception filters and error documentation generators.
 */
export const ERROR_REGISTRY: Record<string, ErrorDefinition> = {
	// ========================================
	// AUTHENTICATION ERRORS (auth.*)
	// Domain: auth
	// Status: 401 (Unauthorized), 403 (Forbidden)
	// ========================================

	"auth.invalid_credentials": {
		code: "auth.invalid_credentials",
		title: "Invalid Credentials",
		status: 401,
		defaultMessage: "The email or password you entered is incorrect",
		suggestions: [
			"Check your email and password",
			'Use "Forgot Password" if you can\'t remember',
		],
	},

	"auth.token_expired": {
		code: "auth.token_expired",
		title: "Token Expired",
		status: 401,
		defaultMessage: "Your access token has expired",
		suggestions: ["Refresh your access token", "Log in again"],
	},

	"auth.token_invalid": {
		code: "auth.token_invalid",
		title: "Invalid Token",
		status: 401,
		defaultMessage: "The access token is invalid or malformed",
		suggestions: ["Check the token format", "Request a new token"],
	},

	"auth.unauthorized": {
		code: "auth.unauthorized",
		title: "Unauthorized",
		status: 401,
		defaultMessage: "Authentication required to access this resource",
		suggestions: ["Log in to continue", "Provide a valid access token"],
	},

	"auth.insufficient_permissions": {
		code: "auth.insufficient_permissions",
		title: "Insufficient Permissions",
		status: 403,
		defaultMessage: "You do not have permission to perform this action",
		suggestions: ["Contact your administrator for access"],
	},

	"auth.email_already_exists": {
		code: "auth.email_already_exists",
		title: "Email Already Exists",
		status: 409,
		defaultMessage: "An account with this email address already exists",
		suggestions: [
			"Try logging in instead",
			"Use password reset if you forgot your password",
		],
	},

	// ========================================
	// RATE LIMITING ERRORS (rate_limit.*)
	// Domain: rate_limit
	// Status: 429 (Too Many Requests)
	// ========================================

	"rate_limit.exceeded": {
		code: "rate_limit.exceeded",
		title: "Rate Limit Exceeded",
		status: 429,
		defaultMessage: "Too many requests, please slow down",
		suggestions: [
			"Wait before making more requests",
			"Upgrade your plan for higher limits",
		],
	},

	"rate_limit.quota_exhausted": {
		code: "rate_limit.quota_exhausted",
		title: "Quota Exhausted",
		status: 429,
		defaultMessage: "You have exhausted your monthly quota",
		suggestions: ["Upgrade your plan", "Wait until quota resets"],
	},

	// ========================================
	// VALIDATION ERRORS (validation.*)
	// Domain: validation
	// Status: 400 (Bad Request)
	// ========================================

	"validation.failed": {
		code: "validation.failed",
		title: "Validation Failed",
		status: 400,
		defaultMessage: "The request contains invalid data",
		suggestions: ["Check the request body", "Review the API documentation"],
	},

	"validation.invalid_url": {
		code: "validation.invalid_url",
		title: "Invalid URL",
		status: 400,
		defaultMessage: "The URL format is invalid",
		suggestions: [
			"Ensure URL includes protocol (http:// or https://)",
			"Check for typos in the URL",
		],
	},

	"validation.invalid_short_code": {
		code: "validation.invalid_short_code",
		title: "Invalid Short Code",
		status: 400,
		defaultMessage: "The short code format is invalid",
		suggestions: ["Use only alphanumeric characters", "Check the code length"],
	},

	"validation.custom_alias_taken": {
		code: "validation.custom_alias_taken",
		title: "Alias Already Taken",
		status: 400,
		defaultMessage: "This custom alias is already in use",
		suggestions: ["Choose a different alias", "Use auto-generated short code"],
	},

	"validation.missing_field": {
		code: "validation.missing_field",
		title: "Missing Required Field",
		status: 400,
		defaultMessage: "A required field is missing from the request",
	},

	"validation.invalid_format": {
		code: "validation.invalid_format",
		title: "Invalid Format",
		status: 400,
		defaultMessage: "The provided data format is invalid",
	},

	// ========================================
	// RESOURCE ERRORS (resource.*)
	// Domain: resource
	// Status: 404 (Not Found), 409 (Conflict)
	// ========================================

	"resource.not_found": {
		code: "resource.not_found",
		title: "Resource Not Found",
		status: 404,
		defaultMessage: "The requested resource was not found",
		suggestions: ["Check the resource ID", "Verify the resource exists"],
	},

	"resource.link_not_found": {
		code: "resource.link_not_found",
		title: "Link Not Found",
		status: 404,
		defaultMessage: "The short link was not found",
		suggestions: ["Check the short code", "The link may have been deleted"],
	},

	"resource.user_not_found": {
		code: "resource.user_not_found",
		title: "User Not Found",
		status: 404,
		defaultMessage: "The user was not found",
	},

	"resource.collection_not_found": {
		code: "resource.collection_not_found",
		title: "Collection Not Found",
		status: 404,
		defaultMessage: "The collection was not found",
	},

	"resource.already_exists": {
		code: "resource.already_exists",
		title: "Resource Already Exists",
		status: 409,
		defaultMessage: "A resource with this identifier already exists",
	},

	"resource.conflict": {
		code: "resource.conflict",
		title: "Resource Conflict",
		status: 409,
		defaultMessage: "The request conflicts with the current state",
	},

	// ========================================
	// BUSINESS LOGIC ERRORS (business.*)
	// Domain: business
	// Status: 403 (Forbidden), 410 (Gone), 422 (Unprocessable Entity)
	// ========================================

	"business.link_expired": {
		code: "business.link_expired",
		title: "Link Expired",
		status: 410,
		defaultMessage: "This short link has expired",
		suggestions: ["Contact the link owner for a new link"],
	},

	"business.link_disabled": {
		code: "business.link_disabled",
		title: "Link Disabled",
		status: 410,
		defaultMessage: "This short link has been disabled",
	},

	"business.ownership_required": {
		code: "business.ownership_required",
		title: "Ownership Required",
		status: 403,
		defaultMessage: "You do not own this resource",
		suggestions: ["Only the owner can perform this action"],
	},

	"business.tier_limit_exceeded": {
		code: "business.tier_limit_exceeded",
		title: "Tier Limit Exceeded",
		status: 403,
		defaultMessage: "You have reached your plan limit",
		suggestions: ["Upgrade your plan", "Delete old links to free up space"],
	},

	"business.feature_not_available": {
		code: "business.feature_not_available",
		title: "Feature Not Available",
		status: 403,
		defaultMessage: "This feature is not available on your current plan",
		suggestions: ["Upgrade to access this feature"],
	},

	// ========================================
	// SYSTEM ERRORS (system.*)
	// Domain: system
	// Status: 500 (Internal Server Error), 503 (Service Unavailable)
	// ========================================

	"system.internal_error": {
		code: "system.internal_error",
		title: "Internal Server Error",
		status: 500,
		defaultMessage: "An unexpected error occurred",
		suggestions: ["Try again later", "Contact support if problem persists"],
	},

	"system.database_error": {
		code: "system.database_error",
		title: "Database Error",
		status: 500,
		defaultMessage: "A database error occurred",
		suggestions: ["Try again later"],
	},

	"system.cache_error": {
		code: "system.cache_error",
		title: "Cache Error",
		status: 500,
		defaultMessage: "A caching error occurred",
	},

	"system.service_unavailable": {
		code: "system.service_unavailable",
		title: "Service Unavailable",
		status: 503,
		defaultMessage: "The service is temporarily unavailable",
		suggestions: ["Try again in a few moments"],
	},

	// ========================================
	// IDEMPOTENCY ERRORS (idempotency.*)
	// Domain: idempotency
	// Status: 409 (Conflict)
	// ========================================

	"idempotency.key_reused": {
		code: "idempotency.key_reused",
		title: "Idempotency Key Reused",
		status: 409,
		defaultMessage: "This idempotency key has already been used",
		suggestions: ["Use a new idempotency key", "Check previous request result"],
	},
};

/**
 * Get error definition by code
 *
 * @param code - Namespaced error code
 * @returns Error definition or undefined if not found
 */
export function getErrorDefinition(code: string): ErrorDefinition | undefined {
	return ERROR_REGISTRY[code];
}

/**
 * Get all error codes in a domain
 *
 * @param domain - Error domain (e.g., 'auth', 'validation')
 * @returns Array of error codes in the domain
 */
export function getErrorCodesByDomain(domain: string): string[] {
	return Object.keys(ERROR_REGISTRY).filter((code) =>
		code.startsWith(`${domain}.`),
	);
}

/**
 * Validate error code exists in registry
 *
 * @param code - Error code to validate
 * @returns True if code exists in registry
 */
export function isValidErrorCode(code: string): boolean {
	return code in ERROR_REGISTRY;
}
