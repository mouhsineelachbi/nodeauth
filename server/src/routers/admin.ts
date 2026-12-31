import express, { Request, Response } from "express";
import path from "node:path";
import { rateLimit } from "express-rate-limit";
import Authors from "../models/authors";
import BookTypes from "../models/bookTypes";
import Users from "../models/users";
import { requireAdmin } from "../middleware/auth";
import { clientDist } from "../paths";

const router = express.Router();

const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(requireAdmin);
router.use(adminRateLimiter);

export function isAdministratorEmail(email: string) {
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(adminEmail && String(email || "").trim().toLowerCase() === adminEmail);
}

router.get("/", async (req: Request, res: Response) => {
  if (!req.headers.accept?.includes("application/json")) {
    return res.sendFile(path.join(clientDist, "index.html"));
  }
  try {
    const [users, authors, bookTypes] = await Promise.all([
      Users.find(),
      Authors.find(),
      BookTypes.find(),
    ]);
    const books = authors.flatMap((author) =>
      (author.books || []).map((book, bookIndex) => ({
        ...book,
        authorName: author.name,
        authorId: String(author.id),
        bookIndex,
      }))
    );
    res.json({ users, authors, books, bookTypes });
  } catch {
    res.status(500).json({ error: "Unable to load administration data." });
  }
});

router.post("/book-types", async (req: Request, res: Response) => {
  const name = String(req.body.name || "").trim();
  if (!name) {
    return res.redirect("/admin");
  }

  try {
    const existing = await BookTypes.findOne({ name });
    if (!existing) {
      await new BookTypes({ name }).save();
    }
  } catch {
    return res.redirect("/admin");
  }
  res.redirect("/admin");
});

router.post("/users/:id/block", async (req: Request, res: Response) => {
  const user = await Users.findOne({ id: req.params.id });
  if (user) {
    if (isAdministratorEmail(user.email)) {
      return res.status(403).json({ error: "Administrator accounts cannot be blocked." });
    }
    user.blocked = true;
    await user.save();
  }
  res.redirect("/admin");
});

router.post("/users/:id/unblock", async (req: Request, res: Response) => {
  const user = await Users.findOne({ id: req.params.id });
  if (user) {
    user.blocked = false;
    await user.save();
  }
  res.redirect("/admin");
});

router.post("/book-types/:id", async (req: Request, res: Response) => {
  const name = String(req.body.name || "").trim();
  if (!name) return res.redirect("/admin");
  const bookType = await BookTypes.findOne({ id: req.params.id });
  if (bookType) {
    bookType.name = name;
    await bookType.save();
  }
  res.redirect("/admin");
});

router.post("/book-types/:id/delete", async (req: Request, res: Response) => {
  const bookType = await BookTypes.findOne({ id: req.params.id });
  if (bookType) await bookType.remove();
  res.redirect("/admin");
});

router.post("/authors/:id", async (req: Request, res: Response) => {
  const name = String(req.body.name || "").trim();
  const found = await Authors.findOne({ id: req.params.id });
  if (name && found) {
    const author = new Authors(found);
    author.name = name;
    await author.save();
  }
  res.redirect("/admin");
});

router.post("/authors/:id/delete", async (req: Request, res: Response) => {
  const found = await Authors.findOne({ id: req.params.id });
  if (found) {
    await new Authors(found).remove();
  }
  res.redirect("/admin");
});

router.post("/authors/:authorId/books/:bookIndex", async (req: Request, res: Response) => {
  const found = await Authors.findOne({ id: req.params.authorId });
  if (!found) return res.redirect("/admin");
  const author = new Authors(found);
  const index = Number(req.params.bookIndex);
  if (!Number.isInteger(index) || !author.books[index]) return res.redirect("/admin");
  author.books[index] = {
    name: String(req.body.name || "").trim(),
    number: String(req.body.number || "").trim(),
    type: String(req.body.type || "").trim(),
    publicationDate: String(req.body.publicationDate || "").trim(),
    coverImageUrl: String(req.body.coverImageUrl || "").trim(),
  };
  if (author.books[index].name) await author.save();
  res.redirect("/admin");
});

router.post("/authors/:authorId/books/:bookIndex/delete", async (req: Request, res: Response) => {
  const found = await Authors.findOne({ id: req.params.authorId });
  if (!found) return res.redirect("/admin");
  const author = new Authors(found);
  const index = Number(req.params.bookIndex);
  if (Number.isInteger(index) && author.books[index]) {
    author.books.splice(index, 1);
    await author.save();
  }
  res.redirect("/admin");
});

export default router;
