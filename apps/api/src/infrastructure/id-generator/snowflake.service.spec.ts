/**
 * Unit tests for SnowflakeService (NestJS Wrapper)
 * Tests NestJS integration and dependency injection
 * Core logic is tested in core/snowflake-generator.spec.ts
 */

import { Test, type TestingModule } from '@nestjs/testing';
import { SnowflakeService } from './snowflake.service';

describe('SnowflakeService (NestJS Wrapper)', () => {
  let service: SnowflakeService;
  const REGION_ID = 1n;
  const WORKER_ID = 100n;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SnowflakeService,
        { provide: 'REGION_ID', useValue: REGION_ID },
        { provide: 'WORKER_ID', useValue: WORKER_ID },
      ],
    }).compile();

    service = module.get<SnowflakeService>(SnowflakeService);
  });

  describe('NestJS Dependency Injection', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });

    it('should inject REGION_ID and WORKER_ID tokens', () => {
      // Service should be created successfully with injected values
      expect(service).toBeInstanceOf(SnowflakeService);
    });

    it('should throw error for invalid region ID (validates at construction)', () => {
      expect(() => {
        new SnowflakeService(-1n, WORKER_ID);
      }).toThrow('Region ID must be between 0 and 7');
    });

    it('should throw error for invalid worker ID (validates at construction)', () => {
      expect(() => {
        new SnowflakeService(REGION_ID, 1024n);
      }).toThrow('Worker ID must be between 0 and 1023');
    });
  });

  describe('Method delegation to core', () => {
    it('should generate IDs via core generator', () => {
      const id = service.generateId();
      expect(typeof id).toBe('bigint');
      expect(id).toBeGreaterThan(0n);
    });

    it('should extract timestamp via core generator', () => {
      const id = service.generateId();
      const timestamp = service.extractTimestamp(id);
      expect(timestamp).toBeInstanceOf(Date);
      expect(timestamp.getTime()).toBeGreaterThan(0);
    });

    it('should extract region ID via core generator', () => {
      const id = service.generateId();
      const regionId = service.extractRegionId(id);
      expect(regionId).toBe(REGION_ID);
    });

    it('should extract worker ID via core generator', () => {
      const id = service.generateId();
      const workerId = service.extractWorkerId(id);
      expect(workerId).toBe(WORKER_ID);
    });

    it('should extract sequence via core generator', () => {
      const id = service.generateId();
      const sequence = service.extractSequence(id);
      expect(sequence).toBeGreaterThanOrEqual(0n);
      expect(sequence).toBeLessThan(1024n);
    });
  });

  describe('Integration tests', () => {
    it('should generate unique IDs', () => {
      const id1 = service.generateId();
      const id2 = service.generateId();
      const id3 = service.generateId();

      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
      expect(id1).not.toBe(id3);
    });

    it('should generate monotonically increasing IDs', () => {
      const id1 = service.generateId();
      const id2 = service.generateId();
      const id3 = service.generateId();

      expect(id2).toBeGreaterThan(id1);
      expect(id3).toBeGreaterThan(id2);
    });

    it('should preserve all components through generate/extract cycle', () => {
      const id = service.generateId();

      const extractedRegion = service.extractRegionId(id);
      const extractedWorker = service.extractWorkerId(id);
      const extractedSequence = service.extractSequence(id);
      const extractedTimestamp = service.extractTimestamp(id);

      expect(extractedRegion).toBe(REGION_ID);
      expect(extractedWorker).toBe(WORKER_ID);
      expect(extractedSequence).toBeGreaterThanOrEqual(0n);
      expect(extractedSequence).toBeLessThan(1024n);
      expect(extractedTimestamp).toBeInstanceOf(Date);
    });
  });
});
