"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const assert = strict_1.default;
const server_1 = require("../server");
async function withServer(callback) {
    const server = server_1.app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    try {
        const address = server.address();
        await callback(`http://127.0.0.1:${address.port}`);
    }
    finally {
        await new Promise((resolve, reject) => {
            server.closeAllConnections?.();
            server.close((error) => (error ? reject(error) : resolve()));
        });
    }
}
(0, node_test_1.default)("homepage renders the library page", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/`);
        const html = await response.text();
        assert.equal(response.status, 200);
        assert.match(html, /My Library/);
        assert.match(html, /Welcome to My Library/);
    });
});
(0, node_test_1.default)("authors new page renders the create form", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/authors/new`, { redirect: "manual" });
        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), "/login");
    });
});
(0, node_test_1.default)("login page renders the sign-in form", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/login`);
        const html = await response.text();
        assert.equal(response.status, 200);
        assert.match(html, /Sign in to My Library/);
        assert.match(html, /name="email"/);
        assert.match(html, /name="password"/);
    });
});
(0, node_test_1.default)("signup page renders the account form", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/signup`);
        const html = await response.text();
        assert.equal(response.status, 200);
        assert.match(html, /Join My Library/);
        assert.match(html, /name="name"/);
        assert.match(html, /name="confirmPassword"/);
    });
});
(0, node_test_1.default)("profile page requires authentication", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/profile`, { redirect: "manual" });
        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), "/login");
    });
});
//# sourceMappingURL=server.test.js.map