import test from "node:test";
import assertStrict from "node:assert/strict";
const assert: any = assertStrict;
import Users from "../models/users";
import bcrypt from "bcryptjs";

test("User model requires name, email, and password hash", () => {
  const user = new Users({});
  const error: any = user.validateSync();

  assert.ok(error.errors.name);
  assert.ok(error.errors.email);
  assert.ok(error.errors.passwordHash);
});

test("User model normalizes email", () => {
  const user = new Users({
    name: "Test User",
    email: "  USER@Example.COM ",
    passwordHash: "hashed-password",
  });

  assert.equal(user.email, "user@example.com");
  assert.equal(user.name, "Test User");
});

test("User model defaults to active and accepts blocked state", () => {
  const activeUser = new Users({ name: "Test User", email: "test@example.com" });
  const blockedUser = new Users({ name: "Blocked User", email: "blocked@example.com", blocked: true });

  assert.equal(activeUser.blocked, false);
  assert.equal(blockedUser.blocked, true);
});

test("User model changes a valid password", async () => {
  const user = new Users({
    name: "Test User",
    email: "test@example.com",
    passwordHash: await bcrypt.hash("old-password", 12),
  });

  await user.changePassword("old-password", "new-password", "new-password");

  assert.equal(await bcrypt.compare("new-password", user.passwordHash), true);
  assert.equal(await bcrypt.compare("old-password", user.passwordHash), false);
});

test("User model rejects an incorrect current password", async () => {
  const user = new Users({
    name: "Test User",
    email: "test@example.com",
    passwordHash: await bcrypt.hash("old-password", 12),
  });

  await assert.rejects(
    user.changePassword("wrong-password", "new-password", "new-password"),
    /current password is incorrect/i
  );
});

test("User model rejects mismatched or short passwords", async () => {
  const user = new Users({
    name: "Test User",
    email: "test@example.com",
    passwordHash: await bcrypt.hash("old-password", 12),
  });

  await assert.rejects(
    user.changePassword("old-password", "short", "short"),
    /at least 8 characters/i
  );
  await assert.rejects(
    user.changePassword("old-password", "new-password", "different-password"),
    /do not match/i
  );
});
