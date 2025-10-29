import { Controller, Get, Param, Req, Res } from "@nestjs/common";
import {
	ApiTags,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiNotFoundResponse,
} from "@nestjs/swagger";
import { Public } from "@xidoke/auth";
import type { Request, Response } from "express";
import { RedirectService } from "./redirect.service";
import { ErrorResponse } from "../../infrastructure/api-docs/types/response-types";

/**
 * Redirect Controller
 * Handles short URL redirects (performance critical)
 */
@ApiTags("Redirect")
@Controller()
export class RedirectController {
	constructor(private readonly redirectService: RedirectService) {}

	/**
	 * Redirect short code to long URL
	 * This is the most critical endpoint - must be fast!
	 * Public endpoint - no authentication required
	 */
	@Get(":shortCode")
	@Public()
	@ApiOperation({
		summary: "Redirect to long URL (public endpoint)",
		description:
			"Redirects a short code to its original long URL using HTTP 302 (temporary redirect). This is the highest-traffic endpoint and is optimized for <20ms p50 latency using multi-tier caching (L1: in-memory, L2: Redis, L3: PostgreSQL). Click tracking is performed asynchronously. No authentication required.",
	})
	@ApiParam({
		name: "shortCode",
		type: String,
		description: "The short code to redirect (alphanumeric, 6-10 characters)",
		example: "abc123",
	})
	@ApiResponse({
		status: 302,
		description: "Redirect to long URL",
		headers: {
			Location: {
				description: "The original long URL to redirect to",
				schema: {
					type: "string",
					example: "https://www.example.com/very/long/url/path",
				},
			},
		},
	})
	@ApiNotFoundResponse({
		description: "Short code not found, link expired, or link is disabled",
		type: ErrorResponse,
	})
	async redirect(
		@Param("shortCode") shortCode: string,
		@Req() req: Request,
		@Res() res: Response,
	) {
		const startTime = Date.now();

		try {
			// Resolve short code to long URL
			const { longUrl, linkId } =
				await this.redirectService.resolveShortCode(shortCode);

			// Track click asynchronously (fire-and-forget)
			this.redirectService
				.trackClick(linkId, {
					ipAddress: req.ip || "unknown",
					userAgent: req.headers["user-agent"],
					referer: req.headers.referer,
				})
				.catch((err) => {
					// Log error but don't block redirect
					console.error("Click tracking failed:", err);
				});

			// Log performance
			const latency = Date.now() - startTime;
			if (latency > 100) {
				console.warn(`Slow redirect: ${latency}ms for ${shortCode}`);
			}

			// 302 redirect (temporary - allows tracking)
			return res.redirect(302, longUrl);
		} catch (error: unknown) {
			// Let ProblemDetailsFilter handle AppException errors
			// This ensures RFC 9457 compliance and consistent error format
			throw error;
		}
	}
}
