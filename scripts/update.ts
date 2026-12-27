import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { z } from "zod";
import { statuses } from "../status";
import { download, refresh, type Adapter } from "./engine";
import { nycu } from "./adapters/nycu";
import { nsysu } from "./adapters/nsysu";
z.config(z.locales.zhTW());
const file = "data/admissions-status.json";
const old = statuses.parse(JSON.parse(readFileSync(file, "utf8")));
if (process.argv.includes("--schema"))
  writeFileSync(
    "docs/admissions-status.schema.json",
    JSON.stringify(z.toJSONSchema(statuses), null, 2) + "\n",
  );
else if (process.argv.includes("--check"))
  console.log("公告狀態驗證通過", old.length, "個來源");
else {
  const now = new Date();
  const month = Number(
    new Intl.DateTimeFormat("en", {
      month: "numeric",
      timeZone: "Asia/Taipei",
    }).format(now),
  );
  const year =
    Number(
      new Intl.DateTimeFormat("en", {
        year: "numeric",
        timeZone: "Asia/Taipei",
      }).format(now),
    ) - 1911;
  const cycle = month >= 10 ? year + 1 : year;
  const sources: Adapter[] = [
    nsysu(cycle, "甄試入學"),
    nycu(cycle, "甄試入學"),
  ];
  if (month >= 3 && month <= 9)
    sources.push(nsysu(cycle, "考試入學"), nycu(cycle, "考試入學"));
  const next = await refresh(old, sources, download, now.toISOString());
  const tmp = file + "." + process.pid + ".tmp";
  writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { flag: "wx" });
  renameSync(tmp, file);
  console.log("已驗證公告來源", next.length, "筆");
}
