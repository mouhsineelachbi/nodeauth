import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { HttpException, HttpStatus } from "@nestjs/common";
import { AuthorController } from "../../src/controllers/author.controller";
import Authors from "../../src/models/authors";
import BookTypes from "../../src/models/book-types";

const originals = new Map<string, any>();

function replace(object: any, method: string, replacement: any) {
  const key = `${object === Authors ? "Authors" : "BookTypes"}:${method}`;
  if (!originals.has(key)) originals.set(key, { object, method, original: object[method] });
  object[method] = replacement;
}

function req(session: any = {}) {
  return { session } as any;
}

async function expectHttp(action: () => unknown | Promise<unknown>, status: number, message?: string) {
  await assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof HttpException);
    assert.equal(error.getStatus(), status);
    if (message) assert.deepEqual(error.getResponse(), { error: message });
    return true;
  });
}

afterEach(() => {
  for (const { object, method, original } of originals.values()) object[method] = original;
  originals.clear();
});

test("AuthorController.findAll requires authentication", async () => {
  await expectHttp(
    () => new AuthorController().findAll(req()),
    HttpStatus.UNAUTHORIZED,
    "Authentication required.",
  );
});

test("AuthorController.findAll escapes search text and returns book types", async () => {
  let search: any;
  replace(Authors, "find", async (where: any) => {
    search = where;
    return [{ id: "a1", name: "Alice" }];
  });
  replace(BookTypes, "find", async () => [{ name: "Novel" }, { name: "Essay" }]);

  const result = await new AuthorController().findAll(req({ userId: "u1" }), "A.*");

  assert.equal(search.ownerId, "u1");
  assert.equal(search.name.source, "A\\.\\*");
  assert.deepEqual(result, {
    authors: [{ id: "a1", name: "Alice" }],
    bookTypes: ["Novel", "Essay"],
  });
});

test("AuthorController.findAll shows all authors to administrators", async () => {
  let search: any;
  replace(Authors, "find", async (where: any) => {
    search = where;
    return [{ id: "a1", name: "Alice" }, { id: "a2", name: "Bob" }];
  });
  replace(BookTypes, "find", async () => []);

  const result = await new AuthorController().findAll(
    req({ userId: "admin1", isAdmin: true }),
  );

  assert.deepEqual(search, {});
  assert.equal(result.authors.length, 2);
});

test("AuthorController.findAll paginates authors", async () => {
  replace(Authors, "find", async () => [
    { id: "a1", name: "Alice" },
    { id: "a2", name: "Bob" },
    { id: "a3", name: "Carol" },
  ]);
  replace(BookTypes, "find", async () => []);

  const result = await new AuthorController().findAll(
    req({ userId: "admin1", isAdmin: true }),
    undefined,
    "2",
    "1",
  );

  assert.deepEqual(result.authors, [{ id: "a2", name: "Bob" }]);
  assert.deepEqual(result.pagination, { page: 2, limit: 1, total: 3, totalPages: 3 });
});

test("AuthorController.create validates name and book numbers", async () => {
  await expectHttp(
    () => new AuthorController().create(req({ userId: "u1" }), {}),
    HttpStatus.BAD_REQUEST,
    "Author name is required.",
  );
  await expectHttp(
    () => new AuthorController().create(req({ userId: "u1" }), {
      name: "Alice",
      books: [{ name: "Book", number: "zero" }],
    }),
    HttpStatus.BAD_REQUEST,
    "Every book must have a name and number.",
  );
});
