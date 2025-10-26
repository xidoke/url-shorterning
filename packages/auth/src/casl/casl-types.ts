/**
 * CASL Type Definitions for URL Shortener Authorization
 *
 * Defines the permissions model using CASL (Code Access Security Library):
 * - Actions: What can be done (create, read, update, delete, manage)
 * - Subjects: What can be acted upon (Link, Collection, User)
 * - AppAbility: Type-safe ability instance
 *
 * @see https://casl.js.org/v6/en/guide/intro
 */

import type { MongoAbility } from "@casl/ability";
import { createMongoAbility } from "@casl/ability";
import type { Collection, Link, User } from "@prisma/client";

/**
 * Actions available in the system
 *
 * - manage: Wildcard for all actions (admin-like permission)
 * - create, read, update, delete: Standard CRUD operations
 */
export enum Action {
	Manage = "manage",
	Create = "create",
	Read = "read",
	Update = "update",
	Delete = "delete",
}

/**
 * Subjects that can be acted upon
 *
 * Uses string literals for CASL subject names and Prisma types for instances
 */
export type Subjects =
	| "Link"
	| "Collection"
	| "User"
	| "Analytics"
	| "Team"
	| Link
	| Collection
	| User
	| "all";

/**
 * Main ability type
 *
 * Uses MongoAbility for MongoDB-like query syntax in conditions:
 * - can('read', 'Link', { userId: user.id })
 * - cannot('delete', 'Link', { createdAt: { $lt: Date.now() - 86400000 }})
 */
export type AppAbility = MongoAbility<[Action, Subjects]>;

/**
 * Factory function for creating abilities
 *
 * Usage:
 * ```typescript
 * const ability = createAppAbility([
 *   { action: 'read', subject: 'Link', conditions: { userId: '123' } }
 * ]);
 * ```
 */
export const createAppAbility = createMongoAbility as (
	rules?: any[],
) => AppAbility;
