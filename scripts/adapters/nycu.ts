import { parse } from "node-html-parser";
import type { Adapter } from "../engine";
const index = "https://www.cs.nycu.edu.tw/announcements";
export function nycu(year: number, channel: string): Adapter {
  return {
    id: "nycu-" + year + "-" + (channel === "甄試入學" ? "review" : "exam"),
    domain: "eecs",
    school: "國立陽明交通大學資工系",
    year,
    channel,
    index,
    async collect(read) {
      const entries = parse(await read(index)).querySelectorAll("a[href]");
      const prefix =
        year + "學年度陽明交通大學碩士班" + channel + "資訊工程學系各所組";
      const matches = entries.flatMap((a) => {
        const title = a.text.normalize("NFKC").replace(/\s/g, "");
        const match =
          title.startsWith(prefix) &&
          title.slice(prefix.length).match(/^第(\d+)階段備取生名單/);
        const url = new URL(a.getAttribute("href")!, index);
        if (
          !match ||
          url.origin !== new URL(index).origin ||
          !/^\/announcements\/detail\/\d+$/.test(url.pathname)
        )
          return [];
        return [
          {
            group: "各所組",
            kind: "stage" as const,
            value: Number(match[1]),
            source: url.href,
          },
        ];
      });
      return matches.sort((a, b) => b.value - a.value).slice(0, 1);
    },
  };
}
