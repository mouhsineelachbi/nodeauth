import { ObjectId } from "mongodb";
import { dataSource } from "../database/data-source";

export default class BookTypes {
  id: any;
  name: string;

  constructor(data: any = {}) {
    this.id = data.id || data._id;
    this.name = String(data.name || "").trim();
  }

  static async find() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository("BookType")
      : dataSource.getRepository("BookType");
    const items = await repository.find({ order: { name: "ASC" } });
    return items.map((item: any) => new BookTypes(item));
  }

  static async findOne(search: any = {}) {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository("BookType")
      : dataSource.getRepository("BookType");
    const where: any = { ...search };
    if (dataSource.options.type === "mongodb" && search.id && ObjectId.isValid(String(search.id))) {
      where._id = new ObjectId(String(search.id));
      delete where.id;
    }
    const item = await repository.findOne({ where });
    return item ? new BookTypes(item) : null;
  }

  async save() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository("BookType")
      : dataSource.getRepository("BookType");
    const saved = await repository.save({ id: this.id, name: this.name });
    this.id = saved.id;
    return this;
  }

  async remove() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository("BookType")
      : dataSource.getRepository("BookType");
    await repository.delete(this.id);
  }
}
