import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { HttpException, HttpStatus } from "@nestjs/common";
import { AppController } from "../../src/controllers/app.controller";
import Users from "../../src/models/users";

const originals = new Map<string, any>();

function replace(object: any, method: string, replacement: any) {
  const key = `${object === Users ? "Users" : "bcrypt"}:${method}`;
  if (!originals.has(key)) originals.set(key, { object, method, original: object[method] });
  object[method] = replacement;
}

function req(session: any = {}) {
  return {
    session: {
      save: (callback: (error?: Error) => void) => callback(),
      destroy: (callback: () => void) => callback(),
      ...session,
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

test("AppController.session reports authentication state", () => {
  const controller = new AppController();
  assert.deepEqual(
    controller.session(req({ userId: "u1", user: { id: "u1" }, isAdmin: true })),
    { authenticated: true, user: { id: "u1" }, isAdmin: true },
  );
  assert.deepEqual(controller.session(req()), { authenticated: false, user: null, isAdmin: false });
});

test("AppController.login rejects short passwords", async () => {
  await expectHttp(
    () => new AppController().login(req(), { email: "a@b.com", password: "short" }),
    HttpStatus.BAD_REQUEST,
    "Invalid email or password.",
  );
});

test("AppController.login authenticates a valid user", async () => {
  const user = new Users({
    id: "u1",
    name: "Alice",
    username: "alice",
    email: "alice@example.com",
    passwordHash: "hash",
  });
  replace(Users, "findOne", async () => user);
  replace(bcrypt, "compare", async () => true);
  const request = req();

  const result = await new AppController().login(
    request,
    { email: " ALICE@example.com ", password: "password1" },
  );

  assert.equal(request.session.userId, "u1");
  assert.equal(request.session.isAdmin, false);
  assert.equal(result.user.email, "alice@example.com");
});

test("AppController.signup rejects mismatched passwords", async () => {
  await expectHttp(
    () => new AppController().signup(req(), {
      name: "Alice",
      username: "alice",
      email: "alice@example.com",
      password: "password1",
      confirmPassword: "password2",
    }),
    HttpStatus.BAD_REQUEST,
  );
});

test("AppController.signup rejects an existing email", async () => {
  replace(Users, "findOne", async () => new Users({ id: "existing" }));
  await expectHttp(
    () => new AppController().signup(req(), {
      name: "Alice",
      username: "alice",
      email: "alice@example.com",
      password: "password1",
      confirmPassword: "password1",
    }),
    HttpStatus.CONFLICT,
    "An account already exists with that email.",
  );
});

test("AppController.getProfile requires authentication", async () => {
  await expectHttp(
    () => new AppController().getProfile(req()),
    HttpStatus.UNAUTHORIZED,
    "Authentication required.",
  );
});

test("AppController.updateProfile rejects duplicate usernames", async () => {
  const user = new Users({ id: "u1", username: "old", email: "old@example.com" });
  replace(Users, "findOne", async (search: any) =>
    search.id ? user : new Users({ id: "u2", username: "taken" }),
  );
  await expectHttp(
    () => new AppController().updateProfile(
      req({ userId: "u1" }),
      { username: "taken", email: "new@example.com" },
    ),
    HttpStatus.CONFLICT,
    "That username is already in use.",
  );
});
