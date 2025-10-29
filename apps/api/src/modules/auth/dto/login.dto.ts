import { IsEmail, IsString } from "class-validator";

/**
 * Data Transfer Object for user login
 */
export class LoginDto {
	@IsEmail({}, { message: "Please provide a valid email address" })
	email!: string;

	@IsString({ message: "Password is required" })
	password!: string;
}
