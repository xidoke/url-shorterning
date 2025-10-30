import { Injectable } from "@nestjs/common";
import { UserNotFoundException } from "@xidoke/api-standards";
import { PrismaService } from "../../infrastructure/database/prisma.service";
import { SnowflakeService } from "../../infrastructure/id-generator/snowflake.service";

/**
 * Users Service
 * Business logic for user operations
 */
@Injectable()
export class UsersService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly snowflake: SnowflakeService,
	) {}

	/**
	 * Find user by ID
	 *
	 * Retrieves a user by their Snowflake ID. Returns a sanitized user object
	 * without sensitive information (password hash is excluded).
	 *
	 * @param id - User ID (Snowflake ID)
	 * @returns User profile (id, email, name, tier, createdAt, updatedAt)
	 * @throws {UserNotFoundException} If user does not exist
	 *
	 * @example
	 * ```typescript
	 * const user = await usersService.findById(123456789n);
	 *
	 * // Result:
	 * // {
	 * //   id: '123456789',
	 * //   email: 'user@example.com',
	 * //   name: 'John Doe',
	 * //   tier: 'FREE',
	 * //   createdAt: '2025-10-30T12:00:00.000Z',
	 * //   updatedAt: '2025-10-30T12:00:00.000Z'
	 * // }
	 * ```
	 */
	async findById(id: bigint) {
		const user = await this.prisma.user.findUnique({
			where: { id },
			select: {
				id: true,
				email: true,
				name: true,
				tier: true,
				createdAt: true,
				updatedAt: true,
			},
		});

		if (!user) {
			throw new UserNotFoundException(id.toString());
		}

		return {
			id: user.id.toString(),
			email: user.email,
			name: user.name,
			tier: user.tier,
			createdAt: user.createdAt.toISOString(),
			updatedAt: user.updatedAt.toISOString(),
		};
	}

	/**
	 * Find user by email
	 *
	 * Retrieves a user by their email address. Used for authentication lookups.
	 * Returns the full user object including password hash (for internal use only).
	 *
	 * @param email - User email address
	 * @returns User entity (including password hash) or null if not found
	 *
	 * @example
	 * ```typescript
	 * const user = await usersService.findByEmail('user@example.com');
	 *
	 * // Result:
	 * // {
	 * //   id: 123456789n,
	 * //   email: 'user@example.com',
	 * //   passwordHash: '$2b$10$...',
	 * //   name: 'John Doe',
	 * //   tier: 'FREE',
	 * //   ...
	 * // }
	 * // or null if not found
	 * ```
	 */
	async findByEmail(email: string) {
		const user = await this.prisma.user.findUnique({
			where: { email },
		});

		return user;
	}

	/**
	 * Create a new user
	 *
	 * Creates a new user account with a generated Snowflake ID.
	 * Used internally by the authentication service during registration.
	 *
	 * @param data - User creation data (email, passwordHash, optional name)
	 * @returns Created user entity (including password hash)
	 *
	 * @example
	 * ```typescript
	 * const user = await usersService.create({
	 *   email: 'user@example.com',
	 *   passwordHash: '$2b$10$...',
	 *   name: 'John Doe'
	 * });
	 *
	 * // Result:
	 * // {
	 * //   id: 123456789n,
	 * //   email: 'user@example.com',
	 * //   passwordHash: '$2b$10$...',
	 * //   name: 'John Doe',
	 * //   tier: 'FREE',
	 * //   createdAt: Date,
	 * //   updatedAt: Date
	 * // }
	 * ```
	 */
	async create(data: { email: string; passwordHash: string; name?: string }) {
		const id = this.snowflake.generateId();

		const user = await this.prisma.user.create({
			data: {
				id,
				...data,
			},
		});

		return user;
	}
}
