import { Injectable, Logger } from "@nestjs/common";
import {
	LinkDisabledException,
	LinkExpiredException,
	LinkNotFoundException,
} from "@xidoke/api-standards";
// Value imports for NestJS Dependency Injection (NOT type imports!)
import { LocalCacheService } from "../../infrastructure/cache/local-cache.service";
import { PrismaService } from "../../infrastructure/database/prisma.service";
import { MetricsService } from "../../infrastructure/monitoring/metrics.service";

interface CachedLink {
	longUrl: string;
	linkId: bigint;
	status: string;
}

/**
 * Redirect Service
 * Handles short code resolution and click tracking
 * Performance critical - uses multi-tier caching
 */
@Injectable()
export class RedirectService {
	private readonly logger = new Logger(RedirectService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly cache: LocalCacheService,
		private readonly metrics: MetricsService,
	) {}

	/**
	 * Resolve short code to long URL
	 *
	 * Performance-critical method that resolves a short code to its long URL.
	 * Uses multi-tier caching strategy for optimal latency:
	 * - **L1 (Local Cache)**: In-memory LRU cache per API instance (~1ms latency, 20-30% hit rate)
	 * - **L2 (Redis)**: Shared cache across all instances (~2-5ms latency, 60-70% hit rate) - TODO: Implement
	 * - **L3 (PostgreSQL)**: Source of truth (~10-50ms latency, 10% cache miss)
	 *
	 * **Target Performance**: <20ms p50 latency for redirect endpoint
	 *
	 * Validates link status and expiration before returning URL.
	 *
	 * @param shortCode - Short code to resolve (e.g., 'abc123')
	 * @returns Long URL and link ID for tracking
	 * @throws {LinkNotFoundException} If short code does not exist or is deleted
	 * @throws {LinkExpiredException} If link has expired (returns HTTP 410)
	 * @throws {LinkDisabledException} If link is disabled (returns HTTP 403)
	 *
	 * @example
	 * ```typescript
	 * const result = await redirectService.resolveShortCode('abc123');
	 *
	 * // Result:
	 * // {
	 * //   longUrl: 'https://example.com/page',
	 * //   linkId: 123456789n
	 * // }
	 * ```
	 */
	async resolveShortCode(
		shortCode: string,
	): Promise<{ longUrl: string; linkId: bigint }> {
		const startTime = Date.now();

		try {
			// L1: Check local cache (in-memory, 50ms TTL)
			const cacheKey = `link:${shortCode}`;
			const cached = this.cache.get<CachedLink>(cacheKey);

			if (cached) {
				this.metrics.cacheHit("l1");
				this.metrics.redirectLatency(Date.now() - startTime);
				return { longUrl: cached.longUrl, linkId: cached.linkId };
			}

			// L2: Database lookup (TODO: Add Redis L2 cache)
			this.metrics.cacheMiss();
			const link = await this.prisma.link.findUnique({
				where: { shortCode },
				select: {
					id: true,
					longUrl: true,
					status: true,
					expiresAt: true,
				},
			});

			if (!link) {
				throw new LinkNotFoundException(shortCode);
			}

			// Check if link is expired
			if (link.expiresAt && new Date() > link.expiresAt) {
				throw new LinkExpiredException(shortCode, {
					expiresAt: link.expiresAt.toISOString(),
				});
			}

			// Check if link is disabled
			if (link.status === "DISABLED") {
				throw new LinkDisabledException(shortCode);
			}

			// Check if link is deleted
			if (link.status === "DELETED") {
				throw new LinkNotFoundException(shortCode);
			}

			// Cache the result
			const cacheValue: CachedLink = {
				longUrl: link.longUrl,
				linkId: link.id,
				status: link.status,
			};
			this.cache.set(cacheKey, cacheValue, 50); // 50ms TTL

			this.metrics.redirectLatency(Date.now() - startTime);

			return { longUrl: link.longUrl, linkId: link.id };
		} catch (error) {
			this.metrics.redirectLatency(Date.now() - startTime);
			throw error;
		}
	}

	/**
	 * Track click event for analytics
	 *
	 * Asynchronously increments click count for a link. This is a fire-and-forget
	 * operation that does not block the redirect response. Failures are logged
	 * but do not affect the redirect flow.
	 *
	 * **Future Enhancement**: Click events will be published to Kafka for
	 * comprehensive analytics processing (geo-location, device type, referrer, etc.).
	 *
	 * @param linkId - Link ID to track
	 * @param metadata - Click metadata (IP address, user agent, referrer)
	 * @returns Promise that resolves when tracking is complete (does not throw)
	 *
	 * @example
	 * ```typescript
	 * // Fire-and-forget click tracking
	 * redirectService.trackClick(123456789n, {
	 *   ipAddress: '192.168.1.1',
	 *   userAgent: 'Mozilla/5.0...',
	 *   referer: 'https://google.com'
	 * }).catch(err => {
	 *   // Errors are logged internally, no need to handle
	 * });
	 * ```
	 */
	async trackClick(
		linkId: bigint,
		_metadata: {
			ipAddress: string;
			userAgent?: string;
			referer?: string;
		},
	): Promise<void> {
		try {
			// Increment click count in database
			await this.prisma.link.update({
				where: { id: linkId },
				data: {
					clickCount: { increment: 1 },
				},
			});

			// TODO: Publish click event to Kafka for analytics
			// Click tracking is async fire-and-forget, no need to log success
		} catch (error) {
			// Log error but don't throw (fire-and-forget)
			const errorMessage = error instanceof Error ? error.stack : String(error);
			this.logger.error(
				`Failed to track click for link ${linkId.toString()}`,
				errorMessage,
			);
			this.metrics.errorOccurred("click_tracking_failed", "/redirect");
		}
	}
}
