import { Body, Controller, Param, Post, Req, Res, HttpException } from "@nestjs/common";
import type { Request, Response } from "express";
import Authors from "../models/authors";
import { requireAdmin } from "./admin.controller";

@Controller("admin/authors")
export class BookController {
  @Post(":authorId/books/:bookIndex")
  async update(
    @Req() req: Request,
    @Res() res: Response,
    @Param("authorId") authorId: string,
    @Param("bookIndex") bookIndex: string,
    @Body() body: any,
  ) {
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

  @Post(":authorId/books/:bookIndex/delete")
  async remove(
    @Req() req: Request,
    @Res() res: Response,
    @Param("authorId") authorId: string,
    @Param("bookIndex") bookIndex: string,
  ) {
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
