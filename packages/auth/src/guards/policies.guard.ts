/**
 * CASL Policies Guard
 *
 * NestJS guard that enforces CASL-based authorization on routes.
 * Works with @CheckPolicies decorator to verify user permissions.
 *
 * Flow:
 * 1. Extract user from request (set by AuthGuard)
 * 2. Get policy handlers from @CheckPolicies metadata
 * 3. Create ability instance for user
 * 4. Execute all policy handlers
 * 5. Allow if ALL handlers pass, deny otherwise
 *
 * Usage:
 * ```typescript
 * @Controller('resource')
 * @UseGuards(AuthGuard, PoliciesGuard) // AuthGuard must come first!
 * export class ResourceController {
 *   @Post()
 *   @CheckPolicies((ability) => ability.can(Action.Create, 'Resource'))
 *   async create() {
 *     // Protected by CASL
 *   }
 * }
 * ```
 */

import {
	type CanActivate,
	type ExecutionContext,
	Injectable,
	Logger,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { InsufficientPermissionsException } from "@xidoke/api-standards";
import { AbilityFactory } from "../casl/ability.factory";
import type { PolicyHandler } from "../casl/policy-handler";
import { CHECK_POLICIES_KEY } from "../decorators/check-policies.decorator";

@Injectable()
export class PoliciesGuard implements CanActivate {
	private readonly logger = new Logger(PoliciesGuard.name);

	constructor(
		private reflector: Reflector,
		private abilityFactory: AbilityFactory,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		// Get policy handlers from @CheckPolicies decorator
		const policyHandlers =
			this.reflector.get<PolicyHandler[]>(
				CHECK_POLICIES_KEY,
				context.getHandler(),
			) || [];

		// If no policies defined, allow access (route not protected by CASL)
		if (policyHandlers.length === 0) {
			return true;
		}

		const request = context.switchToHttp().getRequest();
		const user = request.user;

		// User must be authenticated (AuthGuard should run first)
		if (!user) {
			this.logger.warn(
				"PoliciesGuard: User not found in request. Ensure AuthGuard runs before PoliciesGuard.",
			);
			throw new InsufficientPermissionsException("Authentication required", {
				reason: "user_not_authenticated",
			});
		}

		// Create ability for current user based on their tier
		const ability = this.abilityFactory.createForUser({
			id: user.sub || user.id,
			email: user.email,
			tier: user.tier,
		});

		// Execute all policy handlers (ALL must pass)
		const results = policyHandlers.map((handler, index) => {
			const passed = this.execPolicyHandler(handler, ability);

			if (!passed) {
				this.logger.warn(
					`Policy check ${index + 1}/${policyHandlers.length} failed for user ${user.email} (tier: ${user.tier})`,
				);
			}

			return passed;
		});

		const allPassed = results.every((result) => result === true);

		if (!allPassed) {
			this.logger.warn(
				`Authorization denied for ${user.email} on ${request.method} ${request.url}`,
			);

			throw new InsufficientPermissionsException(
				"You do not have permission to perform this action",
				{
					userId: (user.sub || user.id).toString(),
					tier: user.tier,
					route: request.url,
					method: request.method,
				},
			);
		}

		return true;
	}

	/**
	 * Execute a policy handler (supports both class and function handlers)
	 */
	private execPolicyHandler(handler: PolicyHandler, ability: any): boolean {
		if (typeof handler === "function") {
			return handler(ability);
		}
		return handler.handle(ability);
	}
}
