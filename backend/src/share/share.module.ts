import { Module } from "@nestjs/common";
import { PublicApiModule } from "../public-api/public-api.module";
import { ShareController } from "./share.controller";

@Module({
  imports: [PublicApiModule],
  controllers: [ShareController],
})
export class ShareModule {}
