/**
 * RFC 9457 Problem Details for HTTP APIs
 *
 * Implements the Problem Details standard for structured error responses.
 * Combines RFC 9457 compliance with Stripe-style developer experience.
 *
 * @see https://www.rfc-editor.org/rfc/rfc9457.html
 * @see https://stripe.com/docs/api/errors
 */

/**
 * Problem Details Interface (RFC 9457)
 *
 * Standard fields defined by RFC 9457:
 * - type: URI reference identifying the problem type
 * - title: Short, human-readable summary
 * - status: HTTP status code
 * - detail: Human-readable explanation
 * - instance: URI reference identifying the specific occurrence
 *
 * Extensions (custom fields):
 * - code: Machine-readable error code (namespaced)
 * - request_id: Unique request identifier (Stripe-style)
 * - timestamp: ISO 8601 timestamp
 * - context: Additional context data
 * - suggestions: Client-facing suggestions
 * - docs_url: Link to error documentation
 */
export interface ProblemDetails {
	// RFC 9457 standard fields
	type: string; // URI to error documentation
	title: string; // Short, human-readable summary
	status: number; // HTTP status code
	detail: string; // Human-readable explanation
	instance: string; // URI of request that caused error

	// Extensions (custom fields allowed by RFC 9457)
	code: string; // Machine-readable error code (namespaced)
	request_id: string; // Unique request identifier
	timestamp: string; // ISO 8601 timestamp
	context?: Record<string, any>; // Additional context
	suggestions?: string[]; // Client-facing suggestions
	docs_url?: string; // Link to documentation
}

/**
 * Error Response Parameters
 */
export interface ErrorResponseParams {
	code: string; // Namespaced error code (e.g., 'auth.invalid_credentials')
	status: number; // HTTP status code
	title: string; // Short summary
	detail: string; // Detailed message
	instance: string; // Request path
	request_id: string; // Request ID
	context?: Record<string, any>; // Optional context
	suggestions?: string[]; // Optional suggestions
}

/**
 * Error Response Class
 *
 * Implements RFC 9457 Problem Details with extensions.
 *
 * Example:
 * ```typescript
 * const error = new ErrorResponse({
 *   code: 'auth.invalid_credentials',
 *   status: 401,
 *   title: 'Invalid Credentials',
 *   detail: 'The email or password you entered is incorrect',
 *   instance: '/api/v1/auth/login',
 *   request_id: 'req_2JfK9x8Pq1ZmN3',
 *   suggestions: ['Check your email and password']
 * });
 * ```
 */
export class ErrorResponse implements ProblemDetails {
	type: string;
	title: string;
	status: number;
	detail: string;
	instance: string;
	code: string;
	request_id: string;
	timestamp: string;
	context?: Record<string, any>;
	suggestions?: string[];
	docs_url?: string;

	constructor(params: ErrorResponseParams) {
		this.code = params.code;
		this.status = params.status;
		this.title = params.title;
		this.detail = params.detail;
		this.instance = params.instance;
		this.request_id = params.request_id;
		this.timestamp = new Date().toISOString();
		this.context = params.context;
		this.suggestions = params.suggestions;

		// Generate type URL (RFC 9457 requirement)
		// Format: https://api.xidoke.com/errors/{domain}/{category}/{specific}
		// Example: auth.invalid_credentials → https://api.xidoke.com/errors/auth/invalid-credentials
		this.type = this.generateTypeUrl(params.code);

		// Generate documentation URL (Stripe-style)
		// Example: https://docs.xidoke.com/errors/auth-invalid-credentials
		this.docs_url = this.generateDocsUrl(params.code);
	}

	/**
	 * Generate RFC 9457 type URL from error code
	 *
	 * Converts namespaced code to URL path:
	 * - auth.invalid_credentials → /errors/auth/invalid-credentials
	 * - validation.invalid_url → /errors/validation/invalid-url
	 */
	private generateTypeUrl(code: string): string {
		const path = code.replace(/\./g, "/").replace(/_/g, "-");
		return `https://api.xidoke.com/errors/${path}`;
	}

	/**
	 * Generate documentation URL from error code
	 *
	 * Converts namespaced code to docs path:
	 * - auth.invalid_credentials → /errors/auth-invalid-credentials
	 */
	private generateDocsUrl(code: string): string {
		const path = code.replace(/\./g, "-").replace(/_/g, "-");
		return `https://docs.xidoke.com/errors/${path}`;
	}

	/**
	 * Convert to JSON (for HTTP response)
	 *
	 * Returns plain object with all fields.
	 * Compatible with Express `res.json()`.
	 */
	toJSON(): ProblemDetails {
		return {
			type: this.type,
			title: this.title,
			status: this.status,
			detail: this.detail,
			instance: this.instance,
			code: this.code,
			request_id: this.request_id,
			timestamp: this.timestamp,
			...(this.context && { context: this.context }),
			...(this.suggestions && { suggestions: this.suggestions }),
			...(this.docs_url && { docs_url: this.docs_url }),
		};
	}
}
