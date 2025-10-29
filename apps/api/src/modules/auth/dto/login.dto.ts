import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString } from "class-validator";

/**
 * Data Transfer Object for user login
 */
export class LoginDto {
	@ApiProperty({
		description: "User email address",
		example: "user@example.com",
		format: "email",
	})
	@IsEmail({}, { message: "Please provide a valid email address" })
	email!: string;

	@ApiProperty({
		description: "User password",
		example: "SecureP@ssw0rd",
		format: "password",
	})
	@IsString({ message: "Password is required" })
	password!: string;
}
