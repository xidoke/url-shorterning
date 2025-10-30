import { Controller, Get, Logger, Param, Req, Res } from "@nestjs/common";
import {
	ApiNotFoundResponse,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { Public } from "@xidoke/auth";
import type { Request, Response } from "express";
import { ErrorResponse } from "../../infrastructure/api-docs/types/response-types";
import { MetricsService } from "../../infrastructure/monitoring/metrics.service";
import { ShortCodeParamDto } from "./dto/short-code.dto";
import { RedirectService } from "./redirect.service";

/**
 * Redirect Controller
 * Handles short URL redirects (performance critical)
 */
@ApiTags("Redirect")
@Controller()
export class RedirectController {
	private readonly logger = new Logger(RedirectController.name);

	constructor(
		private readonly redirectService: RedirectService,
		private readonly metricsService: MetricsService,
	) {}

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
		description:
			"The short code to redirect (alphanumeric with hyphens/underscores, 3-20 characters)",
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
		@Param() params: ShortCodeParamDto,
		@Req() req: Request,
		@Res() res: Response,
	) {
		const { shortCode } = params;
		const startTime = Date.now();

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
				const errorMessage = err instanceof Error ? err.stack : String(err);
				this.logger.error(
					`Click tracking failed for ${shortCode}`,
					errorMessage,
				);
				this.metricsService.errorOccurred("click_tracking_failed", "/redirect");
			});

		// Record latency metric (always record, histogram handles distribution)
		const latency = Date.now() - startTime;
		this.metricsService.redirectLatency(latency);

		// 302 redirect (temporary - allows tracking)
		// Let global exception filter handle errors
		return res.redirect(302, longUrl);
	}
}
