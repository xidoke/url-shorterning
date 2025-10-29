import { randomInt } from "node:crypto";

/**
 * Base62 Encoder (Pure TypeScript - Framework Agnostic)
 * Converts numeric IDs to short alphanumeric strings
 *
 * Base62 uses: 0-9, A-Z, a-z (62 characters)
 * 7 characters can represent ~3.5 trillion IDs
 *
 * @example
 * ```typescript
 * const encoder = new Base62Encoder();
 * const shortCode = encoder.encode(123456789n);
 * const id = encoder.decode(shortCode);
 * const random = encoder.generateRandom(7);
 * ```
 */
export class Base62Encoder {
	private readonly charset: string;
	private readonly base: bigint;
	private readonly defaultLength: number;

	constructor(
		charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
		defaultLength = 7,
	) {
		this.charset = charset;
		this.base = BigInt(charset.length);
		this.defaultLength = defaultLength;
	}

	/**
	 * Encode a numeric ID to Base62 string
	 */
	encode(id: bigint): string {
		if (id < 0n) {
			throw new RangeError(`Cannot encode negative bigint: ${id}`);
		}

		if (id === 0n) {
			return "0".padStart(this.defaultLength, "0");
		}

		let result = "";
		let num = id;

		while (num > 0n) {
			const remainder = Number(num % this.base);
			result = this.charset[remainder] + result;
			num = num / this.base;
		}

		// Pad to default length for consistent short URLs
		return result.padStart(this.defaultLength, "0");
	}

	/**
	 * Decode a Base62 string to numeric ID
	 */
	decode(shortCode: string): bigint {
		let id = 0n;

		for (const char of shortCode) {
			const index = this.charset.indexOf(char);
			if (index === -1) {
				throw new Error(`Invalid character in short code: ${char}`);
			}
			id = id * this.base + BigInt(index);
		}

		return id;
	}

	/**
	 * Generate a random short code (for custom aliases)
	 */
	generateRandom(length = this.defaultLength): string {
		let result = "";
		for (let i = 0; i < length; i++) {
			const randomIndex = randomInt(this.charset.length);
			result += this.charset[randomIndex];
		}
		return result;
	}

	/**
	 * Get the charset being used
	 */
	getCharset(): string {
		return this.charset;
	}

	/**
	 * Get the default length
	 */
	getDefaultLength(): number {
		return this.defaultLength;
	}
}
