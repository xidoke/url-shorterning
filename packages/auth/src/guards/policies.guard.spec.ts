/**
 * Unit tests for PoliciesGuard
 * Tests CASL authorization enforcement at the guard level
 */

import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { InsufficientPermissionsException } from '@xidoke/api-standards';
import { AbilityFactory } from '../casl/ability.factory';
import { Action } from '../casl/casl-types';
import { CHECK_POLICIES_KEY } from '../decorators/check-policies.decorator';
import { PoliciesGuard } from './policies.guard';

describe('PoliciesGuard', () => {
  let guard: PoliciesGuard;
  let reflector: Reflector;
  let abilityFactory: AbilityFactory;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PoliciesGuard, Reflector, AbilityFactory],
    }).compile();

    guard = module.get<PoliciesGuard>(PoliciesGuard);
    reflector = module.get<Reflector>(Reflector);
    abilityFactory = module.get<AbilityFactory>(AbilityFactory);
  });

  const createMockExecutionContext = (user?: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          method: 'GET',
          url: '/api/test',
        }),
      }),
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as any;
  };

  describe('canActivate', () => {
    it('should allow access when no policies are defined', async () => {
      jest.spyOn(reflector, 'get').mockReturnValue([]);
      const context = createMockExecutionContext();

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should throw InsufficientPermissionsException when user is not authenticated', async () => {
      const policyHandler = (ability: any) => ability.can(Action.Read, 'Link');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(undefined);

      await expect(guard.canActivate(context)).rejects.toThrow(
        InsufficientPermissionsException
      );
    });

    it('should allow access when policy passes', async () => {
      const user = {
        sub: '123',
        email: 'test@example.com',
        tier: 'PAID',
      };
      const policyHandler = (ability: any) => ability.can(Action.Create, 'Link');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should deny access when policy fails', async () => {
      const user = {
        sub: '123',
        email: 'free@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      await expect(guard.canActivate(context)).rejects.toThrow(
        InsufficientPermissionsException
      );
    });

    it('should require ALL policies to pass when multiple policies defined', async () => {
      const user = {
        sub: '123',
        email: 'paid@example.com',
        tier: 'PAID',
      };
      const policyHandlers = [
        (ability: any) => ability.can(Action.Create, 'Link'), // PASS
        (ability: any) => ability.can(Action.Create, 'Team'), // FAIL (requires ENTERPRISE)
      ];
      jest.spyOn(reflector, 'get').mockReturnValue(policyHandlers);
      const context = createMockExecutionContext(user);

      await expect(guard.canActivate(context)).rejects.toThrow(
        InsufficientPermissionsException
      );
    });

    it('should pass when ALL policies succeed', async () => {
      const user = {
        sub: '123',
        email: 'paid@example.com',
        tier: 'PAID',
      };
      const policyHandlers = [
        (ability: any) => ability.can(Action.Create, 'Link'),
        (ability: any) => ability.can(Action.Create, 'Collection'),
        (ability: any) => ability.can(Action.Read, 'Analytics'),
      ];
      jest.spyOn(reflector, 'get').mockReturnValue(policyHandlers);
      const context = createMockExecutionContext(user);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should work with user.id instead of user.sub', async () => {
      const user = {
        id: '123',
        email: 'test@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) => ability.can(Action.Create, 'Link');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should include user tier in error details', async () => {
      const user = {
        sub: '123',
        email: 'free@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      try {
        await guard.canActivate(context);
        fail('Should have thrown InsufficientPermissionsException');
      } catch (error) {
        expect(error).toBeInstanceOf(InsufficientPermissionsException);
        const context = (error as InsufficientPermissionsException).getContext();
        expect(context?.tier).toBe('FREE');
        expect(context?.userId).toBe('123');
      }
    });
  });

  describe('execPolicyHandler', () => {
    it('should execute function-based policy handler', async () => {
      const user = {
        sub: '123',
        email: 'test@example.com',
        tier: 'PAID',
      };
      const policyHandler = jest.fn((ability: any) =>
        ability.can(Action.Create, 'Link')
      );
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      await guard.canActivate(context);
      expect(policyHandler).toHaveBeenCalled();
    });

    it('should execute class-based policy handler', async () => {
      class TestPolicyHandler {
        handle = jest.fn((ability: any) => ability.can(Action.Read, 'Link'));
      }

      const user = {
        sub: '123',
        email: 'test@example.com',
        tier: 'FREE',
      };
      const policyHandlerInstance = new TestPolicyHandler();
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandlerInstance]);
      const context = createMockExecutionContext(user);

      await guard.canActivate(context);
      expect(policyHandlerInstance.handle).toHaveBeenCalled();
    });
  });

  describe('Integration with AbilityFactory', () => {
    it('should use AbilityFactory to create user-specific abilities', async () => {
      const user = {
        sub: '123',
        email: 'free@example.com',
        tier: 'FREE',
      };
      const createForUserSpy = jest.spyOn(abilityFactory, 'createForUser');
      const policyHandler = (ability: any) => ability.can(Action.Create, 'Link');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      await guard.canActivate(context);

      expect(createForUserSpy).toHaveBeenCalledWith({
        id: '123',
        email: 'free@example.com',
        tier: 'FREE',
      });
    });

    it('should enforce FREE tier restrictions', async () => {
      const user = {
        sub: '123',
        email: 'free@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      await expect(guard.canActivate(context)).rejects.toThrow(
        InsufficientPermissionsException
      );
    });

    it('should allow PAID tier to create collections', async () => {
      const user = {
        sub: '123',
        email: 'paid@example.com',
        tier: 'PAID',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should allow ENTERPRISE tier to create teams', async () => {
      const user = {
        sub: '123',
        email: 'enterprise@example.com',
        tier: 'ENTERPRISE',
      };
      const policyHandler = (ability: any) => ability.can(Action.Create, 'Team');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });

  describe('Error handling', () => {
    it('should include route and method in error metadata', async () => {
      const user = {
        sub: '123',
        email: 'free@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      try {
        await guard.canActivate(context);
        fail('Should have thrown');
      } catch (error) {
        const errorContext = (error as InsufficientPermissionsException).getContext();
        expect(errorContext?.route).toBe('/api/test');
        expect(errorContext?.method).toBe('GET');
      }
    });

    it('should provide descriptive error message', async () => {
      const user = {
        sub: '123',
        email: 'test@example.com',
        tier: 'FREE',
      };
      const policyHandler = (ability: any) =>
        ability.can(Action.Create, 'Collection');
      jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      try {
        await guard.canActivate(context);
        fail('Should have thrown');
      } catch (error) {
        expect((error as any).message).toContain(
          'do not have permission'
        );
      }
    });
  });

  describe('Reflector integration', () => {
    it('should read policies from CHECK_POLICIES_KEY metadata', async () => {
      const user = {
        sub: '123',
        email: 'test@example.com',
        tier: 'PAID',
      };
      const policyHandler = (ability: any) => ability.can(Action.Read, 'Link');
      const reflectorSpy = jest.spyOn(reflector, 'get').mockReturnValue([policyHandler]);
      const context = createMockExecutionContext(user);

      await guard.canActivate(context);

      expect(reflectorSpy).toHaveBeenCalledWith(
        CHECK_POLICIES_KEY,
        context.getHandler()
      );
    });

    it('should handle empty policy array', async () => {
      jest.spyOn(reflector, 'get').mockReturnValue([]);
      const context = createMockExecutionContext({ sub: '123', email: 'test@example.com', tier: 'FREE' });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should handle null policy metadata', async () => {
      jest.spyOn(reflector, 'get').mockReturnValue(null);
      const context = createMockExecutionContext({ sub: '123', email: 'test@example.com', tier: 'FREE' });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });

    it('should handle undefined policy metadata', async () => {
      jest.spyOn(reflector, 'get').mockReturnValue(undefined);
      const context = createMockExecutionContext({ sub: '123', email: 'test@example.com', tier: 'FREE' });

      const result = await guard.canActivate(context);
      expect(result).toBe(true);
    });
  });
});
