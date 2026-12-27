import process from "node:process";
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const base =
  process.env.GITHUB_ACTIONS === "true" &&
  repo &&
  repo.toLowerCase() !== owner.toLowerCase() + ".github.io"
    ? "/" + repo + "/"
    : "/";
function asset(url) {
  if (!url.startsWith(base + "assets/")) throw Error("靜態資源路徑不符 " + url);
  return read(url.slice(base.length));
}
const data = read("data/programs.json");
if (data !== readFileSync("data/programs.json", "utf8"))
  throw Error("招生資料輸出不一致");
const status = read("data/admissions-status.json");
if (status !== readFileSync("data/admissions-status.json", "utf8"))
  throw Error("榜單輸出不一致");
const html = read("index.html")
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="application/json" id="offline-status">' +
      status.replaceAll("<", "\\u003c") +
      '</script><script type="application/json" id="offline-data">' +
      data.replaceAll("<", "\\u003c") +
      '</script><script type="module">' +
      asset(path).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link [^>]*href="([^"]+\.css)"[^>]*>/,
    (_, path) => "<style>" + asset(path) + "</style>",
  );
if (
  !html.includes('id="offline-data"') ||
  !html.includes("<style>") ||
  /<(script|link) [^>]*(src|href)=/.test(html)
)
  throw Error("仍有未內嵌的資源");
writeFileSync("dist/研途雷達.html", html);
