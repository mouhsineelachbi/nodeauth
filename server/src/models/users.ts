import { dataSource } from "../orm/data-source";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

export default class Users {
  id: any;
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  avatarUrl: string;
  timezone: string;
  blocked: boolean;

  constructor(data: any = {}) {
    this.id = data.id || data._id;
    this.name = String(data.name || "").trim();
    this.username = String(data.username || "").trim();
    this.email = String(data.email || "").trim().toLowerCase();
    this.passwordHash = data.passwordHash || "";
    this.avatarUrl = String(data.avatarUrl || "").trim();
    this.timezone = String(data.timezone || "UTC").trim() || "UTC";
    this.blocked = Boolean(data.blocked);
  }

  static async findOne(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      const mongoWhere: any = { ...searchOptions };
      if (searchOptions.id && ObjectId.isValid(String(searchOptions.id))) {
        mongoWhere._id = new ObjectId(String(searchOptions.id));
        delete mongoWhere.id;
      }
      const user = await repository.findOne({ where: mongoWhere });
      return user ? new Users(user) : null;
    }

    const repository = dataSource.getRepository("User");
    const user = await repository.findOne({ where: searchOptions });
    return user ? new Users(user) : null;
  }

  static async find(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      const users = await repository.find({ where: searchOptions });
      return users.map((user: any) => new Users(user));
    }
    const repository = dataSource.getRepository("User");
    const users = await repository.find({ where: searchOptions });
    return users.map((user: any) => new Users(user));
  }

  static async create(data: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      const saved = await repository.save(new Users(data));
      return new Users(saved);
    }
    const repository = dataSource.getRepository("User");
    const saved = await repository.save(new Users(data));
    return new Users(saved);
  }

  async save() {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      const saved = await repository.save({
        id: this.id,
        name: this.name,
        username: this.username,
        email: this.email,
        passwordHash: this.passwordHash,
        avatarUrl: this.avatarUrl,
        timezone: this.timezone,
        blocked: this.blocked,
      });
      this.id = saved.id;
      return this;
    }

    const repository = dataSource.getRepository("User");
    const saved = await repository.save({
      id: this.id,
      name: this.name,
      username: this.username,
      email: this.email,
      passwordHash: this.passwordHash,
      avatarUrl: this.avatarUrl,
      timezone: this.timezone,
      blocked: this.blocked,
    });
    this.id = saved.id;
    return this;
  }

  async remove() {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      await repository.delete(this.id);
      return;
    }
    const repository = dataSource.getRepository("User");
    await repository.delete(this.id);
  }

  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    if (!currentPassword) {
      throw new Error("The current password is required.");
    }
    if (newPassword.length < 8) {
      throw new Error("The new password must contain at least 8 characters.");
    }
    if (newPassword !== confirmPassword) {
      throw new Error("The new password and confirmation do not match.");
    }
    if (!await bcrypt.compare(currentPassword, this.passwordHash)) {
      throw new Error("The current password is incorrect.");
    }
    if (await bcrypt.compare(newPassword, this.passwordHash)) {
      throw new Error("The new password must be different from the current password.");
    }

    this.passwordHash = await bcrypt.hash(newPassword, 12);
  }

  validateSync() {
    const errors: any = {};
    if (!this.name) errors.name = new Error("Name is required");
    if (!this.email) errors.email = new Error("Email is required");
    if (!this.passwordHash) errors.passwordHash = new Error("Password hash is required");
    return Object.keys(errors).length ? { errors } : undefined;
  }
}

