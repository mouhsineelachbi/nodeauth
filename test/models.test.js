const test = require("node:test");
const assert = require("node:assert/strict");
const Authors = require("../models/authors");

test("Author model requires a name", async () => {
  const author = new Authors({});
  const error = await author.validate().catch((validationError) => validationError);

  assert.ok(error.errors.name);
});

test("Author model accepts a name", async () => {
  const author = new Authors({ name: "Katherine Johnson" });
  const error = await author.validate();

  assert.equal(error, undefined);
  assert.equal(author.name, "Katherine Johnson");
});
