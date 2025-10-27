import { Module } from "@nestjs/common";
import { IdGeneratorModule } from "../../infrastructure/id-generator/id-generator.module";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
	imports: [IdGeneratorModule],
	controllers: [UsersController],
	providers: [UsersService],
	exports: [UsersService],
})
export class UsersModule {}
