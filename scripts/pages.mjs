import process from "node:process";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
const base = "/gradradar-tw/";
execFileSync(process.execPath, [process.env.npm_execpath, "run", "build"], {
  stdio: "inherit",
  env: { ...process.env, BASE_PATH: base.slice(0, -1) },
});
const read = (p) => readFileSync("dist/" + p, "utf8");
const html = read("index.html");
const scripts = readdirSync("dist/assets")
  .filter((f) => f.endsWith(".js"))
  .map((f) => read("assets/" + f))
  .join("\n");
for (const file of ["programs", "admissions-status"]) {
  const path = base + "data/" + file + ".json";
  if (!scripts.includes(path)) throw Error("未找到子路徑 " + path);
  JSON.parse(read(path.slice(base.length)));
}
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!match[1].startsWith(base)) throw Error("資源不在子路徑內 " + match[1]);
  read(match[1].slice(base.length));
}
process.stdout.write("靜態資源與兩份資料的子路徑驗證通過\n");
