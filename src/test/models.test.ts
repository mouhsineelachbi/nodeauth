import test from "node:test";
import assertStrict from "node:assert/strict";
const assert: any = assertStrict;
import Authors from "../models/authors";

test("Author model requires a name", async () => {
  const author = new Authors({});
  const error: any = author.validateSync();

  assert.ok(error.errors.name);
});

test("Author model accepts a name", async () => {
  const author = new Authors({ name: "Katherine Johnson" });
  const error = author.validateSync();

  assert.equal(error, undefined);
  assert.equal(author.name, "Katherine Johnson");
});

test("Author model stores structured books", () => {
  const author = new Authors({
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

test("Author model rejects a book without a number", () => {
  const author = new Authors({
    name: "Ursula Le Guin",
    books: [{ name: "A Wizard of Earthsea", number: "" }],
  });

  assert.ok((author.validateSync() as any).errors.books);
});
