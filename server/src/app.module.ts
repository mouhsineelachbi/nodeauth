import { Module } from "@nestjs/common";
import { AppController } from "./controllers/app.controller";
import { AdminController } from "./controllers/admin.controller";
import { AuthorController } from "./controllers/author.controller";
import { BookController } from "./controllers/book.controller";
import { BookTypeController } from "./controllers/book-type.controller";

@Module({
  controllers: [
    AppController,
    AuthorController,
    BookController,
    BookTypeController,
    AdminController,
  ],
})
export class AppModule {}
