import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

/**
 * Data Transfer Object for user registration
 */
export class RegisterDto {
	@IsEmail({}, { message: "Please provide a valid email address" })
	email!: string;

	@IsString()
	@MinLength(8, { message: "Password must be at least 8 characters long" })
	@MaxLength(100, { message: "Password must not exceed 100 characters" })
	password!: string;

	@IsString()
	@MinLength(2, { message: "Name must be at least 2 characters long" })
	@MaxLength(100, { message: "Name must not exceed 100 characters" })
	name!: string;
}
