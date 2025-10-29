/**
 * Core ID Generation Logic (Framework Agnostic)
 *
 * This directory contains pure TypeScript implementations without
 * any framework dependencies (NestJS, etc.). These classes can be
 * easily reused in any Node.js environment or even ported to other
 * platforms.
 */

export { Base62Encoder } from "./base62-encoder";
export {
	batchDecodeShortCodes,
	compareSnowflakeIds,
	decodeShortCode,
	decodeSnowflakeId,
	formatSnowflakeInfo,
	type SnowflakeInfo,
} from "./debug-utils";
export { SnowflakeGenerator } from "./snowflake-generator";
