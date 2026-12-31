import dotenv from "dotenv";
import path from "node:path";
import { ObjectIdColumn, PrimaryGeneratedColumn } from "typeorm";

if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

export function PrimaryIdColumn(): PropertyDecorator {
  return String(process.env.DB_TYPE || "mongodb").toLowerCase() === "mongodb"
    ? ObjectIdColumn()
    : PrimaryGeneratedColumn("uuid");
}

