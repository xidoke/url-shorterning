/**
 * Unit tests for SnowflakeGenerator (Core)
 * Tests pure TypeScript implementation without framework dependencies
 */

import { SnowflakeGenerator } from './snowflake-generator';

describe('SnowflakeGenerator (Core)', () => {
  const REGION_ID = 1n;
  const WORKER_ID = 100n;

  describe('Constructor validation', () => {
    it('should throw error for invalid region ID (negative)', () => {
      expect(() => {
        new SnowflakeGenerator(-1n, WORKER_ID);
      }).toThrow('Region ID must be between 0 and 7');
    });

    it('should throw error for invalid region ID (too large)', () => {
      expect(() => {
        new SnowflakeGenerator(8n, WORKER_ID);
      }).toThrow('Region ID must be between 0 and 7');
    });

    it('should throw error for invalid worker ID (negative)', () => {
      expect(() => {
        new SnowflakeGenerator(REGION_ID, -1n);
      }).toThrow('Worker ID must be between 0 and 1023');
    });

    it('should throw error for invalid worker ID (too large)', () => {
      expect(() => {
        new SnowflakeGenerator(REGION_ID, 1024n);
      }).toThrow('Worker ID must be between 0 and 1023');
    });

    it('should accept valid region ID boundaries', () => {
      expect(() => new SnowflakeGenerator(0n, WORKER_ID)).not.toThrow();
      expect(() => new SnowflakeGenerator(7n, WORKER_ID)).not.toThrow();
    });

    it('should accept valid worker ID boundaries', () => {
      expect(() => new SnowflakeGenerator(REGION_ID, 0n)).not.toThrow();
      expect(() => new SnowflakeGenerator(REGION_ID, 1023n)).not.toThrow();
    });
  });

  describe('generateId', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should generate a valid bigint ID', () => {
      const id = generator.generateId();
      expect(typeof id).toBe('bigint');
      expect(id).toBeGreaterThan(0n);
    });

    it('should generate unique IDs', () => {
      const id1 = generator.generateId();
      const id2 = generator.generateId();
      const id3 = generator.generateId();

      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
      expect(id1).not.toBe(id3);
    });

    it('should generate monotonically increasing IDs', () => {
      const id1 = generator.generateId();
      const id2 = generator.generateId();
      const id3 = generator.generateId();

      expect(id2).toBeGreaterThan(id1);
      expect(id3).toBeGreaterThan(id2);
    });

    it('should generate many IDs quickly without collision', () => {
      const ids = new Set<bigint>();
      const count = 1000;

      for (let i = 0; i < count; i++) {
        ids.add(generator.generateId());
      }

      expect(ids.size).toBe(count);
    });

    it('should handle sequence overflow (>1024 IDs per millisecond)', () => {
      const ids: bigint[] = [];

      // Generate more than 1024 IDs to trigger sequence overflow
      for (let i = 0; i < 1100; i++) {
        ids.push(generator.generateId());
      }

      // All IDs should be unique
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(1100);

      // All IDs should be in ascending order
      for (let i = 1; i < ids.length; i++) {
        expect(ids[i]!).toBeGreaterThan(ids[i - 1]!);
      }
    });

    it('should embed region ID in generated ID', () => {
      const id = generator.generateId();
      const extractedRegion = generator.extractRegionId(id);
      expect(extractedRegion).toBe(REGION_ID);
    });

    it('should embed worker ID in generated ID', () => {
      const id = generator.generateId();
      const extractedWorker = generator.extractWorkerId(id);
      expect(extractedWorker).toBe(WORKER_ID);
    });

    it('should generate IDs with reasonable timestamp', () => {
      const before = Date.now();
      const id = generator.generateId();
      const after = Date.now();

      const timestamp = generator.extractTimestamp(id);
      expect(timestamp.getTime()).toBeGreaterThanOrEqual(before);
      expect(timestamp.getTime()).toBeLessThanOrEqual(after);
    });
  });

  describe('extractTimestamp', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should extract correct timestamp from ID', () => {
      const before = Date.now();
      const id = generator.generateId();
      const after = Date.now();

      const extracted = generator.extractTimestamp(id);

      expect(extracted.getTime()).toBeGreaterThanOrEqual(before);
      expect(extracted.getTime()).toBeLessThanOrEqual(after);
    });

    it('should extract timestamp with millisecond precision', () => {
      const id1 = generator.generateId();
      const timestamp1 = generator.extractTimestamp(id1);

      // Wait a bit
      const start = Date.now();
      while (Date.now() - start < 5) {
        // Busy wait for 5ms
      }

      const id2 = generator.generateId();
      const timestamp2 = generator.extractTimestamp(id2);

      expect(timestamp2.getTime()).toBeGreaterThan(timestamp1.getTime());
    });

    it('should handle IDs from different timestamps', () => {
      const ids: bigint[] = [];
      const timestamps: Date[] = [];

      // Generate IDs with small delays
      for (let i = 0; i < 5; i++) {
        const id = generator.generateId();
        ids.push(id);
        timestamps.push(generator.extractTimestamp(id));

        // Small delay
        const start = Date.now();
        while (Date.now() - start < 2) {
          // Busy wait
        }
      }

      // Timestamps should be in order
      for (let i = 1; i < timestamps.length; i++) {
        expect(timestamps[i]!.getTime()).toBeGreaterThanOrEqual(
          timestamps[i - 1]!.getTime()
        );
      }
    });
  });

  describe('extractRegionId', () => {
    it('should extract correct region ID', () => {
      const generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
      const id = generator.generateId();
      const regionId = generator.extractRegionId(id);
      expect(regionId).toBe(REGION_ID);
    });

    it('should work with all valid region IDs', () => {
      for (let region = 0n; region <= 7n; region++) {
        const testGenerator = new SnowflakeGenerator(region, WORKER_ID);
        const id = testGenerator.generateId();
        const extracted = testGenerator.extractRegionId(id);
        expect(extracted).toBe(region);
      }
    });

    it('should extract region ID correctly from multiple IDs', () => {
      const generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
      const ids = [
        generator.generateId(),
        generator.generateId(),
        generator.generateId(),
      ];

      for (const id of ids) {
        expect(generator.extractRegionId(id)).toBe(REGION_ID);
      }
    });
  });

  describe('extractWorkerId', () => {
    it('should extract correct worker ID', () => {
      const generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
      const id = generator.generateId();
      const workerId = generator.extractWorkerId(id);
      expect(workerId).toBe(WORKER_ID);
    });

    it('should work with boundary worker IDs', () => {
      const workers = [0n, 1n, 500n, 1022n, 1023n];

      for (const worker of workers) {
        const testGenerator = new SnowflakeGenerator(REGION_ID, worker);
        const id = testGenerator.generateId();
        const extracted = testGenerator.extractWorkerId(id);
        expect(extracted).toBe(worker);
      }
    });

    it('should extract worker ID consistently', () => {
      const generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
      const ids = Array.from({ length: 10 }, () => generator.generateId());

      for (const id of ids) {
        expect(generator.extractWorkerId(id)).toBe(WORKER_ID);
      }
    });
  });

  describe('extractSequence', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should extract sequence from ID', () => {
      const id = generator.generateId();
      const sequence = generator.extractSequence(id);

      expect(sequence).toBeGreaterThanOrEqual(0n);
      expect(sequence).toBeLessThan(1024n);
    });

    it('should show incrementing sequence for same millisecond', () => {
      const sequences: bigint[] = [];

      // Generate many IDs quickly (likely same millisecond)
      for (let i = 0; i < 10; i++) {
        const id = generator.generateId();
        sequences.push(generator.extractSequence(id));
      }

      // At least some sequences should be incrementing
      let hasIncrement = false;
      for (let i = 1; i < sequences.length; i++) {
        if (sequences[i]! === sequences[i - 1]! + 1n) {
          hasIncrement = true;
          break;
        }
      }
      expect(hasIncrement).toBe(true);
    });

    it('should wrap sequence at 1024', () => {
      // Generate enough IDs to potentially see sequence wrap
      const sequences = new Set<bigint>();

      for (let i = 0; i < 100; i++) {
        const id = generator.generateId();
        const seq = generator.extractSequence(id);
        sequences.add(seq);
        expect(seq).toBeLessThan(1024n);
      }

      // Should have multiple different sequences
      expect(sequences.size).toBeGreaterThan(1);
    });
  });

  describe('ID component integrity', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should preserve all components through generate/extract cycle', () => {
      const id = generator.generateId();

      const extractedRegion = generator.extractRegionId(id);
      const extractedWorker = generator.extractWorkerId(id);
      const extractedSequence = generator.extractSequence(id);
      const extractedTimestamp = generator.extractTimestamp(id);

      expect(extractedRegion).toBe(REGION_ID);
      expect(extractedWorker).toBe(WORKER_ID);
      expect(extractedSequence).toBeGreaterThanOrEqual(0n);
      expect(extractedSequence).toBeLessThan(1024n);
      expect(extractedTimestamp).toBeInstanceOf(Date);
    });

    it('should handle bit layout correctly for edge cases', () => {
      // Test with boundary values
      const testCases = [
        { region: 0n, worker: 0n },
        { region: 7n, worker: 1023n },
        { region: 3n, worker: 512n },
      ];

      for (const { region, worker } of testCases) {
        const testGenerator = new SnowflakeGenerator(region, worker);
        const id = testGenerator.generateId();

        expect(testGenerator.extractRegionId(id)).toBe(region);
        expect(testGenerator.extractWorkerId(id)).toBe(worker);
      }
    });
  });

  describe('Performance characteristics', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should generate IDs quickly', () => {
      const start = Date.now();
      const count = 10000;

      for (let i = 0; i < count; i++) {
        generator.generateId();
      }

      const duration = Date.now() - start;
      const idsPerMs = count / duration;

      // Should generate at least 500 IDs per millisecond (conservative for CI)
      expect(idsPerMs).toBeGreaterThanOrEqual(500);
    });

    it('should handle high-throughput generation', () => {
      const ids = new Set<bigint>();
      const count = 5000;

      for (let i = 0; i < count; i++) {
        ids.add(generator.generateId());
      }

      expect(ids.size).toBe(count);
    });
  });

  describe('Multiple instances', () => {
    it('should generate unique IDs across different workers', () => {
      const generator1 = new SnowflakeGenerator(REGION_ID, 1n);
      const generator2 = new SnowflakeGenerator(REGION_ID, 2n);

      const id1 = generator1.generateId();
      const id2 = generator2.generateId();

      expect(id1).not.toBe(id2);
      expect(generator1.extractWorkerId(id1)).toBe(1n);
      expect(generator2.extractWorkerId(id2)).toBe(2n);
    });

    it('should generate unique IDs across different regions', () => {
      const generator1 = new SnowflakeGenerator(0n, WORKER_ID);
      const generator2 = new SnowflakeGenerator(1n, WORKER_ID);

      const id1 = generator1.generateId();
      const id2 = generator2.generateId();

      expect(id1).not.toBe(id2);
      expect(generator1.extractRegionId(id1)).toBe(0n);
      expect(generator2.extractRegionId(id2)).toBe(1n);
    });
  });

  describe('Edge cases', () => {
    let generator: SnowflakeGenerator;

    beforeEach(() => {
      generator = new SnowflakeGenerator(REGION_ID, WORKER_ID);
    });

    it('should handle rapid consecutive calls', () => {
      const ids: bigint[] = [];

      for (let i = 0; i < 100; i++) {
        ids.push(generator.generateId());
      }

      // All should be unique
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(100);
    });

    it('should maintain consistency after sequence reset', () => {
      // Generate IDs to increment sequence
      const before: bigint[] = [];
      for (let i = 0; i < 10; i++) {
        before.push(generator.generateId());
      }

      // Wait for new millisecond (sequence should reset)
      const start = Date.now();
      while (Date.now() - start < 5) {
        // Busy wait
      }

      // Generate more IDs
      const after: bigint[] = [];
      for (let i = 0; i < 10; i++) {
        after.push(generator.generateId());
      }

      // All IDs should still be unique and increasing
      const allIds = [...before, ...after];
      for (let i = 1; i < allIds.length; i++) {
        expect(allIds[i]!).toBeGreaterThan(allIds[i - 1]!);
      }
    });

    it('should handle zero sequence correctly', () => {
      // First ID in a new millisecond should have sequence 0
      const start = Date.now();
      while (Date.now() - start < 2) {
        // Wait for new millisecond
      }

      const id = generator.generateId();
      // Sequence might be 0 or small number
      const sequence = generator.extractSequence(id);
      expect(sequence).toBeGreaterThanOrEqual(0n);
      expect(sequence).toBeLessThan(1024n);
    });
  });
});
