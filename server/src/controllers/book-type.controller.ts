import { Body, Controller, Param, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import BookTypes from "../models/book-types";
import { requireAdmin } from "./admin.controller";

@Controller("admin/book-types")
export class BookTypeController {
  @Post()
  async create(@Req() req: Request, @Res() res: Response, @Body() body: any) {
    requireAdmin(req);
    const name = String(body.name || "").trim();
    if (name) {
      try {
        if (!await BookTypes.findOne({ name })) {
          await new BookTypes({ name }).save();
        }
      } catch {}
    }
    return res.redirect("/admin");
  }

  @Post(":id")
  async update(
    @Req() req: Request,
    @Res() res: Response,
    @Param("id") id: string,
    @Body() body: any,
  ) {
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

  @Post(":id/delete")
  async remove(@Req() req: Request, @Res() res: Response, @Param("id") id: string) {
    requireAdmin(req);
    const bookType = await BookTypes.findOne({ id });
    if (bookType) await bookType.remove();
    return res.redirect("/admin");
  }
}
