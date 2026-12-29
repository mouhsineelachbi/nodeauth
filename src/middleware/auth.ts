import { NextFunction, Request, Response } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !(req.session as any).userId) {
    return res.redirect("/login");
  }

  next();
}

module.exports = { requireAuth };
