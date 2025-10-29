/**
 * Debug Utilities for ID Generation
 * Provides tools to decode and inspect Snowflake IDs and short codes
 */

import type { Base62Encoder } from "./base62-encoder";
import type { SnowflakeGenerator } from "./snowflake-generator";

/**
 * Information extracted from a Snowflake ID
 */
export interface SnowflakeInfo {
	/** Original Snowflake ID */
	id: bigint;
	/** Short code (Base62 encoded) */
	shortCode: string;
	/** Timestamp when ID was generated */
	timestamp: Date;
	/** Region ID (0-7) */
	regionId: bigint;
	/** Worker ID (0-1023) */
	workerId: bigint;
	/** Sequence number (0-1023) */
	sequence: bigint;
	/** Formatted timestamp string */
	timestampStr: string;
	/** Milliseconds since custom epoch */
	millisSinceEpoch: bigint;
}

/**
 * Decode a short code and extract all Snowflake information
 *
 * @param shortCode - Base62 encoded short code
 * @param encoder - Base62Encoder instance
 * @param generator - SnowflakeGenerator instance (for extraction methods)
 * @returns Complete information about the Snowflake ID
 *
 * @example
 * ```typescript
 * const encoder = new Base62Encoder();
 * const generator = new SnowflakeGenerator(1n, 100n);
 * const info = decodeShortCode('ABC1234', encoder, generator);
 * console.log(info.timestamp); // Date object
 * console.log(info.regionId);  // 1n
 * console.log(info.workerId);  // 100n
 * ```
 */
export function decodeShortCode(
	shortCode: string,
	encoder: Base62Encoder,
	generator: SnowflakeGenerator,
): SnowflakeInfo {
	// Decode short code to Snowflake ID
	const id = encoder.decode(shortCode);

	// Extract all components
	const timestamp = generator.extractTimestamp(id);
	const regionId = generator.extractRegionId(id);
	const workerId = generator.extractWorkerId(id);
	const sequence = generator.extractSequence(id);

	// Calculate milliseconds since epoch
	const millisSinceEpoch = id >> 23n;

	return {
		id,
		shortCode,
		timestamp,
		regionId,
		workerId,
		sequence,
		timestampStr: timestamp.toISOString(),
		millisSinceEpoch,
	};
}

/**
 * Decode a Snowflake ID and extract all information
 *
 * @param id - Snowflake ID
 * @param encoder - Base62Encoder instance
 * @param generator - SnowflakeGenerator instance
 * @returns Complete information about the Snowflake ID
 *
 * @example
 * ```typescript
 * const encoder = new Base62Encoder();
 * const generator = new SnowflakeGenerator(1n, 100n);
 * const info = decodeSnowflakeId(123456789n, encoder, generator);
 * console.log(info.shortCode); // Base62 encoded
 * ```
 */
export function decodeSnowflakeId(
	id: bigint,
	encoder: Base62Encoder,
	generator: SnowflakeGenerator,
): SnowflakeInfo {
	const shortCode = encoder.encode(id);
	const timestamp = generator.extractTimestamp(id);
	const regionId = generator.extractRegionId(id);
	const workerId = generator.extractWorkerId(id);
	const sequence = generator.extractSequence(id);
	const millisSinceEpoch = id >> 23n;

	return {
		id,
		shortCode,
		timestamp,
		regionId,
		workerId,
		sequence,
		timestampStr: timestamp.toISOString(),
		millisSinceEpoch,
	};
}

/**
 * Format Snowflake information as a readable string
 *
 * @param info - Snowflake information
 * @returns Formatted string for debugging
 *
 * @example
 * ```typescript
 * const info = decodeShortCode('ABC1234', encoder, generator);
 * console.log(formatSnowflakeInfo(info));
 * // Output:
 * // Snowflake ID: 123456789
 * // Short Code: ABC1234
 * // Timestamp: 2024-01-15T10:30:45.123Z
 * // Region ID: 1
 * // Worker ID: 100
 * // Sequence: 42
 * ```
 */
export function formatSnowflakeInfo(info: SnowflakeInfo): string {
	return `
Snowflake ID: ${info.id}
Short Code: ${info.shortCode}
Timestamp: ${info.timestampStr}
Region ID: ${info.regionId}
Worker ID: ${info.workerId}
Sequence: ${info.sequence}
Millis Since Epoch: ${info.millisSinceEpoch}
`.trim();
}

/**
 * Batch decode multiple short codes
 *
 * @param shortCodes - Array of short codes
 * @param encoder - Base62Encoder instance
 * @param generator - SnowflakeGenerator instance
 * @returns Array of Snowflake information
 *
 * @example
 * ```typescript
 * const codes = ['ABC1234', 'DEF5678'];
 * const infos = batchDecodeShortCodes(codes, encoder, generator);
 * infos.forEach(info => console.log(formatSnowflakeInfo(info)));
 * ```
 */
export function batchDecodeShortCodes(
	shortCodes: string[],
	encoder: Base62Encoder,
	generator: SnowflakeGenerator,
): SnowflakeInfo[] {
	return shortCodes.map((code) => decodeShortCode(code, encoder, generator));
}

/**
 * Compare two Snowflake IDs and show the difference
 *
 * @param id1 - First Snowflake ID
 * @param id2 - Second Snowflake ID
 * @param encoder - Base62Encoder instance
 * @param generator - SnowflakeGenerator instance
 * @returns Object showing differences
 *
 * @example
 * ```typescript
 * const diff = compareSnowflakeIds(id1, id2, encoder, generator);
 * console.log(diff);
 * ```
 */
export function compareSnowflakeIds(
	id1: bigint,
	id2: bigint,
	encoder: Base62Encoder,
	generator: SnowflakeGenerator,
): {
	id1Info: SnowflakeInfo;
	id2Info: SnowflakeInfo;
	timeDiffMs: number;
	sameRegion: boolean;
	sameWorker: boolean;
} {
	const info1 = decodeSnowflakeId(id1, encoder, generator);
	const info2 = decodeSnowflakeId(id2, encoder, generator);

	return {
		id1Info: info1,
		id2Info: info2,
		timeDiffMs: info2.timestamp.getTime() - info1.timestamp.getTime(),
		sameRegion: info1.regionId === info2.regionId,
		sameWorker: info1.workerId === info2.workerId,
	};
}
