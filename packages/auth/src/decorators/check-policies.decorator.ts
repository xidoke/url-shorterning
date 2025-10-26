/**
 * @CheckPolicies Decorator
 *
 * Declares permission requirements for controller methods using CASL abilities.
 * Works in conjunction with PoliciesGuard to enforce authorization.
 *
 * Usage:
 * ```typescript
 * @Controller('links')
 * @UseGuards(AuthGuard, PoliciesGuard)
 * export class LinksController {
 *   @Post()
 *   @CheckPolicies((ability) => ability.can(Action.Create, 'Link'))
 *   async create() {
 *     // Only executed if user can create links
 *   }
 *
 *   @Delete(':id')
 *   @CheckPolicies((ability) => ability.can(Action.Delete, 'Link'))
 *   async remove(@Param('id') id: string) {
 *     // Only executed if user can delete links
 *   }
 * }
 * ```
 *
 * Multiple policies (ALL must pass):
 * ```typescript
 * @CheckPolicies(
 *   (ability) => ability.can(Action.Update, 'Link'),
 *   (ability) => ability.can(Action.Read, 'Analytics')
 * )
 * ```
 */

import { SetMetadata } from "@nestjs/common";
import type { PolicyHandler } from "../casl/policy-handler";

export const CHECK_POLICIES_KEY = "check_policies";

/**
 * Decorator to set policy requirements on routes
 *
 * @param handlers - One or more policy handlers (all must pass)
 */
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
	SetMetadata(CHECK_POLICIES_KEY, handlers);
