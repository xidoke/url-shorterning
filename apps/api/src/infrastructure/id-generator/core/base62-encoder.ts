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
	private readonly charIndex: Map<string, number>;

	constructor(
		charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
		defaultLength = 7,
	) {
		// Validate charset for true Base62 semantics
		if (charset.length !== 62) {
			throw new RangeError(
				`charset must be 62 characters for Base62 (got ${charset.length})`,
			);
		}
		if (new Set(charset).size !== charset.length) {
			throw new RangeError("charset must contain unique characters");
		}

		// Validate defaultLength
		if (!Number.isInteger(defaultLength) || defaultLength <= 0) {
			throw new RangeError(
				`defaultLength must be a positive integer (got ${defaultLength})`,
			);
		}

		this.charset = charset;
		this.base = BigInt(charset.length);
		this.defaultLength = defaultLength;

		// Precompute char→index map for O(1) decode lookups
		this.charIndex = new Map([...charset].map((ch, i) => [ch, i]));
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

		// Use array to avoid O(n^2) string prepends
		const chars: string[] = [];
		let num = id;

		while (num > 0n) {
			const remainder = Number(num % this.base);
			const char = this.charset[remainder];
			if (char === undefined) {
				throw new Error(
					`Invalid remainder ${remainder} for charset of length ${this.charset.length}`,
				);
			}
			chars.push(char);
			num = num / this.base;
		}

		// Reverse to get correct order and pad
		const result = chars.reverse().join("");
		return result.padStart(this.defaultLength, "0");
	}

	/**
	 * Decode a Base62 string to numeric ID
	 */
	decode(shortCode: string): bigint {
		let id = 0n;

		for (const char of shortCode) {
			const index = this.charIndex.get(char);
			if (index === undefined) {
				throw new RangeError(`Invalid character in short code: ${char}`);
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
			const char = this.charset[randomIndex];
			if (char === undefined) {
				throw new Error(
					`Invalid random index ${randomIndex} for charset of length ${this.charset.length}`,
				);
			}
			result += char;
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
