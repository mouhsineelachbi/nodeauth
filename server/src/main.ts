import "reflect-metadata";
import dotenv from "dotenv";
import { NestFactory } from "@nestjs/core";
import session from "express-session";
import express from "express";
import path from "node:path";
import { MongoStore } from "connect-mongo";
import { AppModule } from "./app.module";
import { initializeDatabase } from "./database/data-source";

if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: false }));

  app.use(
    session({
      secret: process.env.SESSION_SECRET || "development-session-secret",
      resave: false,
      saveUninitialized: false,
      store:
        process.env.NODE_ENV === "production" &&
        process.env.DB_TYPE === "mongodb" &&
        process.env.DATABASE_URL
          ? MongoStore.create({ mongoUrl: process.env.DATABASE_URL })
          : undefined,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.COOKIE_SECURE === "true",
      },
    }),
  );

  const clientDist = process.cwd().endsWith("/server")
    ? path.resolve(process.cwd(), "../client/dist/client/browser")
    : path.resolve(process.cwd(), "client/dist/client/browser");
  app.use(express.static(clientDist));

  if (process.env.DATABASE_URL) {
    void initializeDatabase()
      .then(() => console.log("Connected to database"))
      .catch((error) => console.error(error));
  } else {
    console.error("DATABASE_URL is not configured");
  }
  const port = Number(process.env.NEST_PORT || process.env.PORT || 3001);
  await app.listen(port);
  console.log(`Nest server listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
