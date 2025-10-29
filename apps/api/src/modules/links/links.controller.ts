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
	HttpCode,
	HttpStatus,
} from "@nestjs/common";
import {
	ApiTags,
	ApiOperation,
	ApiBearerAuth,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiBadRequestResponse,
	ApiUnauthorizedResponse,
	ApiForbiddenResponse,
	ApiNotFoundResponse,
	ApiParam,
	ApiQuery,
} from "@nestjs/swagger";
import type { User } from "@prisma/client";
import {
	Action,
	AuthGuard,
	CheckPolicies,
	CurrentUser,
	PoliciesGuard,
} from "@xidoke/auth";
import { CreateLinkDto } from "./dto/create-link.dto";
import { UpdateLinkDto } from "./dto/update-link.dto";
import { LinksService } from "./links.service";
import {
	LinkResponse,
	ErrorResponse,
} from "../../infrastructure/api-docs/types/response-types";

/**
 * Links Controller
 * Handles CRUD operations for links
 *
 * All endpoints require authentication and are protected by CASL policies
 */
@ApiTags("Links")
@ApiBearerAuth("JWT-auth")
@Controller("api/v1/links")
@UseGuards(AuthGuard, PoliciesGuard)
export class LinksController {
	constructor(private readonly linksService: LinksService) {}

	/**
	 * Create a new short link
	 * Requires: User can create links (all tiers)
	 *
	 * @example
	 * {
	 *   "longUrl": "https://www.example.com/very/long/url",
	 *   "customAlias": "my-link",
	 *   "title": "My Important Link",
	 *   "description": "This is a description",
	 *   "expiresAt": "2025-12-31T23:59:59Z"
	 * }
	 */
	@Post()
	@HttpCode(HttpStatus.CREATED)
	@CheckPolicies((ability) => ability.can(Action.Create, "Link"))
	@ApiOperation({
		summary: "Create a new short link",
		description:
			"Creates a shortened URL with optional custom alias, title, description, and expiration. If custom alias is not provided, a unique short code will be auto-generated. Returns the complete link object with the generated short URL.",
	})
	@ApiCreatedResponse({
		description: "Link successfully created",
		type: LinkResponse,
	})
	@ApiBadRequestResponse({
		description: "Validation failed (invalid URL, custom alias already taken, etc.)",
		type: ErrorResponse,
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to create links",
		type: ErrorResponse,
	})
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
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Read, "Link"))
	@ApiOperation({
		summary: "List all links for current user",
		description:
			"Retrieves all links created by the authenticated user with pagination support. Returns links sorted by creation date (newest first).",
	})
	@ApiQuery({
		name: "page",
		required: false,
		type: Number,
		description: "Page number (starts from 1)",
		example: 1,
	})
	@ApiQuery({
		name: "pageSize",
		required: false,
		type: Number,
		description: "Number of items per page (default: 10, max: 100)",
		example: 10,
	})
	@ApiOkResponse({
		description: "Paginated list of links",
		schema: {
			type: "object",
			properties: {
				success: { type: "boolean", example: true },
				data: {
					type: "array",
					items: { $ref: "#/components/schemas/LinkResponse" },
				},
				meta: {
					type: "object",
					properties: {
						timestamp: { type: "string", example: "2025-10-29T10:30:00.000Z" },
						pagination: {
							type: "object",
							properties: {
								page: { type: "number", example: 1 },
								pageSize: { type: "number", example: 10 },
								total: { type: "number", example: 42 },
								totalPages: { type: "number", example: 5 },
								hasNext: { type: "boolean", example: true },
								hasPrev: { type: "boolean", example: false },
							},
						},
					},
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to read links",
		type: ErrorResponse,
	})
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
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Read, "Analytics"))
	@ApiOperation({
		summary: "Get link analytics (PAID/ENTERPRISE only)",
		description:
			"Retrieves detailed analytics for a specific link including click counts, geographic distribution, and referrer data. This endpoint is only available to PAID and ENTERPRISE tier users.",
	})
	@ApiParam({
		name: "id",
		type: String,
		description: "Link ID (BigInt as string)",
		example: "1234567890123456789",
	})
	@ApiOkResponse({
		description: "Link analytics data",
		schema: {
			type: "object",
			properties: {
				success: { type: "boolean", example: true },
				data: {
					type: "object",
					properties: {
						linkId: { type: "string", example: "1234567890123456789" },
						totalClicks: { type: "number", example: 1543 },
						uniqueClicks: { type: "number", example: 987 },
						clicksByDate: {
							type: "array",
							items: {
								type: "object",
								properties: {
									date: { type: "string", example: "2025-10-29" },
									clicks: { type: "number", example: 42 },
								},
							},
						},
						// Additional analytics fields would be defined here
					},
				},
				meta: {
					type: "object",
					properties: {
						timestamp: { type: "string", example: "2025-10-29T10:30:00.000Z" },
					},
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User tier (FREE) does not have access to analytics. Upgrade to PAID or ENTERPRISE.",
		type: ErrorResponse,
	})
	@ApiNotFoundResponse({
		description: "Link not found or user does not own this link",
		type: ErrorResponse,
	})
	async getStats(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.getStats(BigInt(id), BigInt(user.id));
	}

	/**
	 * Get a specific link by ID
	 * Requires: User can read the link (ownership checked in service)
	 */
	@Get(":id")
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Read, "Link"))
	@ApiOperation({
		summary: "Get a specific link by ID",
		description:
			"Retrieves detailed information for a single link. Users can only access links they own.",
	})
	@ApiParam({
		name: "id",
		type: String,
		description: "Link ID (BigInt as string)",
		example: "1234567890123456789",
	})
	@ApiOkResponse({
		description: "Link details",
		type: LinkResponse,
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to read this link",
		type: ErrorResponse,
	})
	@ApiNotFoundResponse({
		description: "Link not found or user does not own this link",
		type: ErrorResponse,
	})
	async findOne(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.findOne(BigInt(id), BigInt(user.id));
	}

	/**
	 * Update a link
	 * Requires: User can update the link (ownership checked in service)
	 *
	 * @example
	 * {
	 *   "title": "Updated Link Title",
	 *   "description": "Updated description",
	 *   "status": "DISABLED",
	 *   "expiresAt": "2025-12-31T23:59:59Z"
	 * }
	 */
	@Put(":id")
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Update, "Link"))
	@ApiOperation({
		summary: "Update a link",
		description:
			"Updates link metadata such as title, description, status (ACTIVE/DISABLED), or expiration date. The short code and long URL cannot be changed. Users can only update links they own.",
	})
	@ApiParam({
		name: "id",
		type: String,
		description: "Link ID (BigInt as string)",
		example: "1234567890123456789",
	})
	@ApiOkResponse({
		description: "Link successfully updated",
		type: LinkResponse,
	})
	@ApiBadRequestResponse({
		description: "Validation failed (invalid status, invalid date format, etc.)",
		type: ErrorResponse,
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to update this link",
		type: ErrorResponse,
	})
	@ApiNotFoundResponse({
		description: "Link not found or user does not own this link",
		type: ErrorResponse,
	})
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
	@HttpCode(HttpStatus.OK)
	@CheckPolicies((ability) => ability.can(Action.Delete, "Link"))
	@ApiOperation({
		summary: "Delete a link (soft delete)",
		description:
			"Soft deletes a link by marking it as deleted. The link and its analytics data are preserved in the database but the short URL will no longer redirect. Users can only delete links they own.",
	})
	@ApiParam({
		name: "id",
		type: String,
		description: "Link ID (BigInt as string)",
		example: "1234567890123456789",
	})
	@ApiOkResponse({
		description: "Link successfully deleted",
		schema: {
			type: "object",
			properties: {
				success: { type: "boolean", example: true },
				data: { type: "null", example: null },
				meta: {
					type: "object",
					properties: {
						timestamp: {
							type: "string",
							example: "2025-10-29T10:30:00.000Z",
						},
					},
				},
			},
		},
	})
	@ApiUnauthorizedResponse({
		description: "Missing or invalid JWT token",
		type: ErrorResponse,
	})
	@ApiForbiddenResponse({
		description: "User does not have permission to delete this link",
		type: ErrorResponse,
	})
	@ApiNotFoundResponse({
		description: "Link not found or user does not own this link",
		type: ErrorResponse,
	})
	async remove(@Param("id") id: string, @CurrentUser() user: User) {
		return this.linksService.remove(BigInt(id), BigInt(user.id));
	}
}
