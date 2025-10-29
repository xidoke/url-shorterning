/**
 * Unit tests for Base62Encoder (Core)
 * Tests pure TypeScript implementation without framework dependencies
 */

import { Base62Encoder } from './base62-encoder';

describe('Base62Encoder (Core)', () => {
  let encoder: Base62Encoder;
  const CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const DEFAULT_LENGTH = 7;

  beforeEach(() => {
    encoder = new Base62Encoder(CHARSET, DEFAULT_LENGTH);
  });

  describe('encode', () => {
    it('should encode 0 as padded zeros', () => {
      const result = encoder.encode(0n);
      expect(result).toBe('0'.repeat(DEFAULT_LENGTH));
      expect(result.length).toBe(DEFAULT_LENGTH);
    });

    it('should encode small numbers correctly', () => {
      const testCases = [
        { input: 1n, expected: '0000001' },
        { input: 9n, expected: '0000009' },
        { input: 10n, expected: '000000A' },
        { input: 35n, expected: '000000Z' },
        { input: 36n, expected: '000000a' },
        { input: 61n, expected: '000000z' },
      ];

      for (const { input, expected } of testCases) {
        expect(encoder.encode(input)).toBe(expected);
      }
    });

    it('should encode large numbers correctly', () => {
      const large = 123456789n;
      const encoded = encoder.encode(large);

      expect(encoded.length).toBe(DEFAULT_LENGTH);
      expect(encoded).toMatch(/^[0-9A-Za-z]+$/);
    });

    it('should encode very large numbers', () => {
      const veryLarge = 999999999999n;
      const encoded = encoder.encode(veryLarge);

      expect(encoded).toMatch(/^[0-9A-Za-z]+$/);
      // Should be padded to default length or longer
      expect(encoded.length).toBeGreaterThanOrEqual(DEFAULT_LENGTH);
    });

    it('should pad short results to default length', () => {
      const testCases = [1n, 10n, 100n, 1000n];

      for (const num of testCases) {
        const encoded = encoder.encode(num);
        expect(encoded.length).toBe(DEFAULT_LENGTH);
        expect(encoded).toMatch(/^0+[0-9A-Za-z]+$/);
      }
    });

    it('should encode powers of 62 correctly', () => {
      const base = 62n;
      const testCases = [
        base ** 1n,
        base ** 2n,
        base ** 3n,
      ];

      for (const num of testCases) {
        const encoded = encoder.encode(num);
        expect(encoded).toMatch(/^[0-9A-Za-z]+$/);
      }
    });

    it('should only use characters from CHARSET', () => {
      const testCases = [1n, 100n, 1000n, 100000n, 1000000n];

      for (const num of testCases) {
        const encoded = encoder.encode(num);
        for (const char of encoded) {
          expect(CHARSET).toContain(char);
        }
      }
    });

    it('should handle bigint max values', () => {
      const bigNum = BigInt(Number.MAX_SAFE_INTEGER);
      const encoded = encoder.encode(bigNum);

      expect(encoded).toMatch(/^[0-9A-Za-z]+$/);
      expect(encoded.length).toBeGreaterThan(0);
    });
  });

  describe('decode', () => {
    it('should decode padded zeros to 0', () => {
      const zeros = '0'.repeat(DEFAULT_LENGTH);
      expect(encoder.decode(zeros)).toBe(0n);
    });

    it('should decode small numbers correctly', () => {
      const testCases = [
        { input: '0000001', expected: 1n },
        { input: '0000009', expected: 9n },
        { input: '000000A', expected: 10n },
        { input: '000000Z', expected: 35n },
        { input: '000000a', expected: 36n },
        { input: '000000z', expected: 61n },
      ];

      for (const { input, expected } of testCases) {
        expect(encoder.decode(input)).toBe(expected);
      }
    });

    it('should decode large numbers correctly', () => {
      const original = 123456789n;
      const encoded = encoder.encode(original);
      const decoded = encoder.decode(encoded);

      expect(decoded).toBe(original);
    });

    it('should throw error for invalid characters', () => {
      const invalidCodes = ['ABC!DEF', 'test@123', '12-34', '+++++'];

      for (const code of invalidCodes) {
        expect(() => encoder.decode(code)).toThrow(/Invalid character/);
      }
    });

    it('should handle codes without padding', () => {
      const testCases = ['1', 'A', 'z', '10', 'ABC'];

      for (const code of testCases) {
        const decoded = encoder.decode(code);
        expect(decoded).toBeGreaterThanOrEqual(0n);
      }
    });

    it('should be case-sensitive', () => {
      const lower = encoder.decode('a');
      const upper = encoder.decode('A');

      expect(lower).not.toBe(upper);
      expect(lower).toBe(36n); // 'a' is at index 36
      expect(upper).toBe(10n); // 'A' is at index 10
    });

    it('should handle long codes', () => {
      const longCode = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefg';
      const decoded = encoder.decode(longCode);

      expect(decoded).toBeGreaterThan(0n);
      expect(typeof decoded).toBe('bigint');
    });
  });

  describe('encode/decode round-trip', () => {
    it('should preserve values through encode/decode cycle', () => {
      const testValues = [
        0n,
        1n,
        10n,
        100n,
        1000n,
        10000n,
        100000n,
        1000000n,
        123456789n,
        999999999999n,
      ];

      for (const value of testValues) {
        const encoded = encoder.encode(value);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(value);
      }
    });

    it('should handle Snowflake ID range', () => {
      // Typical Snowflake ID range
      const snowflakeIds = [
        BigInt('1704067200000') << 23n, // Min
        (BigInt('1704067200000') + BigInt(1000000)) << 23n, // Mid
        (BigInt('1704067200000') + BigInt(10000000)) << 23n, // Large
      ];

      for (const id of snowflakeIds) {
        const encoded = encoder.encode(id);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(id);
      }
    });

    it('should preserve all charset characters', () => {
      const indices = [0, 9, 10, 35, 36, 61]; // 0, 9, A, Z, a, z

      for (const index of indices) {
        const value = BigInt(index);
        const encoded = encoder.encode(value);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(value);
      }
    });

    it('should handle random large values', () => {
      for (let i = 0; i < 100; i++) {
        const random = BigInt(Math.floor(Math.random() * 1000000000));
        const encoded = encoder.encode(random);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(random);
      }
    });
  });

  describe('generateRandom', () => {
    it('should generate random code of default length', () => {
      const code = encoder.generateRandom();
      expect(code.length).toBe(DEFAULT_LENGTH);
    });

    it('should generate random code of custom length', () => {
      const lengths = [3, 5, 7, 10, 20];

      for (const length of lengths) {
        const code = encoder.generateRandom(length);
        expect(code.length).toBe(length);
      }
    });

    it('should only use characters from CHARSET', () => {
      const code = encoder.generateRandom(100);

      for (const char of code) {
        expect(CHARSET).toContain(char);
      }
    });

    it('should generate different codes', () => {
      const codes = new Set<string>();
      const count = 1000;

      for (let i = 0; i < count; i++) {
        codes.add(encoder.generateRandom());
      }

      // Should have high uniqueness (allow for some collisions in random)
      expect(codes.size).toBeGreaterThan(count * 0.99);
    });

    it('should generate codes with good distribution', () => {
      const charCounts = new Map<string, number>();

      // Generate many codes
      for (let i = 0; i < 1000; i++) {
        const code = encoder.generateRandom(10);
        for (const char of code) {
          charCounts.set(char, (charCounts.get(char) || 0) + 1);
        }
      }

      // Should use multiple different characters
      expect(charCounts.size).toBeGreaterThan(30);
    });

    it('should handle edge case lengths', () => {
      expect(encoder.generateRandom(1).length).toBe(1);
      expect(encoder.generateRandom(100).length).toBe(100);
    });

    it('should generate decodable codes', () => {
      const codes = Array.from({ length: 10 }, () => encoder.generateRandom());

      for (const code of codes) {
        // Should be decodable without error
        expect(() => encoder.decode(code)).not.toThrow();
        const decoded = encoder.decode(code);
        expect(typeof decoded).toBe('bigint');
      }
    });
  });

  describe('Custom configuration', () => {
    it('should reject charset with incorrect length', () => {
      const invalidCharset = '0123456789ABCDEF'; // Only 16 chars, not 62
      expect(() => new Base62Encoder(invalidCharset, 8)).toThrow(RangeError);
      expect(() => new Base62Encoder(invalidCharset, 8)).toThrow(
        'charset must be 62 characters for Base62'
      );
    });

    it('should reject charset with duplicate characters', () => {
      // Valid 62-char charset but with '0' appearing twice (at start and end)
      const duplicateCharset = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxy0';
      expect(() => new Base62Encoder(duplicateCharset, 7)).toThrow(RangeError);
      expect(() => new Base62Encoder(duplicateCharset, 7)).toThrow(
        'charset must contain unique characters'
      );
    });

    it('should reject invalid defaultLength', () => {
      expect(() => new Base62Encoder(CHARSET, 0)).toThrow(RangeError);
      expect(() => new Base62Encoder(CHARSET, -5)).toThrow(RangeError);
      expect(() => new Base62Encoder(CHARSET, 3.5)).toThrow(RangeError);
    });

    it('should support custom default length', () => {
      const customEncoder = new Base62Encoder(CHARSET, 10);

      const encoded = customEncoder.encode(123n);
      expect(encoded.length).toBe(10);
    });

    it('should expose charset via getter', () => {
      expect(encoder.getCharset()).toBe(CHARSET);
    });

    it('should expose default length via getter', () => {
      expect(encoder.getDefaultLength()).toBe(DEFAULT_LENGTH);
    });
  });

  describe('CHARSET configuration', () => {
    it('should use correct charset', () => {
      const expectedCharset = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

      // Encode all indices to verify charset
      for (let i = 0; i < expectedCharset.length; i++) {
        const encoded = encoder.encode(BigInt(i));
        const lastChar = encoded[encoded.length - 1];
        expect(lastChar).toBe(expectedCharset[i]);
      }
    });

    it('should have 62 characters in charset', () => {
      expect(CHARSET.length).toBe(62);
    });

    it('should have unique characters in charset', () => {
      const chars = new Set(CHARSET.split(''));
      expect(chars.size).toBe(62);
    });
  });

  describe('Padding behavior', () => {
    it('should pad to exact default length for small numbers', () => {
      const small = 1n;
      const encoded = encoder.encode(small);
      expect(encoded).toBe('0000001');
      expect(encoded.length).toBe(DEFAULT_LENGTH);
    });

    it('should allow longer codes for large numbers', () => {
      // A number that needs more than 7 characters
      const large = 62n ** 10n; // Needs 10 digits in base62
      const encoded = encoder.encode(large);
      expect(encoded.length).toBeGreaterThan(DEFAULT_LENGTH);
    });

    it('should not truncate large numbers', () => {
      const large = 999999999999999n;
      const encoded = encoder.encode(large);
      const decoded = encoder.decode(encoded);
      expect(decoded).toBe(large);
    });
  });

  describe('Performance', () => {
    it('should encode quickly', () => {
      const start = Date.now();
      const count = 10000;

      for (let i = 0; i < count; i++) {
        encoder.encode(BigInt(i));
      }

      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Should complete in < 1 second
    });

    it('should decode quickly', () => {
      const codes = Array.from({ length: 1000 }, (_, i) =>
        encoder.encode(BigInt(i))
      );

      const start = Date.now();

      for (const code of codes) {
        encoder.decode(code);
      }

      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // Should complete in < 100ms
    });

    it('should generate random codes quickly', () => {
      const start = Date.now();
      const count = 10000;

      for (let i = 0; i < count; i++) {
        encoder.generateRandom();
      }

      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Should complete in < 1 second
    });
  });

  describe('Edge cases', () => {
    it('should throw RangeError for negative bigint', () => {
      const negativeValues = [-1n, -100n, -999999n];

      for (const value of negativeValues) {
        expect(() => encoder.encode(value)).toThrow(RangeError);
        expect(() => encoder.encode(value)).toThrow('Cannot encode negative bigint');
      }
    });

    it('should handle consecutive numbers', () => {
      const codes: string[] = [];

      for (let i = 0; i < 100; i++) {
        codes.push(encoder.encode(BigInt(i)));
      }

      // All codes should be unique
      const uniqueCodes = new Set(codes);
      expect(uniqueCodes.size).toBe(100);
    });

    it('should handle powers of base', () => {
      const powers = [62n, 62n ** 2n, 62n ** 3n, 62n ** 4n];

      for (const power of powers) {
        const encoded = encoder.encode(power);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(power);
      }
    });

    it('should handle boundary values', () => {
      const boundaries = [
        0n,
        1n,
        61n, // Last single char
        62n, // First two chars
        62n ** 2n - 1n,
        62n ** 2n,
        BigInt(Number.MAX_SAFE_INTEGER),
      ];

      for (const value of boundaries) {
        const encoded = encoder.encode(value);
        const decoded = encoder.decode(encoded);
        expect(decoded).toBe(value);
      }
    });

    it('should handle empty string decode', () => {
      expect(encoder.decode('')).toBe(0n);
    });

    it('should handle single character codes', () => {
      const singleChars = ['0', '9', 'A', 'Z', 'a', 'z'];

      for (const char of singleChars) {
        expect(() => encoder.decode(char)).not.toThrow();
        const decoded = encoder.decode(char);
        expect(decoded).toBeGreaterThanOrEqual(0n);
        expect(decoded).toBeLessThan(62n);
      }
    });
  });

  describe('Integration with real-world scenarios', () => {
    it('should handle typical Snowflake IDs from production', () => {
      // Simulate realistic Snowflake IDs
      const epoch = BigInt(1704067200000);
      const timestamp = BigInt(Date.now()) - epoch;
      const region = 1n;
      const worker = 100n;
      const sequence = 42n;

      const snowflakeId =
        (timestamp << 23n) |
        (region << 20n) |
        (worker << 10n) |
        sequence;

      const shortCode = encoder.encode(snowflakeId);
      const decoded = encoder.decode(shortCode);

      expect(decoded).toBe(snowflakeId);
      expect(shortCode.length).toBeGreaterThanOrEqual(DEFAULT_LENGTH);
    });

    it('should create URL-safe codes', () => {
      const codes = Array.from({ length: 100 }, () =>
        encoder.generateRandom()
      );

      for (const code of codes) {
        // Should not contain URL-unsafe characters
        expect(code).not.toMatch(/[^0-9A-Za-z]/);
      }
    });

    it('should maintain consistency across multiple encodes of same value', () => {
      const value = 123456789n;

      const codes = Array.from({ length: 10 }, () => encoder.encode(value));

      // All encodes of the same value should be identical
      for (const code of codes) {
        expect(code).toBe(codes[0]);
      }
    });
  });
});
