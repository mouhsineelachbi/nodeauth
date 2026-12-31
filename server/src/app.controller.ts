import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Req,
  Res,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { clientDist } from "./paths";
import bcrypt from "bcryptjs";
import Users from "./models/users";
import Authors from "./models/authors";
import BookTypes from "./models/book-types";

const timezones = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Africa/Casablanca", "Asia/Dubai", "Asia/Kolkata",
  "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney",
];

function userId(req: Request) {
  return (req.session as any)?.userId;
}

function isAdminUser(user: { email?: string } | null | undefined) {
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(adminEmail && String(user?.email || "").trim().toLowerCase() === adminEmail);
}

function fail(status: number, error: string): never {
  throw new HttpException({ error }, status);
}

@Controller()
export class AppController {
  @Get()
  root(@Res() res: Response) {
    return res.sendFile(`${clientDist}/index.html`);
  }

  @Get("login")
  loginPage(@Req() req: Request, @Res() res: Response) {
    if ((req.session as any)?.userId) return res.redirect("/authors");
    return res.sendFile(`${clientDist}/index.html`);
  }

  @Get("signup")
  signupPage(@Req() req: Request, @Res() res: Response) {
    if ((req.session as any)?.userId) return res.redirect("/authors");
    return res.sendFile(`${clientDist}/index.html`);
  }

  @Get("profile")
  async profilePage(@Req() req: Request, @Res() res: Response) {
    if (!(req.session as any)?.userId) return res.redirect("/login");
    const user = await Users.findOne({ id: (req.session as any).userId });
    if (!user) return res.redirect("/login");
    return res.sendFile(`${clientDist}/index.html`);
  }

  @Get(["authors", "authors/new"])
  authorsPage(@Req() req: Request, @Res() res: Response) {
    if (!(req.session as any)?.userId) return res.redirect("/login");
    return res.sendFile(`${clientDist}/index.html`);
  }
  @Get("api/session")
  session(@Req() req: Request) {
    const session = req.session as any;
    return {
      authenticated: Boolean(session?.userId),
      user: session?.user || null,
      isAdmin: Boolean(session?.isAdmin),
    };
  }

  @Post("api/login")
  async login(@Req() req: Request, @Body() body: any) {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || password.length < 8) fail(HttpStatus.BAD_REQUEST, "Invalid email or password.");
    try {
      const user = await Users.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        fail(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
      }
      if (user.blocked) fail(HttpStatus.FORBIDDEN, "This account has been blocked.");
      const session = req.session as any;
      session.userId = user.id;
      session.user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
      session.isAdmin = isAdminUser(user);
      await new Promise<void>((resolve, reject) => req.session.save((error) => error ? reject(error) : resolve()));
      return { user: session.user, isAdmin: session.isAdmin };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to sign in right now.");
    }
  }

  @Post("api/signup")
  async signup(@Req() req: Request, @Body() body: any) {
    const name = String(body.name || "").trim();
    const username = String(body.username || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");
    if (!name || !username || !email || password.length < 8 || password !== confirmPassword) {
      fail(HttpStatus.BAD_REQUEST, "Complete all fields and use matching passwords with at least 8 characters.");
    }
    try {
      if (await Users.findOne({ email })) fail(HttpStatus.CONFLICT, "An account already exists with that email.");
      if (await Users.findOne({ username })) fail(HttpStatus.CONFLICT, "That username is already in use.");
      const user = await Users.create({
        name,
        username,
        email,
        passwordHash: await bcrypt.hash(password, 12),
      });
      const session = req.session as any;
      session.userId = user.id;
      session.user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: false };
      session.isAdmin = isAdminUser(user);
      await new Promise<void>((resolve, reject) => req.session.save((error) => error ? reject(error) : resolve()));
      throw new HttpException({ user: session.user, isAdmin: session.isAdmin }, HttpStatus.CREATED);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to create your account right now.");
    }
  }

  @Post(["api/logout", "logout"])
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await new Promise<void>((resolve) => req.session.destroy(() => resolve()));
    return req.url === "/logout" ? res.redirect("/login") : { authenticated: false };
  }

  @Delete("api/account")
  async deleteAccount(@Req() req: Request) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    try {
      const user = await Users.findOne({ id: userId(req) });
      if (!user) {
        await new Promise<void>((resolve) => req.session.destroy(() => resolve()));
        fail(HttpStatus.NOT_FOUND, "Account not found.");
      }
      await user.remove();
      await new Promise<void>((resolve) => req.session.destroy(() => resolve()));
      return { deleted: true };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to delete account.");
    }
  }

  @Get("api/authors")
  async getAuthors(@Req() req: Request, @Query("name") name?: string) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    try {
      const search: any = { ownerId: userId(req) };
      if (name) search.name = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const authors = await Authors.find(search);
      const configuredTypes = await BookTypes.find().catch(() => []);
      return { authors, bookTypes: configuredTypes.map((bookType) => bookType.name) };
    } catch {
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load authors.");
    }
  }

  @Post("api/authors")
  async createAuthor(@Req() req: Request, @Body() body: any) {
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
    if (books.some((book) => !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1)) {
      fail(HttpStatus.BAD_REQUEST, "Every book must have a name and number.");
    }
    try {
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const existing = await Authors.findOne({ ownerId: userId(req), name: new RegExp(`^${escapedName}$`, "i") });
      if (existing) fail(HttpStatus.CONFLICT, "You already have an author with that name.");
      await new Authors({ name, ownerId: userId(req), books }).save();
      throw new HttpException({ success: true }, HttpStatus.CREATED);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to create author.");
    }
  }

  @Get("api/profile")
  async getProfile(@Req() req: Request) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    try {
      const user = await Users.findOne({ id: userId(req) });
      if (!user) fail(HttpStatus.NOT_FOUND, "Profile not found.");
      return { profile: user, timezones };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load profile.");
    }
  }

  @Post("api/profile")
  async updateProfile(@Req() req: Request, @Body() body: any) {
    if (!userId(req)) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    const username = String(body.username || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const avatarUrl = String(body.avatarUrl || "").trim();
    const timezone = String(body.timezone || "UTC").trim();
    if (!username || !email) fail(HttpStatus.BAD_REQUEST, "Username and email are required.");
    try {
      const user = await Users.findOne({ id: userId(req) });
      if (!user) fail(HttpStatus.NOT_FOUND, "Profile not found.");
      const usernameOwner = await Users.findOne({ username });
      if (usernameOwner && String(usernameOwner.id) !== String(user.id)) fail(HttpStatus.CONFLICT, "That username is already in use.");
      const emailOwner = await Users.findOne({ email });
      if (emailOwner && String(emailOwner.id) !== String(user.id)) fail(HttpStatus.CONFLICT, "That email is already in use.");
      user.username = username;
      user.email = email;
      user.avatarUrl = avatarUrl;
      user.timezone = timezone;
      await user.save();
      (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
      return { profile: user };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to update profile.");
    }
  }

  @Get("api/admin")
  async getAdmin(@Req() req: Request) {
    const session = req.session as any;
    if (!session?.userId) fail(HttpStatus.UNAUTHORIZED, "Authentication required.");
    const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const isAdmin = Boolean(session.isAdmin || (adminEmail && String(session.user?.email || "").trim().toLowerCase() === adminEmail));
    if (!isAdmin) fail(HttpStatus.FORBIDDEN, "Administrator access required.");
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
    } catch {
      fail(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load administration data.");
    }
  }
}
