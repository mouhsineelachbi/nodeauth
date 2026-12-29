import { dataSource } from "../orm/data-source";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

export default class Users {
  id: any;
  name: string;
  username: string;
  email: string;
  passwordHash: string;

  constructor(data: any = {}) {
    this.id = data.id;
    this.name = String(data.name || "").trim();
    this.username = String(data.username || "").trim();
    this.email = String(data.email || "").trim().toLowerCase();
    this.passwordHash = data.passwordHash || "";
  }

  static async findOne(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("User");
      const mongoWhere: any = { ...searchOptions };
      if (searchOptions.id && ObjectId.isValid(String(searchOptions.id))) {
        mongoWhere._id = new ObjectId(String(searchOptions.id));
        delete mongoWhere.id;
      }
      return repository.findOne({ where: mongoWhere });
    }
    const repository = dataSource.getRepository("User");
    return repository.findOne({ where: searchOptions });
  }

  static async create(data: any = {}) {
    if (dataSource.options.type === "mongodb") {
    const repository = dataSource.getMongoRepository("User");
    const saved = await repository.save(new Users(data));
    return saved;
    }
    const repository = dataSource.getRepository("User");
    return repository.save(new Users(data));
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
    });
    this.id = saved.id;
    return this;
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

