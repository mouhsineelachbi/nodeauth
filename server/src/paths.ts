import path from "node:path";

const processDirectory = process.cwd();

export const projectRoot = path.basename(processDirectory) === "server"
  ? path.dirname(processDirectory)
  : processDirectory;

export const serverRoot = path.join(projectRoot, "server");
export const clientDist = path.join(
  projectRoot,
  "client",
  "dist",
  "client",
  "browser"
);
