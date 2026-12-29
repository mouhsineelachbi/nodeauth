"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authors_1 = __importDefault(require("../models/authors"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const lodash_1 = __importDefault(require("lodash"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
const authorsSearchLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs for the authors index
});
router.use(auth_1.requireAuth);
// ALL Authors
router.get("/", authorsSearchLimiter, async (req, res) => {
    let searchOptions = {};
    searchOptions.ownerId = req.session.userId;
    if (typeof req.query.name === "string" && req.query.name !== "") {
        const safeName = lodash_1.default.escapeRegExp(req.query.name);
        searchOptions.name = new RegExp(safeName, "i");
    }
    try {
        const authors = await authors_1.default.find(searchOptions);
        res.render("authors/index", {
            authors: authors,
            searchOptions: req.query,
        });
    }
    catch {
        res.redirect("/");
    }
});
// New Author Route
router.get("/new", (req, res) => {
    res.render("authors/new", { author: new authors_1.default() });
});
router.post("/", async (req, res) => {
    const name = String(req.body.name || "").trim();
    const bookNames = Array.isArray(req.body.bookName)
        ? req.body.bookName
        : [req.body.bookName];
    const bookNumbers = Array.isArray(req.body.bookNumber)
        ? req.body.bookNumber
        : [req.body.bookNumber];
    const books = bookNames
        .map((bookName, index) => ({
        name: String(bookName || "").trim(),
        number: String(bookNumbers[index] || "").trim(),
    }))
        .filter((book) => book.name || book.number);
    const author = new authors_1.default({
        name,
        ownerId: req.session.userId,
        books,
    });
    const invalidBook = books.find((book) => !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1);
    if (invalidBook) {
        return res.render("authors/new", {
            author,
            errorMessage: "Every book must have both a name and a number",
        });
    }
    try {
        const escapedName = lodash_1.default.escapeRegExp(name);
        const existing = await authors_1.default.findOne({
            ownerId: req.session.userId,
            name: new RegExp(`^${escapedName}$`, "i"),
        });
        if (existing) {
            return res.render("authors/new", {
                author,
                errorMessage: "You already have an author with this name",
            });
        }
        const newAuthor = await author.save();
        void newAuthor;
        res.redirect("/authors");
    }
    catch {
        res.render("authors/new", {
            author: author,
            errorMessage: "Error creating Author",
        });
    }
});
exports.default = router;
//# sourceMappingURL=authors.js.map