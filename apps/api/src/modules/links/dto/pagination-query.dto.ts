import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";

export class PaginationQueryDto {
	@ApiPropertyOptional({
		description: "Page number (starts from 1)",
		example: 1,
		type: Number,
		minimum: 1,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number = 1;

	@ApiPropertyOptional({
		description: "Number of items per page (default: 10, max: 100)",
		example: 10,
		type: Number,
		minimum: 1,
		maximum: 100,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100) // Enforce max from docs
	pageSize?: number = 10;
}
