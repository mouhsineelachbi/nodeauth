import { Controller, Get, Post, Param, Body, Req, Res, HttpException, HttpStatus } from "@nestjs/common";
import type { Request, Response } from "express";
import Users from "../models/users";
import Authors from "../models/authors";
import BookTypes from "../models/book-types";

function isAdmin(req: Request) {
  const session = req.session as any;
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(
    session?.isAdmin ||
    (adminEmail && String(session?.user?.email || "").trim().toLowerCase() === adminEmail),
  );
}

export function requireAdmin(req: Request) {
  const session = req.session as any;
  if (!session?.userId) throw new HttpException({ error: "Authentication required." }, HttpStatus.UNAUTHORIZED);
  if (session.user?.blocked) throw new HttpException({ error: "Authentication required." }, HttpStatus.UNAUTHORIZED);
  if (!isAdmin(req)) throw new HttpException({ error: "Administrator access required." }, HttpStatus.FORBIDDEN);
}

export function isAdministratorEmail(email: string) {
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(adminEmail && String(email || "").trim().toLowerCase() === adminEmail);
}

@Controller()
export class AdminController {
  @Get(["admin", "api/admin"])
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

  @Post("admin/users/:id/block")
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

  @Post("admin/users/:id/unblock")
  async unblockUser(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const user = await Users.findOne({ id });
    if (user) {
      user.blocked = false;
      await user.save();
    }
    return res.redirect("/admin");
  }

  @Post("admin/authors/:id")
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

  @Post("admin/authors/:id/delete")
  async deleteAuthor(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const found = await Authors.findOne({ id });
    if (found) await found.remove();
    return res.redirect("/admin");
  }

}
