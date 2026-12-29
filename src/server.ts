import "reflect-metadata";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import expressLayouts from "express-ejs-layouts";
import bodyParser from "body-parser";
const session = require("express-session") as (options: any) => express.RequestHandler;
import { MongoStore } from "connect-mongo";
import path from "node:path";
import { initializeDatabase } from "./orm/data-source";
import indexRouter from "./routers/index";
import authorRouter from "./routers/authors";
import adminRouter from "./routers/admin";

if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}
const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app
  .set("view engine", "ejs")

  .set("views", path.join(process.cwd(), "views"))

  .set("layout", "layouts/layout")

  .use(expressLayouts)

  .use(express.static(path.join(process.cwd(), "public")))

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

const clientDist = path.join(process.cwd(), "client", "dist", "client", "browser");
app.use(express.static(clientDist));

app.get("*", (req: Request, res: Response) => {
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
