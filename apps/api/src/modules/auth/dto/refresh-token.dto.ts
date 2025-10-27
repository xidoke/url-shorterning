import { IsString } from "class-validator";

/**
 * Data Transfer Object for refresh token rotation
 */
export class RefreshTokenDto {
	@IsString({ message: "Refresh token is required" })
	refreshToken!: string;
}
