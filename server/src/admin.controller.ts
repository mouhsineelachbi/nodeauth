import { Controller, Get, Post, Param, Body, Req, Res, HttpException, HttpStatus } from "@nestjs/common";
import type { Request, Response } from "express";
import Users from "./models/users";
import Authors from "./models/authors";
import BookTypes from "./models/book-types";

function isAdmin(req: Request) {
  const session = req.session as any;
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(
    session?.isAdmin ||
    (adminEmail && String(session?.user?.email || "").trim().toLowerCase() === adminEmail),
  );
}

function requireAdmin(req: Request) {
  const session = req.session as any;
  if (!session?.userId) throw new HttpException({ error: "Authentication required." }, HttpStatus.UNAUTHORIZED);
  if (session.user?.blocked) throw new HttpException({ error: "Authentication required." }, HttpStatus.UNAUTHORIZED);
  if (!isAdmin(req)) throw new HttpException({ error: "Administrator access required." }, HttpStatus.FORBIDDEN);
}

export function isAdministratorEmail(email: string) {
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(adminEmail && String(email || "").trim().toLowerCase() === adminEmail);
}

@Controller("admin")
export class AdminController {
  @Get("")
  async index(@Req() req: Request) {
    requireAdmin(req);
    try {
      const [users, authors, bookTypes] = await Promise.all([Users.find(), Authors.find(), BookTypes.find()]);
      const books = authors.flatMap((author) =>
        (author.books || []).map((book, bookIndex) => ({
          ...book,
          authorName: author.name,
          authorId: String(author.id),
          bookIndex,
        })),
      );
      return { users, authors, books, bookTypes };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ error: "Unable to load administration data." }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post("book-types")
  async createBookType(@Req() req: Request, @Res() res: Response, @Body() body: any) {
    requireAdmin(req);
    const name = String(body.name || "").trim();
    if (name) {
      try {
        if (!await BookTypes.findOne({ name })) await new BookTypes({ name }).save();
      } catch {}
    }
    return res.redirect("/admin");
  }

  @Post("users/:id/block")
  async blockUser(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const user = await Users.findOne({ id });
    if (user) {
      if (isAdministratorEmail(user.email)) {
        throw new HttpException({ error: "Administrator accounts cannot be blocked." }, HttpStatus.FORBIDDEN);
      }
      user.blocked = true;
      await user.save();
    }
    return res.redirect("/admin");
  }

  @Post("users/:id/unblock")
  async unblockUser(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const user = await Users.findOne({ id });
    if (user) {
      user.blocked = false;
      await user.save();
    }
    return res.redirect("/admin");
  }

  @Post("book-types/:id")
  async updateBookType(@Req() req: Request, @Res() res: Response, @Param("id") id: string, @Body() body: any) {
    requireAdmin(req);
    const name = String(body.name || "").trim();
    if (name) {
      const bookType = await BookTypes.findOne({ id });
      if (bookType) {
        bookType.name = name;
        await bookType.save();
      }
    }
    return res.redirect("/admin");
  }

  @Post("book-types/:id/delete")
  async deleteBookType(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const bookType = await BookTypes.findOne({ id });
    if (bookType) await bookType.remove();
    return res.redirect("/admin");
  }

  @Post("authors/:id")
  async updateAuthor(@Req() req: Request, @Res() res: Response, @Param("id") id: string, @Body() body: any) {
    requireAdmin(req);
    const name = String(body.name || "").trim();
    if (name) {
      const found = await Authors.findOne({ id });
      if (found) {
        found.name = name;
        await found.save();
      }
    }
    return res.redirect("/admin");
  }

  @Post("authors/:id/delete")
  async deleteAuthor(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const found = await Authors.findOne({ id });
    if (found) await found.remove();
    return res.redirect("/admin");
  }

  @Post("authors/:authorId/books/:bookIndex")
  async updateBook(@Req() req: Request, @Res() res: Response, @Param("authorId") authorId: string, @Param("bookIndex") bookIndex: string, @Body() body: any) {
    requireAdmin(req);
    const found = await Authors.findOne({ id: authorId });
    if (!found) return res.redirect("/admin");
    const index = Number(bookIndex);
    if (!Number.isInteger(index) || !found.books[index]) return res.redirect("/admin");
    found.books[index] = {
      name: String(body.name || "").trim(),
      number: String(body.number || "").trim(),
      type: String(body.type || "").trim(),
      publicationDate: String(body.publicationDate || "").trim(),
      coverImageUrl: String(body.coverImageUrl || "").trim(),
    };
    if (found.books[index].name) await found.save();
    return res.redirect("/admin");
  }

  @Post("authors/:authorId/books/:bookIndex/delete")
  async deleteBook(@Req() req: Request, @Res() res: Response, @Param("authorId") authorId: string, @Param("bookIndex") bookIndex: string) {
    requireAdmin(req);
    const found = await Authors.findOne({ id: authorId });
    if (!found) return res.redirect("/admin");
    const index = Number(bookIndex);
    if (Number.isInteger(index) && found.books[index]) {
      found.books.splice(index, 1);
      await found.save();
    }
    return res.redirect("/admin");
  }
}
