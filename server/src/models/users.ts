import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { dataSource } from "../database/data-source";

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

  static async findOne(search: any = {}) {
    const isMongo = dataSource.options.type === "mongodb";
    const repository: any = isMongo ? dataSource.getMongoRepository("User") : dataSource.getRepository("User");
    const where = { ...search };
    if (isMongo && search.id && ObjectId.isValid(String(search.id))) {
      where._id = new ObjectId(String(search.id));
      delete where.id;
    }
    const user = await repository.findOne({ where });
    return user ? new Users(user) : null;
  }

  static async find(search: any = {}) {
    const isMongo = dataSource.options.type === "mongodb";
    const repository: any = isMongo ? dataSource.getMongoRepository("User") : dataSource.getRepository("User");
    const users = await repository.find(isMongo ? { where: search } : { where: search });
    return users.map((user: any) => new Users(user));
  }

  static async create(data: any = {}) {
    const isMongo = dataSource.options.type === "mongodb";
    const repository: any = isMongo ? dataSource.getMongoRepository("User") : dataSource.getRepository("User");
    const saved = await repository.save(new Users(data));
    return new Users(saved);
  }

  async save() {
    const isMongo = dataSource.options.type === "mongodb";
    const repository: any = isMongo ? dataSource.getMongoRepository("User") : dataSource.getRepository("User");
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
    const isMongo = dataSource.options.type === "mongodb";
    const repository: any = isMongo ? dataSource.getMongoRepository("User") : dataSource.getRepository("User");
    await repository.delete(this.id);
  }

  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    if (!currentPassword) throw new Error("The current password is required.");
    if (newPassword.length < 8) throw new Error("The new password must contain at least 8 characters.");
    if (newPassword !== confirmPassword) throw new Error("The new password and confirmation do not match.");
    if (!await bcrypt.compare(currentPassword, this.passwordHash)) throw new Error("The current password is incorrect.");
    if (await bcrypt.compare(newPassword, this.passwordHash)) throw new Error("The new password must be different from the current password.");
    this.passwordHash = await bcrypt.hash(newPassword, 12);
  }
}
