import { z } from "zod";
const text = z.string().trim().min(1);
const tags = z
  .array(text)
  .min(1)
  .refine((a) => new Set(a).size === a.length, "標籤不可重複");
const url = z.url({ protocol: /^https$/ });
const ratio = z
  .strictObject({
    scope: z.enum(["program", "department", "external"]),
    population: text,
    source: url,
    values: z
      .array(
        z.strictObject({ label: text, percent: z.number().min(0).max(100) }),
      )
      .min(1),
  })
  .refine(
    (r) => new Set(r.values.map((v) => v.label)).size === r.values.length,
    "出路分類不可重複",
  )
  .refine(
    (r) =>
      Math.abs(r.values.reduce((sum, x) => sum + x.percent, 0) - 100) < 0.0001,
    "出路比例合計須為 100%",
  );
export const insights = z
  .strictObject({
    reviewed_on: z.iso.date(),
    cross_background_friendly: z.enum(["high", "medium", "low"]).nullable(),
    rating_basis: z.enum(["example", "reviewed", "unknown"]),
    review_focus_tags: tags,
    community_rumor_summary: text,
    community_sources: z.array(z.strictObject({ label: text, url })).min(1),
    dcard_search_url: z
      .url({ protocol: /^https$/, hostname: /^(www\.)?dcard\.tw$/ })
      .optional(),
    lab_resource_tags: tags,
    lab_source: url,
    top_job_roles: tags,
    job_source: z.url({
      protocol: /^https$/,
      hostname: /^guide\.104\.com\.tw$/,
    }),
    career_track_ratio: ratio.nullable(),
  })
  .refine(
    (x) =>
      (x.rating_basis === "unknown") === (x.cross_background_friendly === null),
    "未評級時請留空，已評級請選三段燈號",
  );
export function searchUrl(
  r: { short: string; department: string; channel: string; track: string },
  intent?: string,
) {
  const department = r.department
    .replace(/^資訊工程(學)?系$/, "資工")
    .replace(/^資訊科學與工程研究所$/, "資工")
    .replace("研究所", "所");
  const name = r.short.replaceAll("臺", "台") + department;
  const group = ["甲組", "一般組"].includes(r.track) ? "" : " " + r.track;
  return (
    "https://www.dcard.tw/search?" +
    new URLSearchParams({
      query:
        name +
        group +
        " " +
        (intent ?? (r.channel === "甄試入學" ? "推甄" : "找教授")),
    })
  );
}
