import { Controller, Get, Param, Req, Res } from "@nestjs/common";
import { Public } from "@xidoke/auth";
import type { Request, Response } from "express";
import { RedirectService } from "./redirect.service";

/**
 * Redirect Controller
 * Handles short URL redirects (performance critical)
 */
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
