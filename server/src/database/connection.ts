import "reflect-metadata";
import dotenv from "dotenv";
import path from "node:path";
import { DataSource } from "typeorm";

if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

export const dbType = String(process.env.DB_TYPE || "mongodb").toLowerCase();
export const isMongo = dbType === "mongodb";

const options: any = {
  type: dbType,
  entities: [],
  synchronize: false,
};
if (process.env.DATABASE_URL) options.url = process.env.DATABASE_URL;
if (isMongo && process.env.DATABASE_URL) {
  try {
    const databaseName = new URL(process.env.DATABASE_URL).pathname.replace(/^\/+/, "").replace(/\/+$/, "");
    if (databaseName) options.database = decodeURIComponent(databaseName);
  } catch {
    throw new Error("DATABASE_URL must be a valid MongoDB URL.");
  }
}

export const dataSource = new DataSource(options);
