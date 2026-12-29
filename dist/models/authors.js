"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../orm/data-source");
const typeorm_1 = require("typeorm");
const mongodb_1 = require("mongodb");
class Authors {
    id;
    name;
    ownerId;
    books;
    constructor(data = {}) {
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
    static async find(searchOptions = {}) {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("Author");
            const mongoQuery = {};
            if (searchOptions.name instanceof RegExp) {
                mongoQuery.name = searchOptions.name;
            }
            if (searchOptions.ownerId) {
                mongoQuery.ownerId = mongodb_1.ObjectId.isValid(String(searchOptions.ownerId))
                    ? new mongodb_1.ObjectId(String(searchOptions.ownerId))
                    : searchOptions.ownerId;
            }
            return repository.find(mongoQuery);
        }
        const repository = data_source_1.dataSource.getRepository("Author");
        const options = {};
        if (searchOptions.name instanceof RegExp) {
            const name = searchOptions.name.source
                .replace(/^\\./, "")
                .replace(/\\([.*+?^${}()|[\]\\])/g, "$1");
            options.where = { name: (0, typeorm_1.ILike)(`%${name}%`) };
        }
        if (searchOptions.ownerId) {
            options.where = { ...options.where, ownerId: searchOptions.ownerId };
        }
        return repository.find(options);
    }
    static async findOne(searchOptions = {}) {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("Author");
            const mongoWhere = { ...searchOptions };
            if (searchOptions.ownerId) {
                mongoWhere.ownerId = mongodb_1.ObjectId.isValid(String(searchOptions.ownerId))
                    ? new mongodb_1.ObjectId(String(searchOptions.ownerId))
                    : searchOptions.ownerId;
            }
            return repository.findOne({ where: mongoWhere });
        }
        const repository = data_source_1.dataSource.getRepository("Author");
        const sqlSearch = { ...searchOptions };
        if (sqlSearch.name instanceof RegExp) {
            sqlSearch.name = sqlSearch.name.source.replace(/^\^|\$$/g, "");
        }
        return repository.findOne({ where: sqlSearch });
    }
    async save() {
        if (data_source_1.dataSource.options.type === "mongodb") {
            const repository = data_source_1.dataSource.getMongoRepository("Author");
            const saved = await repository.save({
                id: this.id,
                name: this.name,
                ownerId: this.ownerId,
                books: this.books,
            });
            this.id = saved.id;
            return this;
        }
        const repository = data_source_1.dataSource.getRepository("Author");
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
        const errors = {};
        const validationErrors = errors;
        if (!this.name)
            validationErrors.name = new Error("Name is required");
        const invalidBook = this.books.find((book) => !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1);
        if (invalidBook)
            errors.books = new Error("Every book must have a name and number");
        return Object.keys(errors).length ? { errors } : undefined;
    }
}
exports.default = Authors;
//# sourceMappingURL=authors.js.map