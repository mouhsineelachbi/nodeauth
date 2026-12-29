import express, { Request, Response } from "express";
import Authors from "../models/authors";
import RateLimit from "express-rate-limit";
import _ from "lodash";
import { requireAuth } from "../middleware/auth";
import BookTypes from "../models/bookTypes";
import path from "node:path";

const router = express.Router();

const authorsSearchLimiter = RateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs for the authors index
});

const authorsCreateLimiter = RateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 create attempts per windowMs
});

const defaultBookTypes = [
  "Fiction",
  "Non-fiction",
  "Biography",
  "Fantasy",
  "Science Fiction",
  "Mystery",
  "Romance",
  "History",
  "Poetry",
  "Other",
];

async function renderAuthorForm(req: Request, res: Response, author: Authors, errorMessage?: string) {
  let bookTypes = defaultBookTypes;
  try {
    const configuredTypes = await BookTypes.find();
    if (configuredTypes.length) {
      bookTypes = configuredTypes.map((bookType) => bookType.name);
    }
  } catch {
    // Keep the built-in choices available if the database is temporarily unavailable.
  }
  return res.render("authors/new", { author, bookTypes, errorMessage });
}

router.use(requireAuth);

// ALL Authors
router.get("/", authorsSearchLimiter, async (req: Request, res: Response) => {
  if (!req.headers.accept?.includes("application/json")) {
    return res.sendFile(path.join(process.cwd(), "client", "dist", "client", "browser", "index.html"));
  }
  let searchOptions: any = {};
  searchOptions.ownerId = (req.session as any).userId;
  if (typeof req.query.name === "string" && req.query.name !== "") {
    const safeName = _.escapeRegExp(req.query.name);
    searchOptions.name = new RegExp(safeName, "i");
  }
  try {
    const authors = await Authors.find(searchOptions);
    const bookTypes = await BookTypes.find().catch(() => []);
    return res.json({
      authors,
      bookTypes: bookTypes.map((bookType) => bookType.name),
    });
  } catch {
    res.status(500).json({ error: "Unable to load authors." });
  }
});

// New Author Route
router.get("/new", authorsSearchLimiter, (req: Request, res: Response) =>
  res.sendFile(path.join(process.cwd(), "client", "dist", "client", "browser", "index.html"))
);

router.post("/", authorsCreateLimiter, async (req: Request, res: Response) => {
  const name = String(req.body.name || "").trim();
  if (!name) {
    const author = new Authors({ name, ownerId: (req.session as any).userId });
    return renderAuthorForm(req, res, author, "Error creating Author");
  }
  const bookNames = Array.isArray(req.body.bookName)
    ? req.body.bookName
    : [req.body.bookName];
  const bookNumbers = Array.isArray(req.body.bookNumber)
    ? req.body.bookNumber
    : [req.body.bookNumber];
  const bookTypes = Array.isArray(req.body.bookType)
    ? req.body.bookType
    : [req.body.bookType];
  const publicationDates = Array.isArray(req.body.publicationDate)
    ? req.body.publicationDate
    : [req.body.publicationDate];
  const coverImageUrls = Array.isArray(req.body.coverImageUrl)
    ? req.body.coverImageUrl
    : [req.body.coverImageUrl];
  const books = bookNames
    .map((bookName, index) => ({
      name: String(bookName || "").trim(),
      number: String(bookNumbers[index] || "").trim(),
      type: String(bookTypes[index] || "").trim(),
      publicationDate: String(publicationDates[index] || "").trim(),
      coverImageUrl: String(coverImageUrls[index] || "").trim(),
    }))
    .filter((book) => book.name || book.number);
  const author = new Authors({
    name,
    ownerId: (req.session as any).userId,
    books,
  });
  const invalidBook = books.find((book) =>
    !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1
  );
  if (invalidBook) {
    return renderAuthorForm(req, res, author, "Every book must have both a name and a number");
  }
  try {
    const escapedName = _.escapeRegExp(name);
    const existing = await Authors.findOne({
      ownerId: (req.session as any).userId,
      name: new RegExp(`^${escapedName}$`, "i"),
    });
    if (existing) {
      return renderAuthorForm(req, res, author, "You already have an author with this name");
    }
    const newAuthor = await author.save();
    void newAuthor;
    res.redirect("/authors");
  } catch {
    return renderAuthorForm(req, res, author, "Error creating Author");
  }
});

export default router;
