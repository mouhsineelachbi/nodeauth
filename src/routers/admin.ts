import express, { Request, Response } from "express";
import Authors from "../models/authors";
import BookTypes from "../models/bookTypes";
import Users from "../models/users";
import { requireAdmin } from "../middleware/auth";

const router = express.Router();

router.use(requireAdmin);

router.get("/", async (req: Request, res: Response) => {
  try {
    const [users, authors, bookTypes] = await Promise.all([
      Users.find(),
      Authors.find(),
      BookTypes.find(),
    ]);
    const books = authors.flatMap((author) =>
      (author.books || []).map((book) => ({
        ...book,
        authorName: author.name,
      }))
    );
    res.render("admin/index", { users, books, bookTypes });
  } catch {
    res.render("admin/index", {
      users: [],
      books: [],
      bookTypes: [],
      errorMessage: "Unable to load administration data.",
    });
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

export default router;
