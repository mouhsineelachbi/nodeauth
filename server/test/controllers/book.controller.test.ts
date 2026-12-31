import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { BookController } from "../../src/controllers/book.controller";
import Authors from "../../src/models/authors";

let originalFindOne: any;

function req() {
  return { session: { userId: "u1", isAdmin: true } } as any;
}

function res() {
  return {
    redirectedTo: null as string | null,
    redirect(url: string) {
      this.redirectedTo = url;
      return this;
    },
  } as any;
}

afterEach(() => {
  if (originalFindOne) Authors.findOne = originalFindOne;
  originalFindOne = undefined;
});

test("BookController.update applies valid fields and redirects", async () => {
  const author = new Authors({ id: "a1", books: [{ name: "Old", number: "1" }] });
  author.save = async () => author;
  originalFindOne = Authors.findOne;
  Authors.findOne = async () => author;
  const response = res();

  await new BookController().update(
    req(),
    response,
    "a1",
    "0",
    { name: "New", number: "2", type: "Novel", publicationDate: "2024", coverImageUrl: "/cover.jpg" },
  );

  assert.equal(author.books[0].name, "New");
  assert.equal(author.books[0].number, "2");
  assert.equal(response.redirectedTo, "/admin");
});

test("BookController.remove deletes a valid book", async () => {
  const author = new Authors({
    id: "a1",
    books: [{ name: "One" }, { name: "Two" }],
  });
  author.save = async () => author;
  originalFindOne = Authors.findOne;
  Authors.findOne = async () => author;
  const response = res();

  await new BookController().remove(req(), response, "a1", "0");

  assert.deepEqual(author.books.map((book) => book.name), ["Two"]);
  assert.equal(response.redirectedTo, "/admin");
});
