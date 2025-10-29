/**
 * Unit tests for AbilityFactory
 * Tests tier-based permissions and CASL authorization logic
 */

import { Test, type TestingModule } from '@nestjs/testing';
import { AbilityFactory, type IUser } from './ability.factory';
import { Action } from './casl-types';

describe('AbilityFactory', () => {
  let factory: AbilityFactory;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AbilityFactory],
    }).compile();

    factory = module.get<AbilityFactory>(AbilityFactory);
  });

  describe('FREE tier permissions', () => {
    const freeUser: IUser = {
      id: '12345',
      email: 'free@example.com',
      tier: 'FREE',
    };

    it('should allow creating links', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Create, 'Link')).toBe(true);
    });

    it('should deny creating collections', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Create, 'Collection')).toBe(false);
    });

    it('should deny reading collections', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Read, 'Collection')).toBe(false);
    });

    it('should deny updating collections', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Update, 'Collection')).toBe(false);
    });

    it('should deny deleting collections', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Delete, 'Collection')).toBe(false);
    });

    it('should provide upgrade message for collection creation', () => {
      const ability = factory.createForUser(freeUser);
      const rule = ability.relevantRuleFor(Action.Create, 'Collection');
      expect(rule?.reason).toContain('upgrade');
    });

    it('should deny reading analytics', () => {
      const ability = factory.createForUser(freeUser);
      expect(ability.can(Action.Read, 'Analytics')).toBe(false);
    });

    it('should have rules for link permissions', () => {
      const ability = factory.createForUser(freeUser);
      const rules = ability.rules;

      // Should have rules for links
      const linkRules = rules.filter((r: any) => r.subject === 'Link');
      expect(linkRules.length).toBeGreaterThan(0);
    });

    it('should have denial rules for collections', () => {
      const ability = factory.createForUser(freeUser);
      const rules = ability.rules;

      // Should have cannot rules for collections
      const collectionRules = rules.filter((r: any) =>
        r.subject === 'Collection' && r.inverted === true
      );
      expect(collectionRules.length).toBeGreaterThan(0);
    });
  });

  describe('PAID tier permissions', () => {
    const paidUser: IUser = {
      id: '23456',
      email: 'paid@example.com',
      tier: 'PAID',
    };

    it('should allow creating links', () => {
      const ability = factory.createForUser(paidUser);
      expect(ability.can(Action.Create, 'Link')).toBe(true);
    });

    it('should allow creating collections', () => {
      const ability = factory.createForUser(paidUser);
      expect(ability.can(Action.Create, 'Collection')).toBe(true);
    });

    it('should allow reading analytics', () => {
      const ability = factory.createForUser(paidUser);
      expect(ability.can(Action.Read, 'Analytics')).toBe(true);
    });

    it('should not allow creating teams', () => {
      const ability = factory.createForUser(paidUser);
      expect(ability.can(Action.Create, 'Team')).toBe(false);
    });

    it('should have rules for collections', () => {
      const ability = factory.createForUser(paidUser);
      const rules = ability.rules;

      const collectionRules = rules.filter((r: any) => r.subject === 'Collection');
      expect(collectionRules.length).toBeGreaterThan(0);
    });

    it('should have positive collection permissions', () => {
      const ability = factory.createForUser(paidUser);
      const rules = ability.rules;

      // Should have can rules (not inverted) for collections
      const canCollectionRules = rules.filter((r: any) =>
        r.subject === 'Collection' && !r.inverted
      );
      expect(canCollectionRules.length).toBeGreaterThan(0);
    });
  });

  describe('ENTERPRISE tier permissions', () => {
    const enterpriseUser: IUser = {
      id: '34567',
      email: 'enterprise@example.com',
      tier: 'ENTERPRISE',
    };

    it('should allow reading analytics', () => {
      const ability = factory.createForUser(enterpriseUser);
      expect(ability.can(Action.Read, 'Analytics')).toBe(true);
    });

    it('should allow creating teams', () => {
      const ability = factory.createForUser(enterpriseUser);
      expect(ability.can(Action.Create, 'Team')).toBe(true);
    });

    it('should have manage permissions', () => {
      const ability = factory.createForUser(enterpriseUser);
      const rules = ability.rules;

      // Should have manage rule for all resources
      const manageRules = rules.filter((r: any) => r.action === Action.Manage);
      expect(manageRules.length).toBeGreaterThan(0);
    });

    it('should have wildcard subject rules', () => {
      const ability = factory.createForUser(enterpriseUser);
      const rules = ability.rules;

      // Should have rules for 'all' subject type
      const allRules = rules.filter((r: any) => r.subject === 'all');
      expect(allRules.length).toBeGreaterThan(0);
    });
  });

  describe('Tier comparison', () => {
    it('should give FREE tier fewer permissions than PAID tier', () => {
      const freeUser: IUser = { id: '1', email: 'free@test.com', tier: 'FREE' };
      const paidUser: IUser = { id: '2', email: 'paid@test.com', tier: 'PAID' };

      const freeAbility = factory.createForUser(freeUser);
      const paidAbility = factory.createForUser(paidUser);

      // FREE cannot create collections, PAID can
      expect(freeAbility.can(Action.Create, 'Collection')).toBe(false);
      expect(paidAbility.can(Action.Create, 'Collection')).toBe(true);

      // FREE cannot read analytics, PAID can
      expect(freeAbility.can(Action.Read, 'Analytics')).toBe(false);
      expect(paidAbility.can(Action.Read, 'Analytics')).toBe(true);
    });

    it('should give PAID tier fewer permissions than ENTERPRISE tier', () => {
      const paidUser: IUser = { id: '1', email: 'paid@test.com', tier: 'PAID' };
      const enterpriseUser: IUser = { id: '2', email: 'enterprise@test.com', tier: 'ENTERPRISE' };

      const paidAbility = factory.createForUser(paidUser);
      const enterpriseAbility = factory.createForUser(enterpriseUser);

      // PAID cannot create teams, ENTERPRISE can
      expect(paidAbility.can(Action.Create, 'Team')).toBe(false);
      expect(enterpriseAbility.can(Action.Create, 'Team')).toBe(true);
    });

    it('should give all tiers ability to create links', () => {
      const users: IUser[] = [
        { id: '1', email: 'free@test.com', tier: 'FREE' },
        { id: '2', email: 'paid@test.com', tier: 'PAID' },
        { id: '3', email: 'enterprise@test.com', tier: 'ENTERPRISE' },
      ];

      for (const user of users) {
        const ability = factory.createForUser(user);
        expect(ability.can(Action.Create, 'Link')).toBe(true);
      }
    });
  });

  describe('Permission rules structure', () => {
    it('should create ability with rules for FREE tier', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'FREE' };
      const ability = factory.createForUser(user);

      expect(ability.rules).toBeDefined();
      expect(ability.rules.length).toBeGreaterThan(0);
    });

    it('should create ability with rules for PAID tier', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'PAID' };
      const ability = factory.createForUser(user);

      expect(ability.rules).toBeDefined();
      expect(ability.rules.length).toBeGreaterThan(0);
    });

    it('should create ability with rules for ENTERPRISE tier', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'ENTERPRISE' };
      const ability = factory.createForUser(user);

      expect(ability.rules).toBeDefined();
      expect(ability.rules.length).toBeGreaterThan(0);
    });

    it('should have userId conditions in rules for FREE tier', () => {
      const user: IUser = { id: '12345', email: 'test@test.com', tier: 'FREE' };
      const ability = factory.createForUser(user);

      // Check that rules have userId conditions
      const rulesWithConditions = ability.rules.filter((r: any) => r.conditions);
      expect(rulesWithConditions.length).toBeGreaterThan(0);

      // Check that userId is BigInt
      const userIdConditions = ability.rules.filter((r: any) =>
        r.conditions?.userId && typeof r.conditions.userId === 'bigint'
      );
      expect(userIdConditions.length).toBeGreaterThan(0);
    });

    it('should have userId conditions in rules for PAID tier', () => {
      const user: IUser = { id: '12345', email: 'test@test.com', tier: 'PAID' };
      const ability = factory.createForUser(user);

      const userIdConditions = ability.rules.filter((r: any) =>
        r.conditions?.userId && typeof r.conditions.userId === 'bigint'
      );
      expect(userIdConditions.length).toBeGreaterThan(0);
    });

    it('should have userId conditions in rules for ENTERPRISE tier', () => {
      const user: IUser = { id: '12345', email: 'test@test.com', tier: 'ENTERPRISE' };
      const ability = factory.createForUser(user);

      const userIdConditions = ability.rules.filter((r: any) =>
        r.conditions?.userId && typeof r.conditions.userId === 'bigint'
      );
      expect(userIdConditions.length).toBeGreaterThan(0);
    });
  });

  describe('Edge cases', () => {
    it('should handle string user IDs correctly', () => {
      const user: IUser = {
        id: '999999999999',
        email: 'test@example.com',
        tier: 'FREE',
      };
      const ability = factory.createForUser(user);

      expect(ability).toBeDefined();
      expect(ability.rules).toBeDefined();
    });

    it('should create valid ability for users with minimal data', () => {
      const user: IUser = {
        id: '1',
        email: 'minimal@test.com',
        tier: 'FREE',
      };
      const ability = factory.createForUser(user);

      expect(ability).toBeDefined();
      expect(ability.can).toBeDefined();
      expect(ability.rules).toBeDefined();
    });

    it('should handle subject type detection', () => {
      const user: IUser = {
        id: '1',
        email: 'test@example.com',
        tier: 'PAID',
      };
      const ability = factory.createForUser(user);

      // Test with string subjects
      expect(ability.can(Action.Read, 'Link')).toBeDefined();
      expect(ability.can(Action.Create, 'Collection')).toBeDefined();
    });

    it('should handle very large user IDs', () => {
      const user: IUser = {
        id: '9007199254740991',
        email: 'test@example.com',
        tier: 'FREE',
      };

      const ability = factory.createForUser(user);
      expect(ability).toBeDefined();
      expect(ability.rules).toBeDefined();
    });
  });

  describe('Specific permission checks', () => {
    it('FREE tier should have link permissions but not collection permissions', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'FREE' };
      const ability = factory.createForUser(user);

      // Can create links
      expect(ability.can(Action.Create, 'Link')).toBe(true);

      // Cannot create collections
      expect(ability.can(Action.Create, 'Collection')).toBe(false);
      expect(ability.can(Action.Read, 'Collection')).toBe(false);
      expect(ability.can(Action.Update, 'Collection')).toBe(false);
      expect(ability.can(Action.Delete, 'Collection')).toBe(false);
    });

    it('PAID tier should have both link and collection permissions', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'PAID' };
      const ability = factory.createForUser(user);

      // Can create links
      expect(ability.can(Action.Create, 'Link')).toBe(true);

      // Can work with collections
      expect(ability.can(Action.Create, 'Collection')).toBe(true);

      // Can read analytics
      expect(ability.can(Action.Read, 'Analytics')).toBe(true);
    });

    it('ENTERPRISE tier should have all permissions including teams', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'ENTERPRISE' };
      const ability = factory.createForUser(user);

      // Can create teams (ENTERPRISE only)
      expect(ability.can(Action.Create, 'Team')).toBe(true);

      // Can read analytics
      expect(ability.can(Action.Read, 'Analytics')).toBe(true);
    });
  });

  describe('Reason messages', () => {
    it('should provide reason for denied collection access on FREE tier', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'FREE' };
      const ability = factory.createForUser(user);

      const createRule = ability.relevantRuleFor(Action.Create, 'Collection');
      expect(createRule?.reason).toBeDefined();
      expect(createRule?.reason).toContain('PAID');
      expect(createRule?.reason).toContain('ENTERPRISE');
    });

    it('should provide reason for denied analytics on FREE tier', () => {
      const user: IUser = { id: '1', email: 'test@test.com', tier: 'FREE' };
      const ability = factory.createForUser(user);

      const readRule = ability.relevantRuleFor(Action.Read, 'Analytics');
      expect(readRule?.reason).toBeDefined();
      expect(readRule?.reason).toContain('upgrade');
    });
  });
});
