import { parse } from "node-html-parser";
import type { Adapter } from "../engine";
import type { Progress } from "../../status";
const index = "https://cse.nsysu.edu.tw/p/403-1205-2646-1.php?Lang=zh-tw";
export function ranks(html: string, source: string, heading: string) {
  const text = parse(html).structuredText.normalize("NFKC").replace(/\s/g, "");
  if (!text.includes(heading)) throw Error("公告年度或管道不符");
  const found: Progress[] = [];
  for (const m of text.matchAll(
    /(資工碩[甲乙丙丁]組|資安碩)備取生第(\d+)(?:[~～至–-]第?(\d+))?名/g,
  )) {
    const value = Number(m[3] ?? m[2]);
    if (Number(m[2]) < 1 || value < Number(m[2])) throw Error("名次錯誤");
    found.push({ group: m[1], value, kind: "rank", source });
  }
  if (!found.length) throw Error("無法辨識遞補名次");
  return found;
}
export function nsysu(year: number, channel: string): Adapter {
  const heading = year + "學年度碩士班" + channel + "備取生遞補作業";
  return {
    id: "nsysu-" + year + "-" + (channel === "甄試入學" ? "review" : "exam"),
    domain: "eecs",
    school: "國立中山大學資工系",
    year,
    channel,
    index,
    async collect(read) {
      const links = parse(await read(index))
        .querySelectorAll("a[href]")
        .filter((a) => a.text.replace(/\s/g, "").startsWith(heading))
        .map((a) => new URL(a.getAttribute("href")!, index));
      const latest = new Map<string, Progress>();
      for (const url of [...new Set(links.map((u) => u.href))].slice(0, 4)) {
        if (new URL(url).origin !== new URL(index).origin)
          throw Error("公告來源不符");
        for (const item of ranks(await read(url), url, heading))
          if (!latest.has(item.group)) latest.set(item.group, item);
        if (latest.size >= 3) break;
      }
      return [...latest.values()];
    },
  };
}
