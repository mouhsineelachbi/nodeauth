"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const assert = strict_1.default;
const authors_1 = __importDefault(require("../models/authors"));
(0, node_test_1.default)("Author model requires a name", async () => {
    const author = new authors_1.default({});
    const error = author.validateSync();
    assert.ok(error.errors.name);
});
(0, node_test_1.default)("Author model accepts a name", async () => {
    const author = new authors_1.default({ name: "Katherine Johnson" });
    const error = author.validateSync();
    assert.equal(error, undefined);
    assert.equal(author.name, "Katherine Johnson");
});
(0, node_test_1.default)("Author model stores structured books", () => {
    const author = new authors_1.default({
        name: "Ursula Le Guin",
        books: [
            { name: "A Wizard of Earthsea", number: "1" },
            { name: "The Tombs of Atuan", number: "2" },
        ],
    });
    assert.equal(author.validateSync(), undefined);
    assert.deepEqual(author.books, [
        { name: "A Wizard of Earthsea", number: "1" },
        { name: "The Tombs of Atuan", number: "2" },
    ]);
});
(0, node_test_1.default)("Author model rejects a book without a number", () => {
    const author = new authors_1.default({
        name: "Ursula Le Guin",
        books: [{ name: "A Wizard of Earthsea", number: "" }],
    });
    assert.ok(author.validateSync().errors.books);
});
//# sourceMappingURL=models.test.js.map