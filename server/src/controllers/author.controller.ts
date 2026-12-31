import { Body, Controller, Get, Post, Req, Query, HttpException, HttpStatus } from "@nestjs/common";
import type { Request } from "express";
import Authors from "../models/authors";
import BookTypes from "../models/book-types";

function userId(req: Request) {
  return (req.session as any)?.userId;
}

function fail(status: number, error: string): never {
  throw new HttpException({ error }, status);
}

@Controller("api/authors")
export class AuthorController {
  @Get()
  async findAll(@Req() req: Request, @Query("name") name?: string) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    try {
      const search: any = { ownerId: userId(req) };
      if (name) {
        search.name = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      }
      const authors = await Authors.find(search);
      const configuredTypes = await BookTypes.find().catch(() => []);
      return { authors, bookTypes: configuredTypes.map((bookType) => bookType.name) };
    } catch {
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load authors.");
    }
  }

  @Post()
  async create(@Req() req: Request, @Body() body: any) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    const name = String(body.name || "").trim();
    if (!name) fail(HttpStatus.BAD_REQUEST, "Author name is required.");

    const rawBooks = Array.isArray(body.books) ? body.books : [];
    const books = rawBooks.map((book: any) => ({
      name: String(book.name || "").trim(),
      number: String(book.number || "").trim(),
      type: String(book.type || "").trim(),
      publicationDate: String(book.publicationDate || "").trim(),
      coverImageUrl: String(book.coverImageUrl || "").trim(),
    })).filter((book) => book.name || book.number);

    if (books.some((book) =>
      !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1
    )) {
      fail(HttpStatus.BAD_REQUEST, "Every book must have a name and number.");
    }

    try {
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const existing = await Authors.findOne({
        ownerId: userId(req),
        name: new RegExp(`^${escapedName}$`, "i"),
      });
      if (existing) fail(HttpStatus.CONFLICT, "You already have an author with that name.");
      await new Authors({ name, ownerId: userId(req), books }).save();
      throw new HttpException({ success: true }, HttpStatus.CREATED);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to create author.");
    }
  }
}
