import path from "node:path";

export const clientDist = process.cwd().endsWith("/server")
  ? path.resolve(process.cwd(), "../client/dist/client/browser")
  : path.resolve(process.cwd(), "client/dist/client/browser");
