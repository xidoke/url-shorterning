import { Controller, Get, UseGuards } from "@nestjs/common";
import type { User } from "@prisma/client";
import { ResponseBuilder } from "@xidoke/api-standards";
import { Action, AuthGuard, CheckPolicies, CurrentUser } from "@xidoke/auth";
import { UsersService } from "./users.service";

/**
 * Users Controller
 * Handles user-related operations
 *
 * All endpoints require authentication
 */
@Controller("api/v1/users")
@UseGuards(AuthGuard)
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	/**
	 * Get current user profile
	 * Requires: User can read their own profile
	 */
	@Get("me")
	@CheckPolicies((ability) => ability.can(Action.Read, "User"))
	async getProfile(@CurrentUser() user: User) {
		const userData = await this.usersService.findById(BigInt(user.id));
		return ResponseBuilder.success(userData);
	}
}
