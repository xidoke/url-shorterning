import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { SHORT_CODE } from "@xidoke/types";
import {
	IsDateString,
	IsInt,
	IsOptional,
	IsString,
	IsUrl,
	Matches,
	MaxLength,
} from "class-validator";

export class CreateLinkDto {
	@ApiProperty({
		description:
			"The long URL to be shortened (must be a valid HTTP/HTTPS URL)",
		example: "https://www.example.com/very/long/url/path?query=param",
		format: "uri",
		maxLength: 2048,
	})
	@IsUrl({}, { message: "Invalid URL format" })
	@MaxLength(2048, { message: "URL too long" })
	longUrl!: string;

	@ApiPropertyOptional({
		description: `Custom short code (alphanumeric, ${SHORT_CODE.MIN_LENGTH}-${SHORT_CODE.MAX_LENGTH} characters). If not provided, one will be auto-generated.`,
		example: "my-link",
		minLength: SHORT_CODE.MIN_LENGTH,
		maxLength: SHORT_CODE.MAX_LENGTH,
		pattern: "^[a-zA-Z0-9_-]+$",
	})
	@IsOptional()
	@IsString()
	@MaxLength(SHORT_CODE.MAX_LENGTH) // Matches schema constraint
	@Matches(
		new RegExp(
			`^[a-zA-Z0-9-_]{${SHORT_CODE.MIN_LENGTH},${SHORT_CODE.MAX_LENGTH}}$`,
		),
		{
			message: `Custom alias must be ${SHORT_CODE.MIN_LENGTH}-${SHORT_CODE.MAX_LENGTH} characters and contain only letters, numbers, hyphens, and underscores`,
		},
	)
	customAlias?: string;

	@ApiPropertyOptional({
		description: "Collection ID to group this link (must be owned by the user)",
		example: 123,
		type: "integer",
	})
	@IsOptional()
	@IsInt()
	collectionId?: number;

	@ApiPropertyOptional({
		description: "Human-readable title for the link",
		example: "My Important Link",
		maxLength: 200,
	})
	@IsOptional()
	@IsString()
	@MaxLength(200)
	title?: string;

	@ApiPropertyOptional({
		description: "Detailed description of the link",
		example: "This link points to our product documentation",
		maxLength: 1000,
	})
	@IsOptional()
	@IsString()
	@MaxLength(1000)
	description?: string;

	@ApiPropertyOptional({
		description: "Expiration date/time for the link (ISO 8601 format)",
		example: "2025-12-31T23:59:59Z",
		format: "date-time",
	})
	@IsOptional()
	@IsDateString()
	expiresAt?: string;
}
