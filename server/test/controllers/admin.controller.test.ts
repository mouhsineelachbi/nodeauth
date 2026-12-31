import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { HttpException, HttpStatus } from "@nestjs/common";
import { AdminController, requireAdmin } from "../../src/controllers/admin.controller";
import Users from "../../src/models/users";
import Authors from "../../src/models/authors";
import BookTypes from "../../src/models/book-types";

const originals = new Map<string, any>();

function replace(object: any, method: string, replacement: any) {
  const key = `${object === Users ? "Users" : object === Authors ? "Authors" : "BookTypes"}:${method}`;
  if (!originals.has(key)) originals.set(key, { object, method, original: object[method] });
  object[method] = replacement;
}

function req(session: any = {}) {
  return { session } as any;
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

async function expectHttp(action: () => unknown | Promise<unknown>, status: number, message?: string) {
  await assert.rejects(action, (error: unknown) => {
    assert.ok(error instanceof HttpException);
    assert.equal(error.getStatus(), status);
    if (message) assert.deepEqual(error.getResponse(), { error: message });
    return true;
  });
}

beforeEach(() => {
  process.env.ADMIN_EMAIL = "admin@example.com";
});

afterEach(() => {
  for (const { object, method, original } of originals.values()) object[method] = original;
  originals.clear();
  delete process.env.ADMIN_EMAIL;
});

test("requireAdmin rejects unauthenticated and non-admin users", () => {
  assert.throws(
    () => requireAdmin(req()),
    (error: unknown) => error instanceof HttpException && error.getStatus() === HttpStatus.UNAUTHORIZED,
  );
  assert.throws(
    () => requireAdmin(req({ userId: "u1", user: { email: "user@example.com" } })),
    (error: unknown) => error instanceof HttpException && error.getStatus() === HttpStatus.FORBIDDEN,
  );
});

test("AdminController.index builds flat book records", async () => {
  replace(Users, "find", async () => [{ id: "u1" }]);
  replace(Authors, "find", async () => [{
    id: "a1",
    name: "Alice",
    books: [{ name: "One" }],
  }]);
  replace(BookTypes, "find", async () => [{ name: "Novel" }]);

  const result = await new AdminController().index(req({ userId: "u1", isAdmin: true }));

  assert.deepEqual(result.users, [{ id: "u1" }]);
  assert.deepEqual(result.books, [{
    name: "One",
    authorName: "Alice",
    authorId: "a1",
    bookIndex: 0,
  }]);
});

test("AdminController.blockUser protects administrator accounts", async () => {
  replace(Users, "findOne", async () => new Users({ id: "u1", email: "admin@example.com" }));
  await expectHttp(
    () => new AdminController().blockUser(
      req({ userId: "u1", isAdmin: true }),
      res(),
      "u1",
    ),
    HttpStatus.FORBIDDEN,
    "Administrator accounts cannot be blocked.",
  );
});
