import { dataSource } from "../orm/data-source";
import { ILike } from "typeorm";
import { ObjectId } from "mongodb";

export interface Book { name: string; number: string }

export default class Authors {
  id: any;
  name: string;
  ownerId: any;
  books: Book[];

  constructor(data: any = {}) {
    this.id = data.id;
    this.name = data.name || "";
    this.ownerId = data.ownerId;
    this.books = Array.isArray(data.books)
      ? data.books
        .filter((book) => book && String(book.name || "").trim())
        .map((book) => ({
          name: String(book.name).trim(),
          number: String(book.number || "").trim(),
        }))
      : [];
  }

  static async find(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository: any = dataSource.getMongoRepository("Author");
      const mongoQuery: any = {};
      if (searchOptions.name instanceof RegExp) {
        mongoQuery.name = searchOptions.name;
      }
      if (searchOptions.ownerId) {
        mongoQuery.ownerId = ObjectId.isValid(String(searchOptions.ownerId))
          ? new ObjectId(String(searchOptions.ownerId))
          : searchOptions.ownerId;
      }
      return repository.find(mongoQuery);
    }

    const repository: any = dataSource.getRepository("Author");
    const options: any = {};
    if (searchOptions.name instanceof RegExp) {
      const name = searchOptions.name.source
        .replace(/^\\./, "")
        .replace(/\\([.*+?^${}()|[\]\\])/g, "$1");
      options.where = { name: ILike(`%${name}%`) };
    }
    if (searchOptions.ownerId) {
      options.where = { ...options.where, ownerId: searchOptions.ownerId };
    }
    return repository.find(options);
  }

  static async findOne(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("Author");
      const mongoWhere: any = { ...searchOptions };
      if (searchOptions.ownerId) {
        mongoWhere.ownerId = ObjectId.isValid(String(searchOptions.ownerId))
          ? new ObjectId(String(searchOptions.ownerId))
          : searchOptions.ownerId;
      }
      return repository.findOne({ where: mongoWhere });
    }
    const repository = dataSource.getRepository("Author");
    const sqlSearch = { ...searchOptions };
    if (sqlSearch.name instanceof RegExp) {
      sqlSearch.name = sqlSearch.name.source.replace(/^\^|\$$/g, "");
    }
    return repository.findOne({ where: sqlSearch });
  }

  async save() {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("Author");
      const saved = await repository.save({
        id: this.id,
        name: this.name,
        ownerId: this.ownerId,
        books: this.books,
      });
      this.id = saved.id;
      return this;
    }

    const repository = dataSource.getRepository("Author");
    const saved = await repository.save({
      id: this.id || undefined,
      name: this.name,
      ownerId: this.ownerId,
      books: this.books,
    });
    this.id = saved.id;
    return this;
  }

  validateSync() {
    const errors: any = {};
    const validationErrors: any = errors as any;
    if (!this.name) validationErrors.name = new Error("Name is required");
    const invalidBook = this.books.find((book) =>
      !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1
    );
    if (invalidBook) errors.books = new Error("Every book must have a name and number");
    return Object.keys(errors).length ? { errors } : undefined;
  }
}

