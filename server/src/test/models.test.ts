import test from "node:test";
import assertStrict from "node:assert/strict";
const assert: any = assertStrict;
import Authors from "../models/authors";
import Users from "../models/users";
import bcrypt from "bcryptjs";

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

test("Author model normalizes missing books to an empty array", () => {
  const author = new Authors({ name: "Legacy Author" });

  assert.deepEqual(author.books, []);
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
    {
      name: "A Wizard of Earthsea",
      number: "1",
      type: "",
      publicationDate: "",
      coverImageUrl: "",
    },
    {
      name: "The Tombs of Atuan",
      number: "2",
      type: "",
      publicationDate: "",
      coverImageUrl: "",
    },
  ]);
});

test("Author model rejects a book without a number", () => {
  const author = new Authors({
    name: "Ursula Le Guin",
    books: [{ name: "A Wizard of Earthsea", number: "" }],
  });

  assert.ok((author.validateSync() as any).errors.books);
});

test("User model reads MongoDB _id and changes a password", async () => {
  const passwordHash = await bcrypt.hash("Password123!", 12);
  const user = new Users({
    _id: "507f1f77bcf86cd799439011",
    name: "Profile Check",
    username: "profilecheck",
    email: "profile@example.com",
    passwordHash,
  });

  await user.changePassword(
    "Password123!",
    "NewPassword456!",
    "NewPassword456!"
  );

  assert.equal(String(user.id), "507f1f77bcf86cd799439011");
  assert.ok(await bcrypt.compare("NewPassword456!", user.passwordHash));
});
