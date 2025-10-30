import { ApiProperty } from "@nestjs/swagger";
import { SHORT_CODE } from "@xidoke/types";
import { IsNotEmpty, Matches } from "class-validator";

export class ShortCodeParamDto {
	@ApiProperty({
		description: `The short code to redirect (alphanumeric with hyphens/underscores, ${SHORT_CODE.MIN_LENGTH}-${SHORT_CODE.MAX_LENGTH} characters)`,
		example: "abc123",
		minLength: SHORT_CODE.MIN_LENGTH,
		maxLength: SHORT_CODE.MAX_LENGTH,
		pattern: `^[a-zA-Z0-9-_]{${SHORT_CODE.MIN_LENGTH},${SHORT_CODE.MAX_LENGTH}}$`,
	})
	@IsNotEmpty()
	@Matches(
		new RegExp(
			`^[a-zA-Z0-9-_]{${SHORT_CODE.MIN_LENGTH},${SHORT_CODE.MAX_LENGTH}}$`,
		),
		{
			message: `Short code must be ${SHORT_CODE.MIN_LENGTH}-${SHORT_CODE.MAX_LENGTH} characters and contain only letters, numbers, hyphens, and underscores`,
		},
	)
	shortCode!: string;
}
