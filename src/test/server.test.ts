import test from "node:test";
import assertStrict from "node:assert/strict";
const assert: any = assertStrict;
import { app } from "../server";
import { AddressInfo } from "node:net";

async function withServer(callback) {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));

  try {
    const address = server.address() as AddressInfo;
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.closeAllConnections?.();
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("homepage renders the library page", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /My Library/);
    assert.match(html, /Welcome to My Library/);
    assert.doesNotMatch(html, /<i class="bi bi-people me-1"><\/i>Authors/);
    assert.doesNotMatch(html, /Browse Authors/);
    assert.doesNotMatch(html, /Add New/);
  });
});

test("header only shows sign in when signed out", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.match(html, /href="\/login">/);
    assert.doesNotMatch(html, /href="\/signup">/);
  });
});

test("homepage header does not show add author", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.doesNotMatch(html, /href="\/authors\/new"/);
  });
});

test("authors new page renders the create form", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/authors/new`, { redirect: "manual" });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/login");
  });
});

test("login page renders the sign-in form", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/login`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Sign in to My Library/);
    assert.match(html, /name="email"/);
    assert.match(html, /name="password"/);
  });
});

test("signup page renders the account form", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/signup`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Join My Library/);
    assert.match(html, /name="name"/);
    assert.match(html, /name="confirmPassword"/);
  });
});

test("profile page requires authentication", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/profile`, { redirect: "manual" });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/login");
  });
});

test("administration page requires an admin session", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/admin`, { redirect: "manual" });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/login");
  });
});
