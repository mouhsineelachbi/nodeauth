import "reflect-metadata";
import dotenv from "dotenv";
import path from "node:path";
import Authors from "../models/authors";
import Users from "../models/users";
import BookTypes from "../models/book-types";
import { dataSource, dbType } from "./connection";

export { dataSource };

if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

const supportedTypes = ["mongodb", "postgres", "mssql", "oracle"];
if (!supportedTypes.includes(dbType)) {
  throw new Error(`Unsupported DB_TYPE: ${dbType}`);
}

(dataSource.options as any).entities = [Authors, Users, BookTypes];

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!dataSource.isInitialized) {
    await dataSource.initialize();
  }
  return dataSource;
}
