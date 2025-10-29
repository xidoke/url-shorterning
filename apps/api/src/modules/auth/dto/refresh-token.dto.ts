import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

/**
 * Data Transfer Object for refresh token rotation
 */
export class RefreshTokenDto {
	@ApiProperty({
		description: "Refresh token received from login/register response",
		example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
		minLength: 10,
	})
	@IsString({ message: "Refresh token is required" })
	refreshToken!: string;
}
