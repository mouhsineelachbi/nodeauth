import { NextFunction, Request, Response } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !(req.session as any).userId) {
    return res.redirect("/login");
  }

  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !(req.session as any).userId) {
    return res.redirect("/login");
  }
  if (!(req.session as any).isAdmin) {
    return res.redirect("/authors");
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
