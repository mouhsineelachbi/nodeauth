import { dataSource } from "../orm/data-source";
import { ObjectId } from "mongodb";

export default class BookTypes {
  id: any;
  name: string;

  constructor(data: any = {}) {
    this.id = data.id || data._id;
    this.name = String(data.name || "").trim();
  }

  static async find() {
    const name = "BookType";
    const repository = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(name)
      : dataSource.getRepository(name);
    const items = await repository.find({ order: { name: "ASC" } });
    return items.map((item: any) => new BookTypes(item));
  }

  static async findOne(searchOptions: any = {}) {
    const name = "BookType";
    const repository = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(name)
      : dataSource.getRepository(name);
    const mongoWhere: any = { ...searchOptions };
    if (
      dataSource.options.type === "mongodb" &&
      searchOptions.id &&
      ObjectId.isValid(String(searchOptions.id))
    ) {
      mongoWhere._id = new ObjectId(String(searchOptions.id));
      delete mongoWhere.id;
    }
    const item = await repository.findOne({ where: mongoWhere });
    return item ? new BookTypes(item) : null;
  }

  async save() {
    const name = "BookType";
    const repository = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(name)
      : dataSource.getRepository(name);
    const saved = await repository.save({
      id: this.id,
      name: this.name,
    });
    this.id = saved.id;
    return this;
  }

  async remove() {
    const name = "BookType";
    const repository = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(name)
      : dataSource.getRepository(name);
    await repository.delete(this.id);
  }
}
