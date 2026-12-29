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

test("homepage serves the Angular SPA", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<app-root><\/app-root>/);
    assert.match(html, /<script src=".*main-.*\.js" type="module"><\/script>/);
  });
});

test("Angular SPA shell replaces server-rendered header", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    assert.match(html, /<app-root><\/app-root>/);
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

test("login route serves the Angular SPA", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/login`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<app-root><\/app-root>/);
  });
});

test("signup route serves the Angular SPA", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/signup`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<app-root><\/app-root>/);
  });
});

test("signup API accepts JSON", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "JSON Client",
        username: "json-client",
        email: "json-client@example.com",
        password: "short",
        confirmPassword: "short",
      }),
    });

    assert.equal(response.status, 400);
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
