import { Inject, Injectable } from "@nestjs/common";
import { SnowflakeGenerator } from "./core";

/**
 * NestJS Snowflake Service
 * Thin wrapper around SnowflakeGenerator for dependency injection
 *
 * The core logic is in SnowflakeGenerator (framework-agnostic).
 * This service provides NestJS integration with environment-based configuration.
 */
@Injectable()
export class SnowflakeService {
	private readonly generator: SnowflakeGenerator;

	constructor(
		@Inject("REGION_ID") regionId: bigint,
		@Inject("WORKER_ID") workerId: bigint,
	) {
		this.generator = new SnowflakeGenerator(regionId, workerId);
	}

	/**
	 * Generate a new Snowflake ID
	 */
	generateId(): bigint {
		return this.generator.generateId();
	}

	/**
	 * Extract timestamp from a Snowflake ID
	 */
	extractTimestamp(id: bigint): Date {
		return this.generator.extractTimestamp(id);
	}

	/**
	 * Extract region ID from a Snowflake ID
	 */
	extractRegionId(id: bigint): bigint {
		return this.generator.extractRegionId(id);
	}

	/**
	 * Extract worker ID from a Snowflake ID
	 */
	extractWorkerId(id: bigint): bigint {
		return this.generator.extractWorkerId(id);
	}

	/**
	 * Extract sequence from a Snowflake ID
	 */
	extractSequence(id: bigint): bigint {
		return this.generator.extractSequence(id);
	}
}
