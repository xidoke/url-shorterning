/**
 * Unit tests for PasswordService
 * Tests password hashing, comparison, and strength validation
 */

import { Test, type TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    service = module.get<PasswordService>(PasswordService);
  });

  describe('hash', () => {
    it('should hash password using bcrypt', async () => {
      const password = 'TestPassword123!';
      const hash = await service.hash(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should generate different hashes for same password (salt)', async () => {
      const password = 'TestPassword123!';
      const hash1 = await service.hash(password);
      const hash2 = await service.hash(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should create valid bcrypt hash', async () => {
      const password = 'TestPassword123!';
      const hash = await service.hash(password);

      // Bcrypt hashes start with $2b$ and have specific length
      expect(hash).toMatch(/^\$2b\$/);
      expect(hash.length).toBe(60);
    });

    it('should handle empty password', async () => {
      const hash = await service.hash('');
      expect(hash).toBeDefined();
    });

    it('should handle very long password', async () => {
      const longPassword = 'a'.repeat(1000);
      const hash = await service.hash(longPassword);
      expect(hash).toBeDefined();
      expect(hash.length).toBe(60);
    });

    it('should handle special characters', async () => {
      const password = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const hash = await service.hash(password);
      expect(hash).toBeDefined();
    });

    it('should handle unicode characters', async () => {
      const password = '密码Test123!';
      const hash = await service.hash(password);
      expect(hash).toBeDefined();
    });
  });

  describe('compare', () => {
    it('should return true for matching password', async () => {
      const password = 'TestPassword123!';
      const hash = await service.hash(password);

      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });

    it('should return false for non-matching password', async () => {
      const password = 'TestPassword123!';
      const wrongPassword = 'WrongPassword456!';
      const hash = await service.hash(password);

      const result = await service.compare(wrongPassword, hash);
      expect(result).toBe(false);
    });

    it('should be case-sensitive', async () => {
      const password = 'TestPassword123!';
      const hash = await service.hash(password);

      const result = await service.compare('testpassword123!', hash);
      expect(result).toBe(false);
    });

    it('should handle empty password comparison', async () => {
      const hash = await service.hash('');
      const result = await service.compare('', hash);
      expect(result).toBe(true);
    });

    it('should return false when comparing empty with non-empty', async () => {
      const hash = await service.hash('password');
      const result = await service.compare('', hash);
      expect(result).toBe(false);
    });

    it('should handle special characters in comparison', async () => {
      const password = '!@#$%^&*()';
      const hash = await service.hash(password);

      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });

    it('should work with bcrypt.compare directly', async () => {
      const password = 'TestPassword123!';
      const hash = await bcrypt.hash(password, 10);

      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });
  });

  describe('validateStrength', () => {
    it('should accept valid password', () => {
      const result = service.validateStrength('TestPassword123!');
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject password shorter than 8 characters', () => {
      const result = service.validateStrength('Test1!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Password must be at least 8 characters long'
      );
    });

    it('should reject password without uppercase letter', () => {
      const result = service.validateStrength('testpassword123!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Password must contain at least one uppercase letter'
      );
    });

    it('should reject password without lowercase letter', () => {
      const result = service.validateStrength('TESTPASSWORD123!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Password must contain at least one lowercase letter'
      );
    });

    it('should reject password without number', () => {
      const result = service.validateStrength('TestPassword!');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Password must contain at least one number'
      );
    });

    it('should reject password without special character', () => {
      const result = service.validateStrength('TestPassword123');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        'Password must contain at least one special character'
      );
    });

    it('should return multiple errors for weak password', () => {
      const result = service.validateStrength('weak');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
      expect(result.errors).toContain(
        'Password must be at least 8 characters long'
      );
      expect(result.errors).toContain(
        'Password must contain at least one uppercase letter'
      );
      expect(result.errors).toContain(
        'Password must contain at least one number'
      );
      expect(result.errors).toContain(
        'Password must contain at least one special character'
      );
    });

    it('should accept password with various special characters', () => {
      const specialChars = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];
      for (const char of specialChars) {
        const result = service.validateStrength(`TestPassword123${char}`);
        expect(result.valid).toBe(true);
      }
    });

    it('should accept password exactly 8 characters', () => {
      const result = service.validateStrength('Test123!');
      expect(result.valid).toBe(true);
    });

    it('should accept very long password', () => {
      const longPassword = 'TestPassword123!' + 'a'.repeat(100);
      const result = service.validateStrength(longPassword);
      expect(result.valid).toBe(true);
    });

    it('should handle empty password', () => {
      const result = service.validateStrength('');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle password with only spaces', () => {
      const result = service.validateStrength('        ');
      expect(result.valid).toBe(false);
    });

    it('should accept password with unicode characters', () => {
      const result = service.validateStrength('TestPäss123!');
      expect(result.valid).toBe(true);
    });

    it('should provide all required error messages', () => {
      const result = service.validateStrength('abc');
      const expectedErrors = [
        'Password must be at least 8 characters long',
        'Password must contain at least one uppercase letter',
        'Password must contain at least one number',
        'Password must contain at least one special character',
      ];

      for (const expectedError of expectedErrors) {
        expect(result.errors).toContain(expectedError);
      }
    });
  });

  describe('Integration tests', () => {
    it('should hash and validate strong password', async () => {
      const password = 'StrongPassword123!';

      // Validate strength
      const validation = service.validateStrength(password);
      expect(validation.valid).toBe(true);

      // Hash password
      const hash = await service.hash(password);
      expect(hash).toBeDefined();

      // Compare password
      const matches = await service.compare(password, hash);
      expect(matches).toBe(true);
    });

    it('should reject weak password before hashing', async () => {
      const weakPassword = 'weak';

      // Validate strength (should fail)
      const validation = service.validateStrength(weakPassword);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);

      // Can still hash weak password (service doesn't enforce validation)
      const hash = await service.hash(weakPassword);
      expect(hash).toBeDefined();
    });

    it('should handle password change flow', async () => {
      const oldPassword = 'OldPassword123!';
      const newPassword = 'NewPassword456!';

      // Hash old password
      const oldHash = await service.hash(oldPassword);

      // Verify old password
      const oldMatches = await service.compare(oldPassword, oldHash);
      expect(oldMatches).toBe(true);

      // Validate new password
      const validation = service.validateStrength(newPassword);
      expect(validation.valid).toBe(true);

      // Hash new password
      const newHash = await service.hash(newPassword);

      // Verify new password
      const newMatches = await service.compare(newPassword, newHash);
      expect(newMatches).toBe(true);

      // Old password should not match new hash
      const crossMatch = await service.compare(oldPassword, newHash);
      expect(crossMatch).toBe(false);
    });
  });

  describe('Edge cases', () => {
    it('should handle null-like strings in validation', () => {
      const testCases = ['null', 'undefined', 'NaN'];
      for (const testCase of testCases) {
        const result = service.validateStrength(testCase);
        expect(result.valid).toBe(false);
      }
    });

    it('should handle password with whitespace', async () => {
      const password = 'Test Password 123!';
      const hash = await service.hash(password);
      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });

    it('should handle password with newlines', async () => {
      const password = 'Test\nPassword\n123!';
      const hash = await service.hash(password);
      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });

    it('should handle password with tabs', async () => {
      const password = 'Test\tPassword\t123!';
      const hash = await service.hash(password);
      const result = await service.compare(password, hash);
      expect(result).toBe(true);
    });
  });
});
