/**
 * Unit tests for Base62Service (NestJS Wrapper)
 * Tests NestJS integration and dependency injection
 * Core logic is tested in core/base62-encoder.spec.ts
 */

import { Test, type TestingModule } from '@nestjs/testing';
import { SHORT_CODE } from '@xidoke/types';
import { Base62Service } from './base62.service';

describe('Base62Service (NestJS Wrapper)', () => {
  let service: Base62Service;
  const CHARSET = SHORT_CODE.CHARSET;
  const DEFAULT_LENGTH = SHORT_CODE.DEFAULT_LENGTH;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [Base62Service],
    }).compile();

    service = module.get<Base62Service>(Base62Service);
  });

  describe('NestJS Dependency Injection', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });

    it('should create service with project configuration', () => {
      // Service should be created successfully with config from @xidoke/types
      expect(service).toBeInstanceOf(Base62Service);
    });
  });

  describe('Method delegation to core', () => {
    it('should encode via core encoder', () => {
      const result = service.encode(0n);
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
        expect(service.encode(input)).toBe(expected);
      }
    });

    it('should decode via core encoder', () => {
      const zeros = '0'.repeat(DEFAULT_LENGTH);
      expect(service.decode(zeros)).toBe(0n);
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
        expect(service.decode(input)).toBe(expected);
      }
    });

    it('should generate random codes via core encoder', () => {
      const code = service.generateRandom();
      expect(code.length).toBe(DEFAULT_LENGTH);
      expect(code).toMatch(/^[0-9A-Za-z]+$/);
    });

    it('should generate random codes of custom length', () => {
      const lengths = [3, 5, 7, 10];

      for (const length of lengths) {
        const code = service.generateRandom(length);
        expect(code.length).toBe(length);
      }
    });
  });

  describe('Integration tests', () => {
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
      ];

      for (const value of testValues) {
        const encoded = service.encode(value);
        const decoded = service.decode(encoded);
        expect(decoded).toBe(value);
      }
    });

    it('should only use characters from CHARSET', () => {
      const testCases = [1n, 100n, 1000n, 100000n, 1000000n];

      for (const num of testCases) {
        const encoded = service.encode(num);
        for (const char of encoded) {
          expect(CHARSET).toContain(char);
        }
      }
    });

    it('should generate decodable random codes', () => {
      const codes = Array.from({ length: 10 }, () => service.generateRandom());

      for (const code of codes) {
        expect(() => service.decode(code)).not.toThrow();
        const decoded = service.decode(code);
        expect(typeof decoded).toBe('bigint');
      }
    });

    it('should throw error for invalid characters in decode', () => {
      const invalidCodes = ['ABC!DEF', 'test@123', '12-34'];

      for (const code of invalidCodes) {
        expect(() => service.decode(code)).toThrow(/Invalid character/);
      }
    });

    it('should handle Snowflake ID range', () => {
      // Typical Snowflake ID range
      const snowflakeIds = [
        BigInt('1704067200000') << 23n,
        (BigInt('1704067200000') + BigInt(1000000)) << 23n,
      ];

      for (const id of snowflakeIds) {
        const encoded = service.encode(id);
        const decoded = service.decode(encoded);
        expect(decoded).toBe(id);
      }
    });
  });
});
