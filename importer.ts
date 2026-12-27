import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { parse } from "node-html-parser";
import { z } from "zod";
import { dataset, key, catalog, activeDomain } from "./model";
z.config(z.locales.zhTW());
const [, , mode, file, out] = process.argv;
const read = (path: string) =>
  readFileSync(path, "utf8").replace(/^\uFEFF/, "");
async function extract() {
  if (!out || !out.endsWith(".json")) throw Error("請指定新的草稿 JSON 路徑");
  const { subjects, tags } = catalog[process.argv[5] ?? activeDomain];
  const pages: string[] = [];
  if (/\.pdf$/i.test(file)) {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await getDocument({
      data: new Uint8Array(readFileSync(file)),
      isEvalSupported: false,
    }).promise;
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      pages.push(
        content.items
          .map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : ""))
          .join(""),
      );
    }
    await doc.destroy();
  } else if (/\.html?$/i.test(file)) {
    const root = parse(read(file));
    root.querySelectorAll("script,style,noscript").forEach((n) => n.remove());
    pages.push(root.structuredText);
  } else if (/\.txt$/i.test(file)) pages.push(read(file));
  else throw Error("請提供 PDF、HTML 或純文字檔");
  if (!pages.some((p) => p.trim()))
    throw Error("無法抽出文字，請先進行文字辨識");
  const hints = pages.map((text, i) => {
    const clean = text.normalize("NFKC").replace(/\s/g, "");
    const dates = [
      ...clean.matchAll(/(?<!\d)(\d{3,4})[年./-](\d{1,2})[月./-](\d{1,2})日?/g),
    ].map(
      ([, y, m, d]) =>
        String(+y < 1000 ? +y + 1911 : +y) +
        "-" +
        m.padStart(2, "0") +
        "-" +
        d.padStart(2, "0"),
    );
    return {
      page: i + 1,
      dates: [...new Set(dates)],
      subject_tags: subjects.filter((s) =>
        s.split(/與|\//).some((v) => clean.includes(v)),
      ),
      tags: tags.filter((s) => s.split("/").some((v) => clean.includes(v))),
      text,
    };
  });
  writeFileSync(out, JSON.stringify(hints, null, 2), { flag: "wx" });
  console.log("已產生逐頁線索，請核對後另存招生資料。");
}
function update() {
  const load = (p: string) => dataset.parse(JSON.parse(read(p)));
  const old = load("data/programs.json");
  if (mode === "check" && !file) {
    console.log("已驗證", old.length, "筆");
    return;
  }
  if (!file || !["check", "import"].includes(mode))
    throw Error("請指定已核對的 JSON 檔");
  const next = new Map(old.map((r) => [r.id, r]));
  for (const r of load(file)) {
    const prior = next.get(r.id);
    if (prior && (key(prior) !== key(r) || (!prior.demo && r.demo)))
      throw Error("識別碼已用於其他組合，或試圖以範例覆蓋正式資料");
    if (!r.insights && prior?.insights) {
      r.insights = { ...prior.insights };
      if (!r.demo && r.insights.rating_basis === "example") {
        r.insights.rating_basis = "unknown";
        r.insights.cross_background_friendly = null;
      }
    }
    next.set(r.id, r);
  }
  const checked = dataset.parse([...next.values()]);
  if (mode === "import") {
    const tmp = "data/programs." + process.pid + ".tmp";
    writeFileSync(tmp, JSON.stringify(checked, null, 2) + "\n", { flag: "wx" });
    renameSync(tmp, "data/programs.json");
  }
  console.log(
    mode === "import" ? "已匯入，合計" : "預覽通過，合計",
    checked.length,
    "筆",
  );
}
try {
  if (mode === "extract") await extract();
  else update();
} catch (e) {
  console.error(
    e instanceof z.ZodError
      ? e.issues.map((i) => i.path.join(".") + " " + i.message).join("\n")
      : e instanceof SyntaxError
        ? "JSON 格式錯誤"
        : e instanceof Error && /^[\u4e00-\u9fff]/.test(e.message)
          ? e.message
          : "處理失敗，請檢查來源格式、路徑、權限及草稿是否已存在",
  );
  process.exitCode = 1;
}
