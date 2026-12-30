import { NextFunction, Request, Response } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !(req.session as any).userId) {
    return res.redirect("/login");
  }
  if ((req.session as any).user?.blocked) {
    return req.session.destroy(() => res.redirect("/login"));
  }

  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !(req.session as any).userId) {
    return res.redirect("/login");
  }
  if ((req.session as any).user?.blocked) {
    return req.session.destroy(() => res.redirect("/login"));
  }
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const sessionUser = (req.session as any).user;
  const isAdmin =
    Boolean((req.session as any).isAdmin) ||
    Boolean(
      adminEmail &&
      String(sessionUser?.email || "").trim().toLowerCase() === adminEmail
    );
  if (!isAdmin) {
    return res.redirect("/authors");
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
