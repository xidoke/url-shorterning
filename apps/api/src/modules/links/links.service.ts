import { Injectable } from "@nestjs/common";
import type { Link } from "@prisma/client";
import {
	CustomAliasTakenException,
	InvalidUrlException,
	LinkNotFoundException,
	OwnershipRequiredException,
	ResponseBuilder,
} from "@xidoke/api-standards";
import { isValidUrl } from "@xidoke/types";
// Value imports for NestJS Dependency Injection (NOT type imports!)
import { LocalCacheService } from "../../infrastructure/cache/local-cache.service";
import { Base62Service } from "../../infrastructure/id-generator/base62.service";
import { SnowflakeService } from "../../infrastructure/id-generator/snowflake.service";
// Type-only imports for DTOs and interfaces
import type { CreateLinkDto } from "./dto/create-link.dto";
import type { UpdateLinkDto } from "./dto/update-link.dto";
import type { LinkResponse } from "./interfaces/link.interface";
import { LinksRepository } from "./links.repository";

/**
 * Links Service
 * Business logic for link operations
 */
@Injectable()
export class LinksService {
	constructor(
		private readonly repository: LinksRepository,
		private readonly snowflake: SnowflakeService,
		private readonly base62: Base62Service,
		private readonly cache: LocalCacheService,
	) {}

	/**
	 * Create a new short link
	 *
	 * Generates a unique short code (either custom alias or auto-generated Base62)
	 * and creates a link record. Validates URL format and ensures custom aliases are unique.
	 *
	 * @param dto - Link creation data (longUrl, customAlias, title, description, expiresAt, collectionId)
	 * @param userId - Owner user ID (automatically extracted from JWT token)
	 * @returns Created link with short code and short URL
	 * @throws {InvalidUrlException} If URL format is invalid
	 * @throws {CustomAliasTakenException} If custom alias is already in use
	 *
	 * @example
	 * ```typescript
	 * const link = await linksService.create({
	 *   longUrl: 'https://example.com/page',
	 *   customAlias: 'my-link',
	 *   title: 'My Page',
	 *   description: 'A useful page',
	 *   expiresAt: '2025-12-31T23:59:59Z'
	 * }, 123n);
	 *
	 * // Result:
	 * // {
	 * //   id: '123456789',
	 * //   shortCode: 'my-link',
	 * //   shortUrl: 'http://localhost:3000/my-link',
	 * //   longUrl: 'https://example.com/page',
	 * //   title: 'My Page',
	 * //   description: 'A useful page',
	 * //   status: 'ACTIVE',
	 * //   clickCount: '0',
	 * //   createdAt: '2025-10-30T12:00:00.000Z',
	 * //   updatedAt: '2025-10-30T12:00:00.000Z',
	 * //   expiresAt: '2025-12-31T23:59:59.000Z'
	 * // }
	 * ```
	 */
	async create(dto: CreateLinkDto, userId: bigint): Promise<LinkResponse> {
		// Validate URL
		if (!isValidUrl(dto.longUrl)) {
			throw new InvalidUrlException("Invalid URL format", { url: dto.longUrl });
		}

		// Generate ID and short code
		const id = this.snowflake.generateId();
		const shortCode = dto.customAlias || this.base62.encode(id);

		// Check if custom alias is already taken
		if (dto.customAlias) {
			const existing = await this.repository.findByShortCode(dto.customAlias);
			if (existing) {
				throw new CustomAliasTakenException(
					"This custom alias is already in use",
					{
						alias: dto.customAlias,
					},
				);
			}
		}

		// Create link
		const link = await this.repository.create({
			id,
			shortCode,
			longUrl: dto.longUrl,
			userId,
			collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
			title: dto.title,
			description: dto.description,
			expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
		});

		return this.formatResponse(link);
	}

	/**
	 * Find all links for a user with pagination
	 *
	 * Retrieves paginated list of links owned by the specified user.
	 * Returns results in standardized paginated format.
	 *
	 * @param userId - Owner user ID to filter links
	 * @param page - Page number (1-indexed, default: 1)
	 * @param pageSize - Number of items per page (default: 10)
	 * @returns Paginated list of links with metadata
	 *
	 * @example
	 * ```typescript
	 * const result = await linksService.findAllByUser(123n, 1, 10);
	 *
	 * // Result:
	 * // {
	 * //   data: [
	 * //     { id: '123', shortCode: 'abc', longUrl: 'https://...', ... },
	 * //     ...
	 * //   ],
	 * //   meta: {
	 * //     pagination: {
	 * //       page: 1,
	 * //       pageSize: 10,
	 * //       totalPages: 5,
	 * //       totalItems: 47
	 * //     }
	 * //   }
	 * // }
	 * ```
	 */
	async findAllByUser(userId: bigint, page = 1, pageSize = 10) {
		const { links, total } = await this.repository.findByUser(
			userId,
			page,
			pageSize,
		);

		// Use ResponseBuilder.paginated() to avoid nested data
		return ResponseBuilder.paginated(
			links.map((link) => this.formatResponse(link)),
			page,
			pageSize,
			total,
		);
	}

	/**
	 * Find a link by ID
	 *
	 * Retrieves a single link by its ID. Verifies ownership before returning.
	 *
	 * @param id - Link ID (Snowflake ID)
	 * @param userId - Owner user ID (for ownership verification)
	 * @returns Link details
	 * @throws {LinkNotFoundException} If link does not exist
	 * @throws {OwnershipRequiredException} If user does not own the link
	 *
	 * @example
	 * ```typescript
	 * const link = await linksService.findOne(123456789n, 123n);
	 *
	 * // Result:
	 * // {
	 * //   id: '123456789',
	 * //   shortCode: 'abc123',
	 * //   shortUrl: 'http://localhost:3000/abc123',
	 * //   longUrl: 'https://example.com',
	 * //   ...
	 * // }
	 * ```
	 */
	async findOne(id: bigint, userId: bigint): Promise<LinkResponse> {
		const link = await this.repository.findById(id);

		if (!link) {
			throw new LinkNotFoundException(id.toString());
		}

		// Check ownership
		if (link.userId !== userId) {
			throw new OwnershipRequiredException("link", id.toString(), {
				userId: userId.toString(),
			});
		}

		return this.formatResponse(link);
	}

	/**
	 * Update a link
	 *
	 * Updates link properties (title, description, status, expiresAt).
	 * Verifies ownership before updating. Invalidates cache after update.
	 *
	 * @param id - Link ID (Snowflake ID)
	 * @param dto - Update data (title, description, status, expiresAt)
	 * @param userId - Owner user ID (for ownership verification)
	 * @returns Updated link details
	 * @throws {LinkNotFoundException} If link does not exist
	 * @throws {OwnershipRequiredException} If user does not own the link
	 *
	 * @example
	 * ```typescript
	 * const updated = await linksService.update(123456789n, {
	 *   title: 'Updated Title',
	 *   description: 'Updated description',
	 *   status: 'DISABLED',
	 *   expiresAt: '2026-12-31T23:59:59Z'
	 * }, 123n);
	 * ```
	 */
	async update(
		id: bigint,
		dto: UpdateLinkDto,
		userId: bigint,
	): Promise<LinkResponse> {
		const link = await this.repository.findById(id);

		if (!link) {
			throw new LinkNotFoundException(id.toString());
		}

		// Check ownership
		if (link.userId !== userId) {
			throw new OwnershipRequiredException("link", id.toString(), {
				userId: userId.toString(),
			});
		}

		// Update link
		const updated = await this.repository.update(id, {
			title: dto.title,
			description: dto.description,
			status: dto.status,
			expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
		});

		// Invalidate cache
		this.cache.delete(`link:${link.shortCode}`);

		return this.formatResponse(updated);
	}

	/**
	 * Delete a link (soft delete)
	 *
	 * Performs a soft delete on the link by setting its status to DELETED.
	 * Verifies ownership before deletion. Invalidates cache after deletion.
	 * The link record remains in the database but is marked as deleted.
	 *
	 * @param id - Link ID (Snowflake ID)
	 * @param userId - Owner user ID (for ownership verification)
	 * @returns Success message
	 * @throws {LinkNotFoundException} If link does not exist
	 * @throws {OwnershipRequiredException} If user does not own the link
	 *
	 * @example
	 * ```typescript
	 * const result = await linksService.remove(123456789n, 123n);
	 *
	 * // Result: { message: 'Link deleted successfully' }
	 * ```
	 */
	async remove(id: bigint, userId: bigint): Promise<{ message: string }> {
		const link = await this.repository.findById(id);

		if (!link) {
			throw new LinkNotFoundException(id.toString());
		}

		// Check ownership
		if (link.userId !== userId) {
			throw new OwnershipRequiredException("link", id.toString(), {
				userId: userId.toString(),
			});
		}

		// Soft delete
		await this.repository.softDelete(id);

		// Invalidate cache
		this.cache.delete(`link:${link.shortCode}`);

		return { message: "Link deleted successfully" };
	}

	/**
	 * Get link statistics
	 */
	async getStats(id: bigint, userId: bigint) {
		const link = await this.repository.findById(id);

		if (!link) {
			throw new LinkNotFoundException(id.toString());
		}

		// Check ownership
		if (link.userId !== userId) {
			throw new OwnershipRequiredException("link", id.toString(), {
				userId: userId.toString(),
			});
		}

		// TODO: Implement analytics integration
		return {
			linkId: id.toString(),
			shortCode: link.shortCode,
			totalClicks: link.clickCount.toString(),
			// TODO: Add more analytics data
		};
	}

	/**
	 * Format link entity to response
	 */
	private formatResponse(link: Link): LinkResponse {
		return {
			id: link.id.toString(),
			shortCode: link.shortCode,
			shortUrl: `${process.env.BASE_URL || "http://localhost:3000"}/${link.shortCode}`,
			longUrl: link.longUrl,
			title: link.title ?? undefined,
			description: link.description ?? undefined,
			status: link.status,
			clickCount: link.clickCount.toString(),
			createdAt: link.createdAt.toISOString(),
			updatedAt: link.updatedAt.toISOString(),
			expiresAt: link.expiresAt?.toISOString(),
		};
	}
}
