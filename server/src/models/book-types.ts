import { ObjectId } from "mongodb";
import { Column, Entity } from "typeorm";
import { dataSource } from "../database/connection";
import { PrimaryIdColumn } from "../database/entity-id";

@Entity("book_types")
export default class BookTypes {
  @PrimaryIdColumn()
  id: any;
  @Column({ type: "varchar", length: 100, unique: true })
  name: string;

  constructor(data: any = {}) {
    this.id = data.id || data._id;
    this.name = String(data.name || "").trim();
  }

  static async find() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(BookTypes)
      : dataSource.getRepository(BookTypes);
    const items = await repository.find({ order: { name: "ASC" } });
    return items.map((item: any) => new BookTypes(item));
  }

  static async findOne(search: any = {}) {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(BookTypes)
      : dataSource.getRepository(BookTypes);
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
      ? dataSource.getMongoRepository(BookTypes)
      : dataSource.getRepository(BookTypes);
    const saved = await repository.save({ id: this.id, name: this.name });
    this.id = saved.id;
    return this;
  }

  async remove() {
    const repository: any = dataSource.options.type === "mongodb"
      ? dataSource.getMongoRepository(BookTypes)
      : dataSource.getRepository(BookTypes);
    await repository.delete(this.id);
  }
}
