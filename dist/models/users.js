"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../orm/data-source");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const mongodb_1 = require("mongodb");
class Users {
    id;
    name;
    username;
    email;
    passwordHash;
    constructor(data = {}) {
        this.id = data.id;
        this.name = String(data.name || "").trim();
        this.username = String(data.username || "").trim();
        this.email = String(data.email || "").trim().toLowerCase();
        this.passwordHash = data.passwordHash || "";
    }
    static async findOne(searchOptions = {}) {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("User");
            const mongoWhere = { ...searchOptions };
            if (searchOptions.id && mongodb_1.ObjectId.isValid(String(searchOptions.id))) {
                mongoWhere._id = new mongodb_1.ObjectId(String(searchOptions.id));
                delete mongoWhere.id;
            }
            return repository.findOne({ where: mongoWhere });
        }
        const repository = data_source_1.dataSource.getRepository("User");
        return repository.findOne({ where: searchOptions });
    }
    static async create(data = {}) {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("User");
            const saved = await repository.save(new Users(data));
            return saved;
        }
        const repository = data_source_1.dataSource.getRepository("User");
        return repository.save(new Users(data));
    }
    async save() {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("User");
            const saved = await repository.save({
                id: this.id,
                name: this.name,
                username: this.username,
                email: this.email,
                passwordHash: this.passwordHash,
            });
            this.id = saved.id;
            return this;
        }
        const repository = data_source_1.dataSource.getRepository("User");
        const saved = await repository.save({
            id: this.id,
            name: this.name,
            username: this.username,
            email: this.email,
            passwordHash: this.passwordHash,
        });
        this.id = saved.id;
        return this;
    }
    async changePassword(currentPassword, newPassword, confirmPassword) {
        if (!currentPassword) {
            throw new Error("The current password is required.");
        }
        if (newPassword.length < 8) {
            throw new Error("The new password must contain at least 8 characters.");
        }
        if (newPassword !== confirmPassword) {
            throw new Error("The new password and confirmation do not match.");
        }
        if (!await bcryptjs_1.default.compare(currentPassword, this.passwordHash)) {
            throw new Error("The current password is incorrect.");
        }
        if (await bcryptjs_1.default.compare(newPassword, this.passwordHash)) {
            throw new Error("The new password must be different from the current password.");
        }
        this.passwordHash = await bcryptjs_1.default.hash(newPassword, 12);
    }
    validateSync() {
        const errors = {};
        if (!this.name)
            errors.name = new Error("Name is required");
        if (!this.email)
            errors.email = new Error("Email is required");
        if (!this.passwordHash)
            errors.passwordHash = new Error("Password hash is required");
        return Object.keys(errors).length ? { errors } : undefined;
    }
}
exports.default = Users;
//# sourceMappingURL=users.js.map