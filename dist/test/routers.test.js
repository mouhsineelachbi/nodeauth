"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const assert = strict_1.default;
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const express_ejs_layouts_1 = __importDefault(require("express-ejs-layouts"));
const node_path_1 = __importDefault(require("node:path"));
const authors_1 = __importDefault(require("../models/authors"));
const authors_2 = __importDefault(require("../routers/authors"));
function createApp() {
    const app = (0, express_1.default)();
    app.set("view engine", "ejs");
    app.set("views", node_path_1.default.join(process.cwd(), "views"));
    app.set("layout", "layouts/layout");
    app.use(express_ejs_layouts_1.default);
    app.use(body_parser_1.default.urlencoded({ extended: false }));
    app.use((req, res, next) => {
        req.session = { userId: "test-user", user: { name: "Test User" } };
        next();
    });
    app.use("/authors", authors_2.default);
    return app;
}
async function request(app, route, options) {
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    try {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${route}`, options);
        return { response, html: await response.text() };
    }
    finally {
        await new Promise((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });
    }
}
(0, node_test_1.default)("authors index lists all authors when no name is supplied", async () => {
    const originalFind = authors_1.default.find;
    authors_1.default.find = async () => [{ name: "Ada Lovelace" }];
    try {
        const { response, html } = await request(createApp(), "/authors");
        assert.ok(response.status === 200);
        assert.ok(html.includes("Ada Lovelace"));
    }
    finally {
        authors_1.default.find = originalFind;
    }
});
(0, node_test_1.default)("authors index escapes search input and renders matches", async () => {
    const originalFind = authors_1.default.find;
    let searchOptions;
    authors_1.default.find = async (options) => {
        searchOptions = options;
        return [{ name: "A.* Person" }];
    };
    try {
        const { response, html } = await request(createApp(), "/authors?name=A.*");
        assert.ok(response.status === 200);
        assert.ok(/A\\.\\*/.test(searchOptions.name.source));
        assert.ok(html.includes("A.* Person"));
    }
    finally {
        authors_1.default.find = originalFind;
    }
});
(0, node_test_1.default)("authors index redirects home when loading authors fails", async () => {
    const originalFind = authors_1.default.find;
    authors_1.default.find = async () => {
        throw new Error("database unavailable");
    };
    try {
        const { response } = await request(createApp(), "/authors", {
            redirect: "manual",
        });
        assert.ok(response.status === 302);
        assert.ok(response.headers.get("location") === "/");
    }
    finally {
        authors_1.default.find = originalFind;
    }
});
(0, node_test_1.default)("posting a valid author redirects to the authors list", async () => {
    const originalSave = authors_1.default.prototype.save;
    const originalFindOne = authors_1.default.findOne;
    authors_1.default.findOne = async () => null;
    authors_1.default.prototype.save = async function () {
        assert.ok(this.name === "Grace Hopper");
        assert.deepEqual(this.books, [
            { name: "The Bug Hunter", number: "1" },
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
    }
    finally {
        authors_1.default.prototype.save = originalSave;
        authors_1.default.findOne = originalFindOne;
    }
});
(0, node_test_1.default)("posting an invalid author renders the form error", async () => {
    const originalSave = authors_1.default.prototype.save;
    const originalFindOne = authors_1.default.findOne;
    authors_1.default.findOne = async () => null;
    authors_1.default.prototype.save = async function () {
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
    }
    finally {
        authors_1.default.prototype.save = originalSave;
        authors_1.default.findOne = originalFindOne;
    }
});
//# sourceMappingURL=routers.test.js.map