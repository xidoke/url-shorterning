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

      // Mock Date.now to return same millisecond for deterministic testing
      const baseTime = Date.now();
      let currentTime = baseTime;

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Generate exactly 1024 IDs (fills sequence 0-1023)
        for (let i = 0; i < 1024; i++) {
          ids.push(generator.generateId());
        }

        // All IDs should be unique
        expect(new Set(ids).size).toBe(1024);

        // 1025th ID in same millisecond should throw error
        expect(() => generator.generateId()).toThrow(
          'Sequence overflow: cannot generate more than 1024 IDs per millisecond'
        );

        // Advance time by 1ms
        currentTime = baseTime + 1;

        // Should be able to generate IDs again after time advances
        const newId = generator.generateId();
        expect(newId).toBeGreaterThan(ids[ids.length - 1]!);

        // Sequence should reset to 0 in new millisecond
        expect(generator.extractSequence(newId)).toBe(0n);
      } finally {
        spy.mockRestore();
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
      // Mock Date.now for deterministic time control
      let currentTime = Date.now();

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        const id1 = generator.generateId();
        const timestamp1 = generator.extractTimestamp(id1);

        // Advance time by 5ms
        currentTime += 5;

        const id2 = generator.generateId();
        const timestamp2 = generator.extractTimestamp(id2);

        expect(timestamp2.getTime()).toBeGreaterThan(timestamp1.getTime());
      } finally {
        spy.mockRestore();
      }
    });

    it('should handle IDs from different timestamps', () => {
      const ids: bigint[] = [];
      const timestamps: Date[] = [];

      // Mock Date.now for deterministic time control
      let currentTime = Date.now();

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Generate IDs with small delays
        for (let i = 0; i < 5; i++) {
          const id = generator.generateId();
          ids.push(id);
          timestamps.push(generator.extractTimestamp(id));

          // Advance time by 2ms
          currentTime += 2;
        }

        // Timestamps should be in order
        for (let i = 1; i < timestamps.length; i++) {
          expect(timestamps[i]!.getTime()).toBeGreaterThanOrEqual(
            timestamps[i - 1]!.getTime()
          );
        }
      } finally {
        spy.mockRestore();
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

      // Freeze time to ensure all IDs are in the same millisecond
      const baseTime = Date.now();
      const spy = jest.spyOn(Date, 'now').mockReturnValue(baseTime);

      try {
        // Generate many IDs in same millisecond
        for (let i = 0; i < 10; i++) {
          const id = generator.generateId();
          sequences.push(generator.extractSequence(id));
        }

        // All sequences should be consecutive (0, 1, 2, ..., 9)
        for (let i = 0; i < sequences.length; i++) {
          expect(sequences[i]).toBe(BigInt(i));
        }
      } finally {
        spy.mockRestore();
      }
    });

    it('should reset sequence to 0 on next millisecond after overflow', () => {
      // Mock time for deterministic control
      const baseTime = Date.now();
      let currentTime = baseTime;
      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Fill exactly 1024 IDs in same millisecond (sequence 0-1023)
        for (let i = 0; i < 1024; i++) {
          const id = generator.generateId();
          expect(generator.extractSequence(id)).toBe(BigInt(i));
        }

        // 1025th ID in same millisecond should overflow
        expect(() => generator.generateId()).toThrow('Sequence overflow');

        // Advance to next millisecond
        currentTime = baseTime + 1;

        // Sequence should reset to 0 in new millisecond
        const id = generator.generateId();
        expect(generator.extractSequence(id)).toBe(0n);

        // Can generate more IDs with incrementing sequence
        const id2 = generator.generateId();
        expect(generator.extractSequence(id2)).toBe(1n);
      } finally {
        spy.mockRestore();
      }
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

    it('should generate IDs with retry on overflow (time-controlled)', () => {
      const count = 10_000;
      let successCount = 0;
      let callCount = 0;

      // Mock time to advance 1ms every 1024 calls
      let currentTime = Date.now();
      const spy = jest.spyOn(Date, 'now').mockImplementation(() => {
        callCount++;
        // Advance time every 1024 calls to allow sequence reset
        return currentTime + Math.floor(callCount / 1024);
      });

      try {
        // Generate with retry on overflow (realistic usage pattern)
        for (let i = 0; i < count; i++) {
          let generated = false;
          while (!generated) {
            try {
              generator.generateId();
              successCount++;
              generated = true;
            } catch (error) {
              // Sequence overflow - retry; time advances via spy every 1024 calls
              if (error instanceof Error && error.message.includes('Sequence overflow')) {
                continue;
              }
              throw error;
            }
          }
        }

        expect(successCount).toBe(count);
      } finally {
        spy.mockRestore();
      }
    });

    it('should handle high-throughput generation with time advancement', () => {
      // Mock Date.now to advance time after every 1000 calls (simulating ~1ms passing)
      let currentTime = Date.now();
      let callCount = 0;

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => {
        callCount++;
        // Advance time by 1ms every 1000 calls (simulating realistic conditions)
        if (callCount % 1000 === 0) {
          currentTime += 1;
        }
        return currentTime;
      });

      try {
        const ids = new Set<bigint>();
        const count = 5000;

        // Generate IDs - time will advance automatically
        for (let i = 0; i < count; i++) {
          ids.add(generator.generateId());
        }

        expect(ids.size).toBe(count);
      } finally {
        spy.mockRestore();
      }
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
      // Mock Date.now for deterministic time control
      let currentTime = Date.now();

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Generate IDs to increment sequence
        const before: bigint[] = [];
        for (let i = 0; i < 10; i++) {
          before.push(generator.generateId());
        }

        // Advance time by 5ms (sequence should reset)
        currentTime += 5;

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
      } finally {
        spy.mockRestore();
      }
    });

    it('should handle zero sequence correctly', () => {
      // Mock Date.now for deterministic time control
      let currentTime = Date.now();

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Generate initial ID to establish timestamp
        generator.generateId();

        // Advance time by 2ms to ensure new millisecond
        currentTime += 2;

        // First ID in a new millisecond should have sequence 0
        const id = generator.generateId();
        const sequence = generator.extractSequence(id);
        expect(sequence).toBe(0n);
      } finally {
        spy.mockRestore();
      }
    });

    it('should throw error when clock moves backwards', () => {
      // Mock Date.now for deterministic time control
      let currentTime = Date.now();

      const spy = jest.spyOn(Date, 'now').mockImplementation(() => currentTime);

      try {
        // Generate initial ID to establish timestamp
        generator.generateId();

        // Move clock backwards by 10ms
        currentTime -= 10;

        // Should throw error about clock moving backwards
        expect(() => generator.generateId()).toThrow('Clock moved backwards');
      } finally {
        spy.mockRestore();
      }
    });
  });
});
