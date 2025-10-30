import {
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	UseGuards,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiForbiddenResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { ResponseBuilder } from "@xidoke/api-standards";
import {
	Action,
	type AuthenticatedUser,
	AuthGuard,
	CheckPolicies,
	CurrentUser,
} from "@xidoke/auth";
import {
	ErrorResponse,
	UserResponse,
} from "../../infrastructure/api-docs/types/response-types";
import { UsersService } from "./users.service";

/**
 * Users Controller
 * Handles user-related operations
 *
 * All endpoints require authentication
 */
@ApiTags("Users")
@ApiBearerAuth("JWT-auth")
@Controller("api/v1/users")
@UseGuards(AuthGuard)
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	/**
	 * Get current user profile
	 * Requires: User can read their own profile
	 */
	@Get("me")
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Read, "User"))
	@ApiOperation({
		summary: "Get current user profile",
		description:
			"Retrieves the authenticated user's profile information including email, name, tier, and account creation date.",
	})
	@ApiOkResponse({
		description: "User profile retrieved successfully",
		type: UserResponse,
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to read profile",
		type: ErrorResponse,
	})
	async getProfile(@CurrentUser() user: AuthenticatedUser) {
		const userData = await this.usersService.findById(user.id);
		return ResponseBuilder.success(userData);
	}
}
