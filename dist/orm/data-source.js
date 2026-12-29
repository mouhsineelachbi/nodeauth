"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserEntity = exports.AuthorEntity = exports.dataSource = void 0;
exports.initializeDatabase = initializeDatabase;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const dbType = String(process.env.DB_TYPE || "mongodb").toLowerCase();
const supportedTypes = ["mongodb", "postgres", "mssql", "oracle"];
if (!supportedTypes.includes(dbType)) {
    throw new Error(`Unsupported DB_TYPE: ${dbType}`);
}
const isMongo = dbType === "mongodb";
const AuthorEntity = new typeorm_1.EntitySchema({
    name: "Author",
    tableName: "authors",
    columns: {
        id: {
            type: (isMongo ? "objectId" : "uuid"),
            ...(isMongo ? { objectId: true } : {}),
            generated: isMongo ? true : "uuid",
            primary: true,
        },
        name: {
            type: "varchar",
            length: isMongo ? undefined : 255,
        },
        ownerId: {
            type: (isMongo ? "objectId" : "varchar"),
            length: isMongo ? undefined : 64,
        },
        books: {
            type: isMongo ? "simple-json" : "simple-json",
            nullable: true,
        },
    },
});
exports.AuthorEntity = AuthorEntity;
const UserEntity = new typeorm_1.EntitySchema({
    name: "User",
    tableName: "users",
    columns: {
        id: {
            type: (isMongo ? "objectId" : "uuid"),
            ...(isMongo ? { objectId: true } : {}),
            generated: isMongo ? true : "uuid",
            primary: true,
        },
        name: {
            type: "varchar",
            length: isMongo ? undefined : 255,
        },
        username: {
            type: "varchar",
            length: isMongo ? undefined : 64,
            unique: true,
            nullable: true,
        },
        email: {
            type: "varchar",
            length: isMongo ? undefined : 255,
            unique: true,
        },
        passwordHash: {
            type: "varchar",
            length: isMongo ? undefined : 255,
        },
    },
});
exports.UserEntity = UserEntity;
const options = {
    type: dbType,
    entities: [AuthorEntity, UserEntity],
    synchronize: false,
};
if (process.env.DATABASE_URL) {
    options.url = process.env.DATABASE_URL;
}
else if (dbType !== "mongodb") {
    Object.assign(options, {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE,
    });
}
const dataSource = new typeorm_1.DataSource(options);
exports.dataSource = dataSource;
async function initializeDatabase() {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is not configured");
    }
    if (!dataSource.isInitialized) {
        await dataSource.initialize();
    }
    return dataSource;
}
//# sourceMappingURL=data-source.js.map