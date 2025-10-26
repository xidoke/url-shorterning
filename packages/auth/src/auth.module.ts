import { Global, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AbilityFactory } from "./casl/ability.factory";
import { AuthGuard } from "./guards/auth.guard";
import { PoliciesGuard } from "./guards/policies.guard";
import { RolesGuard } from "./guards/roles.guard";
import { PasswordService } from "./services/password.service";
import { TokenService } from "./services/token.service";
import { JwtStrategy } from "./strategies/jwt.strategy";

@Global() // Make auth services available globally
@Module({
	imports: [
		PassportModule.register({ defaultStrategy: "jwt" }),
		JwtModule.register({
			secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
			signOptions: {
				expiresIn: "15m",
			},
		}),
	],
	providers: [
		JwtStrategy,
		PasswordService,
		TokenService,
		AuthGuard,
		RolesGuard,
		PoliciesGuard,
		AbilityFactory,
	],
	exports: [
		PasswordService,
		TokenService,
		AuthGuard,
		RolesGuard,
		PoliciesGuard,
		AbilityFactory,
		JwtModule,
		PassportModule,
	],
})
export class AuthModule {}
