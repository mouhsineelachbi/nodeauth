import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { BookTypeController } from "../../src/controllers/book-type.controller";
import BookTypes from "../../src/models/book-types";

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
  if (originalFindOne) BookTypes.findOne = originalFindOne;
  originalFindOne = undefined;
});

test("BookTypeController.create ignores duplicate names", async () => {
  originalFindOne = BookTypes.findOne;
  BookTypes.findOne = async () => new BookTypes({ id: "t1", name: "Novel" });
  const response = res();

  await new BookTypeController().create(req(), response, { name: "Novel" });

  assert.equal(response.redirectedTo, "/admin");
});
