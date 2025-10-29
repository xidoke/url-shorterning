import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

/**
 * Data Transfer Object for user registration
 */
export class RegisterDto {
	@ApiProperty({
		description: "User email address (must be unique)",
		example: "user@example.com",
		format: "email",
		minLength: 5,
		maxLength: 255,
	})
	@IsEmail({}, { message: "Please provide a valid email address" })
	email!: string;

	@ApiProperty({
		description:
			"Password (8-100 characters, must include uppercase, lowercase, number, and special character)",
		example: "SecureP@ssw0rd",
		minLength: 8,
		maxLength: 100,
		format: "password",
	})
	@IsString()
	@MinLength(8, { message: "Password must be at least 8 characters long" })
	@MaxLength(100, { message: "Password must not exceed 100 characters" })
	password!: string;

	@ApiProperty({
		description: "User display name",
		example: "John Doe",
		minLength: 2,
		maxLength: 100,
	})
	@IsString()
	@MinLength(2, { message: "Name must be at least 2 characters long" })
	@MaxLength(100, { message: "Name must not exceed 100 characters" })
	name!: string;
}
