const test = require("node:test");
const assert = require("node:assert/strict");
const { app } = require("../server");

async function withServer(callback) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    await callback(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => {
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
  });
});

test("authors new page renders the create form", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/authors/new`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h2>New Author<\/h2>/);
    assert.match(html, /action="\/authors"/);
  });
});
