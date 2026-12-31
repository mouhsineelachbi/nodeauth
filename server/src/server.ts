import "reflect-metadata";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import bodyParser from "body-parser";
const session = require("express-session") as (options: any) => express.RequestHandler;
import { MongoStore } from "connect-mongo";
import path from "node:path";
import { rateLimit } from "express-rate-limit";
import { initializeDatabase } from "./orm/data-source";
import indexRouter from "./routers/index";
import authorRouter from "./routers/authors";
import adminRouter from "./routers/admin";
import { clientDist } from "./paths";

if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}
const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const spaFallbackRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

app
  .use(express.json({ limit: "10mb" }))
  .use(bodyParser.urlencoded({ limit: "10mb", extended: false }))
  .use(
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
    })
  )
  .use((req: Request, res: Response, next: NextFunction) => {
    const sessionUser = req.session && (req.session as any).user
      ? (req.session as any).user
      : null;
    const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const isAdmin = Boolean(
      (req.session as any).isAdmin ||
      (
        adminEmail &&
        String(sessionUser?.email || "").trim().toLowerCase() === adminEmail
      )
    );
    if (req.session && isAdmin) {
      (req.session as any).isAdmin = true;
    }
    res.locals.currentUser = sessionUser;
    res.locals.isAdmin = isAdmin;
    next();
  });

app.use("/", indexRouter);
app.use("/authors", authorRouter);
app.use("/admin", adminRouter);

app.use(express.static(clientDist));

app.get("/{*splat}", spaFallbackRateLimiter, (req: Request, res: Response) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "API endpoint not found" });
  }
  res.sendFile(path.join(clientDist, "index.html"));
});

export function start() {
  if (process.env.DATABASE_URL) {
    initializeDatabase()
      .then(() => console.log("Connected to database"))
      .catch((error) => console.error(error));
  } else {
    console.error("DATABASE_URL is not configured");
  }

  return app.listen(process.env.PORT || 3000);
}

if (require.main === module) {
  start();
}

export { app };
