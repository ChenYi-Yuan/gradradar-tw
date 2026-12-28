import process from "node:process";
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const project =
  process.env.GITHUB_ACTIONS === "true" &&
  repo &&
  repo.toLowerCase() !== owner.toLowerCase() + ".github.io";
const path = process.env.BASE_PATH?.trim() || (project ? "/" + repo : "/");
if (
  !/^\/(?:[\w.-]+\/)*[\w.-]*$/.test(path) ||
  path.split("/").some((p) => p === ".." || p === ".")
)
  throw Error("BASE_PATH 必須是站內絕對路徑");
export const base = path.endsWith("/") ? path : path + "/";
