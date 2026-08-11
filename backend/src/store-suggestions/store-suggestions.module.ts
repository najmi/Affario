import { Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { StoreSuggestionsController } from "./store-suggestions.controller";

@Module({
  imports: [UsersModule],
  controllers: [StoreSuggestionsController],
})
export class StoreSuggestionsModule {}
