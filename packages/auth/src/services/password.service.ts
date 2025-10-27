import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";

/**
 * Password Service
 * Handles password hashing, comparison, and strength validation
 */
@Injectable()
export class PasswordService {
	private readonly saltRounds = 10;

	/**
	 * Hash password using bcrypt
	 * @param password Plain text password
	 * @returns Hashed password
	 */
	async hash(password: string): Promise<string> {
		return bcrypt.hash(password, this.saltRounds);
	}

	/**
	 * Compare password with hash
	 * @param password Plain text password
	 * @param hashedPassword Hashed password from database
	 * @returns True if password matches
	 */
	async compare(password: string, hashedPassword: string): Promise<boolean> {
		return bcrypt.compare(password, hashedPassword);
	}

	/**
	 * Validate password strength
	 * Requirements:
	 * - At least 8 characters
	 * - At least one uppercase letter
	 * - At least one lowercase letter
	 * - At least one number
	 * - At least one special character
	 *
	 * @param password Password to validate
	 * @returns Validation result with errors
	 */
	validateStrength(password: string): { valid: boolean; errors: string[] } {
		const errors: string[] = [];

		if (password.length < 8) {
			errors.push("Password must be at least 8 characters long");
		}

		if (!/[A-Z]/.test(password)) {
			errors.push("Password must contain at least one uppercase letter");
		}

		if (!/[a-z]/.test(password)) {
			errors.push("Password must contain at least one lowercase letter");
		}

		if (!/\d/.test(password)) {
			errors.push("Password must contain at least one number");
		}

		if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
			errors.push("Password must contain at least one special character");
		}

		return { valid: errors.length === 0, errors };
	}
}
