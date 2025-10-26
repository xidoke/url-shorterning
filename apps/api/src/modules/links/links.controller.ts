import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	Query,
	UseGuards,
} from "@nestjs/common";
import type { User } from "@prisma/client";
import {
	Action,
	AuthGuard,
	CheckPolicies,
	CurrentUser,
	PoliciesGuard,
} from "@xidoke/auth";
import type { CreateLinkDto } from "./dto/create-link.dto";
import type { UpdateLinkDto } from "./dto/update-link.dto";
import { LinksService } from "./links.service";

/**
 * Links Controller
 * Handles CRUD operations for links
 *
 * All endpoints require authentication and are protected by CASL policies
 */
@Controller("api/v1/links")
@UseGuards(AuthGuard, PoliciesGuard)
export class LinksController {
	constructor(private readonly linksService: LinksService) {}

	/**
	 * Create a new short link
	 * Requires: User can create links (all tiers)
	 */
	@Post()
	@CheckPolicies((ability) => ability.can(Action.Create, "Link"))
	async create(
		@Body() createLinkDto: CreateLinkDto,
		@CurrentUser() user: User,
	) {
		return this.linksService.create(createLinkDto, BigInt(user.id));
	}

	/**
	 * Get all links for current user
	 * Requires: User can read their own links
	 */
	@Get()
	@CheckPolicies((ability) => ability.can(Action.Read, "Link"))
	async findAll(
		@Query("page") page = "1",
		@Query("pageSize") pageSize = "10",
		@CurrentUser() user: User,
	) {
		return this.linksService.findAllByUser(
			BigInt(user.id),
			Number.parseInt(page, 10),
			Number.parseInt(pageSize, 10),
		);
	}

	/**
	 * Get link statistics
	 * Requires: User can read analytics (PAID/ENTERPRISE only)
	 * NOTE: This route must come BEFORE @Get(":id") to avoid route collision
	 */
	@Get(":id/stats")
	@CheckPolicies((ability) => ability.can(Action.Read, "Analytics"))
	async getStats(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.getStats(BigInt(id), BigInt(user.id));
	}

	/**
	 * Get a specific link by ID
	 * Requires: User can read the link (ownership checked in service)
	 */
	@Get(":id")
	@CheckPolicies((ability) => ability.can(Action.Read, "Link"))
	async findOne(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.findOne(BigInt(id), BigInt(user.id));
	}

	/**
	 * Update a link
	 * Requires: User can update the link (ownership checked in service)
	 */
	@Put(":id")
	@CheckPolicies((ability) => ability.can(Action.Update, "Link"))
	async update(
		@Param("id") id: string,
		@Body() updateLinkDto: UpdateLinkDto,
		@CurrentUser() user: User,
	) {
		return this.linksService.update(BigInt(id), updateLinkDto, BigInt(user.id));
	}

	/**
	 * Delete a link (soft delete)
	 * Requires: User can delete the link (ownership checked in service)
	 */
	@Delete(":id")
	@CheckPolicies((ability) => ability.can(Action.Delete, "Link"))
	async remove(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.remove(BigInt(id), BigInt(user.id));
	}
}
