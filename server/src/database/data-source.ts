import "reflect-metadata";
import dotenv from "dotenv";
import path from "node:path";
import { DataSource, EntitySchema } from "typeorm";

if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

const dbType = String(process.env.DB_TYPE || "mongodb").toLowerCase();
const supportedTypes = ["mongodb", "postgres", "mssql", "oracle"];
if (!supportedTypes.includes(dbType)) {
  throw new Error(`Unsupported DB_TYPE: ${dbType}`);
}
const isMongo = dbType === "mongodb";

export const AuthorEntity = new EntitySchema({
  name: "Author",
  tableName: "authors",
  columns: {
    id: { type: (isMongo ? "objectId" : "uuid") as any, ...(isMongo ? { objectId: true } : {}), generated: isMongo ? true : "uuid", primary: true },
    name: { type: "varchar", length: isMongo ? undefined : 255 },
    ownerId: { type: (isMongo ? "objectId" : "varchar") as any, length: isMongo ? undefined : 64 },
    books: { type: "simple-json", nullable: true },
  },
});

export const UserEntity = new EntitySchema({
  name: "User",
  tableName: "users",
  columns: {
    id: { type: (isMongo ? "objectId" : "uuid") as any, ...(isMongo ? { objectId: true } : {}), generated: isMongo ? true : "uuid", primary: true },
    name: { type: "varchar", length: isMongo ? undefined : 255 },
    username: { type: "varchar", length: isMongo ? undefined : 64, unique: true, nullable: true },
    email: { type: "varchar", length: isMongo ? undefined : 255, unique: true },
    passwordHash: { type: "varchar", length: isMongo ? undefined : 255 },
    avatarUrl: { type: "varchar", length: isMongo ? undefined : 2048, nullable: true },
    timezone: { type: "varchar", length: isMongo ? undefined : 64, nullable: true },
    blocked: { type: "boolean", nullable: false, default: false },
  },
});

export const BookTypeEntity = new EntitySchema({
  name: "BookType",
  tableName: "book_types",
  columns: {
    id: { type: (isMongo ? "objectId" : "uuid") as any, ...(isMongo ? { objectId: true } : {}), generated: isMongo ? true : "uuid", primary: true },
    name: { type: "varchar", length: isMongo ? undefined : 100, unique: true },
  },
});

const options: any = {
  type: dbType,
  entities: [AuthorEntity, UserEntity, BookTypeEntity],
  synchronize: false,
};
if (process.env.DATABASE_URL) {
  options.url = process.env.DATABASE_URL;
}

export const dataSource = new DataSource(options);

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!dataSource.isInitialized) {
    await dataSource.initialize();
  }
  return dataSource;
}
