import { Injectable } from "@nestjs/common";
import { Counter, Histogram, Registry } from "prom-client";

/**
 * Metrics Service
 * Prometheus metrics collection for production observability
 */
@Injectable()
export class MetricsService {
	private readonly registry: Registry;
	private readonly linkCreationCounter: Counter;
	private readonly redirectLatencyHistogram: Histogram;
	private readonly errorCounter: Counter;
	private readonly cacheHitCounter: Counter;
	private readonly cacheMissCounter: Counter;

	constructor() {
		this.registry = new Registry();

		// Link creation counter
		this.linkCreationCounter = new Counter({
			name: "links_created_total",
			help: "Total number of links created",
			labelNames: ["tier", "custom_alias"],
			registers: [this.registry],
		});

		// Redirect latency histogram
		this.redirectLatencyHistogram = new Histogram({
			name: "redirect_latency_seconds",
			help: "Redirect endpoint latency in seconds",
			buckets: [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.5],
			registers: [this.registry],
		});

		// Error counter
		this.errorCounter = new Counter({
			name: "errors_total",
			help: "Total errors by type",
			labelNames: ["type", "endpoint"],
			registers: [this.registry],
		});

		// Cache hit counter
		this.cacheHitCounter = new Counter({
			name: "cache_hits_total",
			help: "Total cache hits",
			labelNames: ["tier"],
			registers: [this.registry],
		});

		// Cache miss counter
		this.cacheMissCounter = new Counter({
			name: "cache_misses_total",
			help: "Total cache misses",
			registers: [this.registry],
		});
	}

	/**
	 * Record cache hit
	 */
	cacheHit(tier: string): void {
		this.cacheHitCounter.inc({ tier });
	}

	/**
	 * Record cache miss
	 */
	cacheMiss(): void {
		this.cacheMissCounter.inc();
	}

	/**
	 * Record redirect latency
	 */
	redirectLatency(latencyMs: number): void {
		this.redirectLatencyHistogram.observe(latencyMs / 1000);
	}

	/**
	 * Record link creation
	 */
	linkCreated(tier: string, hasCustomAlias: boolean): void {
		this.linkCreationCounter.inc({
			tier,
			custom_alias: hasCustomAlias.toString(),
		});
	}

	/**
	 * Record error occurrence
	 */
	errorOccurred(type: string, endpoint: string): void {
		this.errorCounter.inc({ type, endpoint });
	}

	/**
	 * Get metrics in Prometheus format
	 */
	async getMetrics(): Promise<string> {
		return this.registry.metrics();
	}
}
