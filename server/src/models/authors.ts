import { Column, Entity, ILike } from "typeorm";
import { ObjectId } from "mongodb";
import { dataSource } from "../database/connection";
import { PrimaryIdColumn } from "../database/entity-id";

export interface Book {
  name: string;
  number: string;
  type: string;
  publicationDate: string;
  coverImageUrl: string;
}

@Entity("authors")
export default class Authors {
  @PrimaryIdColumn()
  id: any;
  @Column({ type: "varchar", length: 255 })
  name: string;
  @Column({ type: "varchar", length: 64, nullable: true })
  ownerId: any;
  @Column({ type: "simple-json", nullable: true })
  books: Book[];

  constructor(data: any = {}) {
    this.id = data.id || data._id;
    this.name = String(data.name || "").trim();
    this.ownerId = data.ownerId;
    this.books = Array.isArray(data.books)
      ? data.books.filter((book) => book && String(book.name || "").trim()).map((book) => ({
          name: String(book.name).trim(),
          number: String(book.number || "").trim(),
          type: String(book.type || "").trim(),
          publicationDate: String(book.publicationDate || "").trim(),
          coverImageUrl: String(book.coverImageUrl || "").trim(),
        }))
      : [];
  }

  static async find(search: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository: any = dataSource.getMongoRepository(Authors);
      const where: any = {};
      if (search.name instanceof RegExp) where.name = search.name;
      if (search.ownerId) {
        const ownerId = String(search.ownerId);
        where.ownerId = ObjectId.isValid(ownerId) ? { $in: [new ObjectId(ownerId), ownerId] } : ownerId;
      }
      const authors = await repository.find(where);
      return authors.map((author: any) => new Authors(author));
    }
    const repository: any = dataSource.getRepository(Authors);
    const options: any = {};
    if (search.name instanceof RegExp) {
      const name = search.name.source.replace(/^\^|\$$/g, "").replace(/\\([.*+?^${}()|[\]\\])/g, "$1");
      options.where = { name: ILike(`%${name}%`) };
    }
    if (search.ownerId) options.where = { ...options.where, ownerId: search.ownerId };
    return (await repository.find(options)).map((author: any) => new Authors(author));
  }

  static async findOne(search: any = {}) {
    if (dataSource.options.type === "mongodb") {
      const repository: any = dataSource.getMongoRepository(Authors);
      const where: any = { ...search };
      if (search.id && ObjectId.isValid(String(search.id))) {
        where._id = new ObjectId(String(search.id));
        delete where.id;
      }
      if (search.ownerId) {
        const ownerId = String(search.ownerId);
        where.ownerId = ObjectId.isValid(ownerId) ? { $in: [new ObjectId(ownerId), ownerId] } : ownerId;
      }
      const author = await repository.findOne({ where });
      return author ? new Authors(author) : null;
    }
    const repository: any = dataSource.getRepository(Authors);
    const where = { ...search };
    if (where.name instanceof RegExp) where.name = where.name.source.replace(/^\^|\$$/g, "");
    const author = await repository.findOne({ where });
    return author ? new Authors(author) : null;
  }

  async save() {
    if (dataSource.options.type === "mongodb") {
      const repository: any = dataSource.getMongoRepository(Authors);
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
    const repository: any = dataSource.getRepository(Authors);
    const saved = await repository.save({ id: this.id || undefined, name: this.name, ownerId: this.ownerId, books: this.books });
    this.id = saved.id;
    return this;
  }

  async remove() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(Authors)
      : dataSource.getRepository(Authors);
    await repository.delete(this.id);
  }
}
