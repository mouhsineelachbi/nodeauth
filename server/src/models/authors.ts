import { dataSource } from "../orm/data-source";
import { ILike } from "typeorm";
import { ObjectId } from "mongodb";

export interface Book {
  name: string;
  number: string;
  type: string;
  publicationDate: string;
  coverImageUrl: string;
}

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
          type: String(book.type || "").trim(),
          publicationDate: String(book.publicationDate || "").trim(),
          coverImageUrl: String(book.coverImageUrl || "").trim(),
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
        const ownerId = String(searchOptions.ownerId);
        if (ObjectId.isValid(ownerId)) {
          mongoQuery.ownerId = {
            $in: [new ObjectId(ownerId), ownerId],
          };
        } else {
          mongoQuery.ownerId = ownerId;
        }
      }
      const authors = await repository.find(mongoQuery);
      return authors.map((author: any) => new Authors(author));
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
    const authors = await repository.find(options);
    return authors.map((author: any) => new Authors(author));
  }

  static async findOne(searchOptions: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository = dataSource.getMongoRepository("Author");
      const mongoWhere: any = { ...searchOptions };
      if (searchOptions.id && ObjectId.isValid(String(searchOptions.id))) {
        mongoWhere._id = new ObjectId(String(searchOptions.id));
        delete mongoWhere.id;
      }
      if (searchOptions.ownerId) {
        const ownerId = String(searchOptions.ownerId);
        if (ObjectId.isValid(ownerId)) {
          mongoWhere.ownerId = {
            $in: [new ObjectId(ownerId), ownerId],
          };
        } else {
          mongoWhere.ownerId = ownerId;
        }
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
      const ownerId = String(this.ownerId || "");
      const saved = await repository.save({
        id: this.id,
        name: this.name,
        ownerId: ObjectId.isValid(ownerId) ? new ObjectId(ownerId) : ownerId,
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

  async remove() {
    if (dataSource.options.type === "mongodb") {
      const repository: any = dataSource.getMongoRepository("Author");
      await repository.delete(this.id);
      return;
    }
    const repository: any = dataSource.getRepository("Author");
    await repository.delete(this.id);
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

