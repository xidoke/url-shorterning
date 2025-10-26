/**
 * CASL Policy Handler Types
 *
 * Defines the interface for policy handlers used with @CheckPolicies decorator.
 * Supports both class-based and function-based policy handlers.
 *
 * Usage:
 * ```typescript
 * // Function-based (recommended for simple checks)
 * @CheckPolicies((ability) => ability.can(Action.Create, 'Link'))
 *
 * // Class-based (for complex reusable policies)
 * class ManageLinksPolicy implements IPolicyHandler {
 *   handle(ability: AppAbility) {
 *     return ability.can(Action.Manage, 'Link');
 *   }
 * }
 * @CheckPolicies(new ManageLinksPolicy())
 * ```
 */

import type { AppAbility } from "./casl-types";

/**
 * Interface for class-based policy handlers
 */
export interface IPolicyHandler {
	handle(ability: AppAbility): boolean;
}

/**
 * Type for function-based policy handlers
 * Most common use case for simple permission checks
 */
export type PolicyHandlerCallback = (ability: AppAbility) => boolean;

/**
 * Union type supporting both handler types
 */
export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
