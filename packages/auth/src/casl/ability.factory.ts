/**
 * CASL Ability Factory
 *
 * Creates user-specific ability instances based on their tier and identity.
 * This is the core authorization logic for the URL shortener.
 *
 * Tier-Based Permissions:
 * - FREE: Can manage own links, cannot create collections
 * - PAID: Can manage own links and collections
 * - ENTERPRISE: Can manage all resources, access analytics
 *
 * @see https://casl.js.org/v6/en/guide/define-rules
 */

import {
	AbilityBuilder,
	createMongoAbility,
	type ExtractSubjectType,
} from "@casl/ability";
import { Injectable } from "@nestjs/common";
import { Action, type AppAbility, type Subjects } from "./casl-types";

/**
 * User interface for ability creation
 * Matches JWT payload structure from CurrentUser decorator
 */
export interface IUser {
	id: string;
	email: string;
	tier: "FREE" | "PAID" | "ENTERPRISE";
}

@Injectable()
export class AbilityFactory {
	/**
	 * Create ability instance for a user based on their tier
	 *
	 * @param user - Current authenticated user
	 * @returns AppAbility instance with user-specific permissions
	 */
	createForUser(user: IUser): AppAbility {
		const { can, cannot, build } = new AbilityBuilder<AppAbility>(
			createMongoAbility,
		);

		// Tier-specific permissions
		if (user.tier === "ENTERPRISE") {
			this.defineEnterprisePermissions(can, cannot, user);
		} else if (user.tier === "PAID") {
			this.definePaidPermissions(can, cannot, user);
		} else {
			this.defineFreePermissions(can, cannot, user);
		}

		// Common permissions for all authenticated users
		this.defineCommonPermissions(can, user);

		return build({
			// CASL requires this to detect subject types from class instances
			detectSubjectType: (item) => {
				if (!item || typeof item === "string") return item as any;
				return item.constructor.name as ExtractSubjectType<Subjects>;
			},
		});
	}

	/**
	 * ENTERPRISE tier permissions
	 * Full access to all features + analytics
	 */
	private defineEnterprisePermissions(
		can: any,
		_cannot: any,
		user: IUser,
	): void {
		// Can manage ALL their own resources (wildcard permission)
		can(Action.Manage, "all", { userId: BigInt(user.id) });

		// Special ENTERPRISE features
		can(Action.Read, "Analytics"); // Future feature: analytics dashboard
		can(Action.Create, "Team"); // Future feature: team management
	}

	/**
	 * PAID tier permissions
	 * Full CRUD on links and collections
	 */
	private definePaidPermissions(can: any, _cannot: any, user: IUser): void {
		const userId = BigInt(user.id);

		// Links: Full CRUD
		can(Action.Create, "Link");
		can(Action.Read, "Link", { userId });
		can(Action.Update, "Link", { userId });
		can(Action.Delete, "Link", { userId });

		// Collections: Full CRUD (PAID+ feature)
		can(Action.Create, "Collection");
		can(Action.Read, "Collection", { userId });
		can(Action.Update, "Collection", { userId });
		can(Action.Delete, "Collection", { userId });

		// Analytics: Can read analytics (PAID+ feature)
		// Note: Ownership is enforced at service layer
		can(Action.Read, "Analytics");

		// User profile: Can read and update own profile
		can(Action.Read, "User", { id: userId });
		can(Action.Update, "User", { id: userId });
	}

	/**
	 * FREE tier permissions
	 * Limited to link management only
	 */
	private defineFreePermissions(can: any, cannot: any, user: IUser): void {
		const userId = BigInt(user.id);

		// Links: Full CRUD
		can(Action.Create, "Link");
		can(Action.Read, "Link", { userId });
		can(Action.Update, "Link", { userId });
		can(Action.Delete, "Link", { userId });

		// Collections: DENIED (upgrade required)
		cannot(Action.Create, "Collection").because(
			"Collections are only available for PAID and ENTERPRISE tiers. Please upgrade your plan.",
		);
		cannot(Action.Read, "Collection").because(
			"Collections are only available for PAID and ENTERPRISE tiers.",
		);
		cannot(Action.Update, "Collection").because(
			"Collections are only available for PAID and ENTERPRISE tiers.",
		);
		cannot(Action.Delete, "Collection").because(
			"Collections are only available for PAID and ENTERPRISE tiers.",
		);

		// Analytics: DENIED (upgrade required)
		cannot(Action.Read, "Analytics").because(
			"Analytics are only available for PAID and ENTERPRISE tiers. Please upgrade your plan.",
		);

		// User profile: Read-only for FREE users
		can(Action.Read, "User", { id: userId });
		cannot(Action.Update, "User", { id: userId }).because(
			"Profile updates are only available for PAID and ENTERPRISE tiers.",
		);
	}

	/**
	 * Common permissions for all authenticated users
	 */
	private defineCommonPermissions(can: any, user: IUser): void {
		// All users can read public links (for redirect functionality)
		can(Action.Read, "Link", { status: "ACTIVE" });

		// All users can read their own user profile
		can(Action.Read, "User", { id: BigInt(user.id) });
	}
}
