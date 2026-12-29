const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const bodyParser = require("body-parser");
const expressLayouts = require("express-ejs-layouts");
const path = require("node:path");
const Authors = require("../models/authors");
const authorsRouter = require("../routers/authors");

function createApp() {
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "..", "views"));
  app.set("layout", "layouts/layout");
  app.use(expressLayouts);
  app.use(bodyParser.urlencoded({ extended: false }));
  app.use("/authors", authorsRouter);
  return app;
}

async function request(app, route, options) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}${route}`,
      options
    );
    return { response, html: await response.text() };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("authors index lists all authors when no name is supplied", async () => {
  const originalFind = Authors.find;
  Authors.find = async () => [{ name: "Ada Lovelace" }];

  try {
    const { response, html } = await request(createApp(), "/authors");
    assert.equal(response.status, 200);
    assert.match(html, /Ada Lovelace/);
  } finally {
    Authors.find = originalFind;
  }
});

test("authors index escapes search input and renders matches", async () => {
  const originalFind = Authors.find;
  let searchOptions;
  Authors.find = async (options) => {
    searchOptions = options;
    return [{ name: "A.* Person" }];
  };

  try {
    const { response, html } = await request(
      createApp(),
      "/authors?name=A.*"
    );
    assert.equal(response.status, 200);
    assert.match(searchOptions.name.source, /A\\.\\*/);
    assert.ok(html.includes("A.* Person"));
  } finally {
    Authors.find = originalFind;
  }
});

test("authors index redirects home when loading authors fails", async () => {
  const originalFind = Authors.find;
  Authors.find = async () => {
    throw new Error("database unavailable");
  };

  try {
    const { response } = await request(createApp(), "/authors", {
      redirect: "manual",
    });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/");
  } finally {
    Authors.find = originalFind;
  }
});

test("posting a valid author redirects to the authors list", async () => {
  const originalSave = Authors.prototype.save;
  Authors.prototype.save = async function () {
    assert.equal(this.name, "Grace Hopper");
    return this;
  };

  try {
    const { response } = await request(createApp(), "/authors", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=Grace+Hopper",
      redirect: "manual",
    });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/authors");
  } finally {
    Authors.prototype.save = originalSave;
  }
});

test("posting an invalid author renders the form error", async () => {
  const originalSave = Authors.prototype.save;
  Authors.prototype.save = async function () {
    throw new Error("validation failed");
  };

  try {
    const { response, html } = await request(createApp(), "/authors", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=",
    });
    assert.equal(response.status, 200);
    assert.match(html, /Error creating Author/);
  } finally {
    Authors.prototype.save = originalSave;
  }
});
