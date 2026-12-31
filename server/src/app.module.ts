import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AdminController } from "./admin.controller";

@Module({
  controllers: [AppController, AdminController],
})
export class AppModule {}
