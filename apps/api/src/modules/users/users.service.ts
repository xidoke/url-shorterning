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
	 */
	async findByEmail(email: string) {
		const user = await this.prisma.user.findUnique({
			where: { email },
		});

		return user;
	}

	/**
	 * Create a new user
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
