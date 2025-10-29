import { Injectable } from "@nestjs/common";
import { SHORT_CODE } from "@xidoke/types";
import { Base62Encoder } from "./core";

/**
 * NestJS Base62 Service
 * Thin wrapper around Base62Encoder for dependency injection
 *
 * The core logic is in Base62Encoder (framework-agnostic).
 * This service provides NestJS integration with project-specific configuration.
 */
@Injectable()
export class Base62Service {
	private readonly encoder: Base62Encoder;

	constructor() {
		this.encoder = new Base62Encoder(
			SHORT_CODE.CHARSET,
			SHORT_CODE.DEFAULT_LENGTH,
		);
	}

	/**
	 * Encode a numeric ID to Base62 string
	 */
	encode(id: bigint): string {
		return this.encoder.encode(id);
	}

	/**
	 * Decode a Base62 string to numeric ID
	 */
	decode(shortCode: string): bigint {
		return this.encoder.decode(shortCode);
	}

	/**
	 * Generate a random short code (for custom aliases)
	 */
	generateRandom(length: number = SHORT_CODE.DEFAULT_LENGTH): string {
		return this.encoder.generateRandom(length);
	}
}
