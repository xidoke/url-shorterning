import { ApiPropertyOptional } from "@nestjs/swagger";
import {
	IsDateString,
	IsEnum,
	IsOptional,
	IsString,
	MaxLength,
} from "class-validator";

export class UpdateLinkDto {
	@ApiPropertyOptional({
		description: "Update the link title",
		example: "Updated Link Title",
		maxLength: 200,
	})
	@IsOptional()
	@IsString()
	@MaxLength(200)
	title?: string;

	@ApiPropertyOptional({
		description: "Update the link description",
		example: "Updated description text",
		maxLength: 1000,
	})
	@IsOptional()
	@IsString()
	@MaxLength(1000)
	description?: string;

	@ApiPropertyOptional({
		description:
			"Link status (ACTIVE allows redirects, DISABLED prevents redirects)",
		enum: ["ACTIVE", "DISABLED"],
		example: "ACTIVE",
	})
	@IsOptional()
	@IsEnum(["ACTIVE", "DISABLED"], {
		message: "Status must be either ACTIVE or DISABLED",
	})
	status?: "ACTIVE" | "DISABLED";

	@ApiPropertyOptional({
		description: "Update or set expiration date (ISO 8601 format)",
		example: "2025-12-31T23:59:59Z",
		format: "date-time",
	})
	@IsOptional()
	@IsDateString()
	expiresAt?: string;
}
