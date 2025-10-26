import type { NextFunction, Request, Response } from "express";
import { Injectable, type NestMiddleware } from "@nestjs/common";
import { nanoid } from "nanoid";

/**
 * Request ID Middleware
 *
 * Generates a unique Stripe-style request ID for every request.
 * Request ID format: `req_{16_character_nanoid}`
 *
 * Usage:
 * - Attached to request object as `request.id`
 * - Returned in `X-Request-ID` response header
 * - Used for debugging, logging, and support
 *
 * Example: `req_2JfK9x8Pq1ZmN3AB`
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
	use(req: Request, res: Response, next: NextFunction) {
		// Check if request ID already exists (e.g., from load balancer)
		const existingId = req.headers["x-request-id"] as string;

		// Generate Stripe-style request ID: req_{nanoid}
		const requestId = existingId || `req_${nanoid(16)}`;

		// Attach to request for use in controllers, services, loggers
		(req as any).id = requestId;
		(req as any).requestId = requestId; // Backwards compatibility

		// Return in response headers for client-side debugging
		res.setHeader("X-Request-ID", requestId);

		next();
	}
}
