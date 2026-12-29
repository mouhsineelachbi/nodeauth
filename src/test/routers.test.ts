import test from "node:test";
import assertStrict from "node:assert/strict";
const assert: any = assertStrict;
import express from "express";
import bodyParser from "body-parser";
import expressLayouts from "express-ejs-layouts";
import path from "node:path";
import Authors from "../models/authors";
import authorsRouter from "../routers/authors";
import { AddressInfo } from "node:net";

function createApp() {
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.join(process.cwd(), "views"));
  app.set("layout", "layouts/layout");
  app.use(expressLayouts);
  app.use(bodyParser.urlencoded({ extended: false }));
  app.use((req, res, next) => {
    (req as any).session = { userId: "test-user", user: { name: "Test User" } };
    next();
  });
  app.use("/authors", authorsRouter);
  return app;
}

async function request(app: express.Express, route: string, options?: RequestInit) {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));

  try {
    const response = await fetch(
      `http://127.0.0.1:${(server.address() as AddressInfo).port}${route}`,
      options
    );
    return { response, html: await response.text() };
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("authors index lists all authors when no name is supplied", async () => {
  const originalFind = Authors.find;
  Authors.find = async () => [{ name: "Ada Lovelace" }];

  try {
    const { response, html } = await request(createApp(), "/authors", {
      headers: { accept: "application/json" },
    });
    assert.ok(response.status === 200);
    assert.ok(html.includes("Ada Lovelace"));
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
      "/authors?name=A.*",
      { headers: { accept: "application/json" } }
    );
    assert.ok(response.status === 200);
    assert.ok(/A\\.\\*/.test(searchOptions.name.source));
    assert.ok(html.includes("A.* Person"));
  } finally {
    Authors.find = originalFind;
  }
});

test("authors index returns an error when loading authors fails", async () => {
  const originalFind = Authors.find;
  Authors.find = async () => {
    throw new Error("database unavailable");
  };

  try {
    const { response } = await request(createApp(), "/authors", {
      headers: { accept: "application/json" },
      redirect: "manual",
    });
    assert.ok(response.status === 500);
  } finally {
    Authors.find = originalFind;
  }
});

test("posting a valid author redirects to the authors list", async () => {
  const originalSave = Authors.prototype.save;
  const originalFindOne = Authors.findOne;
  Authors.findOne = async () => null;
  Authors.prototype.save = async function () {
    assert.ok(this.name === "Grace Hopper");
    assert.deepEqual(this.books, [
      {
        name: "The Bug Hunter",
        number: "1",
        type: "",
        publicationDate: "",
        coverImageUrl: "",
      },
    ]);
    return this;
  };

  try {
    const { response } = await request(createApp(), "/authors", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=Grace+Hopper&bookName=The+Bug+Hunter&bookNumber=1",
      redirect: "manual",
    });
    assert.ok(response.status === 302);
    assert.ok(response.headers.get("location") === "/authors");
  } finally {
    Authors.prototype.save = originalSave;
    Authors.findOne = originalFindOne;
  }
});

test("posting an invalid author renders the form error", async () => {
  const originalSave = Authors.prototype.save;
  const originalFindOne = Authors.findOne;
  Authors.findOne = async () => null;
  Authors.prototype.save = async function () {
    throw new Error("validation failed");
  };

  try {
    const { response, html } = await request(createApp(), "/authors", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=",
    });
    assert.ok(response.status === 200);
    assert.match(html, /Error creating Author/);
  } finally {
    Authors.prototype.save = originalSave;
    Authors.findOne = originalFindOne;
  }
});
