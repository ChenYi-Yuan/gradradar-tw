import { z } from "zod";
import { insights, searchUrl } from "./insights";
import domains from "./data/domains.json";
export const catalog: Record<
  string,
  {
    name: string;
    enabled: boolean;
    quick?: {
      label: string;
      reviewOnly?: boolean;
      categories?: string[];
      tags?: string[];
      tracks?: string[];
      deny?: string[];
    }[];
    subjects: string[];
    tags: string[];
    categories: string[];
    presets: { label: string; allow: string[]; deny: string[] }[];
  }
> = domains;
export const activeDomain = Object.keys(catalog).find(
  (d) => catalog[d].enabled,
)!;
export const tiers = ["四大", "四中", "四科", "四師", "四普"] as const;
export const channels = ["一般考試入學", "甄試入學"] as const;
const str = z.string().trim().min(1);
const nat = z.int().nonnegative();
const year = z.int().min(1).max(999);
const date = z.iso.date();
const unique = (a: unknown[]) => new Set(a).size === a.length;
export const row = z
  .strictObject({
    domain: str,
    secondary_domains: z.array(str).optional(),
    insights: insights.optional(),
    tier: z.enum(tiers).optional(),
    seed: z.boolean().optional(),
    route: str.optional(),
    session: str.optional(),
    stats: z
      .array(
        z
          .strictObject({ year, applied: z.int().positive(), admitted: nat })
          .refine((x) => x.admitted <= x.applied),
      )
      .optional(),
    labs: z
      .array(z.strictObject({ tag: str, count: z.int().positive() }))
      .optional(),
    id: z.string().regex(/^[a-z0-9-]+$/),
    year,
    school: str,
    short: str,
    system: z.enum(["一般國立", "國立科大", "私立"]),
    city: str,
    campus: str,
    department: str,
    category: str,
    track: str,
    channel: z.enum(channels),
    seats: nat,
    working: nat,
    combined_quota: z.boolean().optional(),
    review: nat,
    oral: nat,
    written: nat,
    subject_tags: z.array(str).refine(unique),
    tags: z.array(str).min(1).refine(unique),
    start: date,
    end: date,
    exam: date.nullable(),
    interview: date.nullable(),
    result: date,
    history: z.array(z.strictObject({ year, rank: nat })),
    demo: z.boolean(),
    is_verified: z.boolean(),
    admission_note: str.optional(),
    source: z.url({ protocol: /^https$/ }),
  })
  .superRefine((r, c) => {
    const fail = (message: string) => c.addIssue({ code: "custom", message });
    if (r.demo === r.is_verified) fail("已核對簡章與範例展示必須擇一");
    const config = catalog[r.domain];
    const secondary = r.secondary_domains ?? [];
    if (
      !unique(secondary) ||
      secondary.some((d) => d === r.domain || !Object.hasOwn(catalog, d))
    )
      fail("次學門須使用已定義的代碼，且不可重複或與主學門相同");
    if (r.insights) {
      if (!r.demo && r.insights.rating_basis === "example")
        fail("正式資料不可套用示範評級");
      r.insights.dcard_search_url = searchUrl(r);
    }
    if (
      !Object.hasOwn(catalog, r.domain) ||
      !config.categories.includes(r.category) ||
      r.tags.some((t) => !config.tags.includes(t)) ||
      r.subject_tags.some((t) => !config.subjects.includes(t))
    )
      fail("請核對學群與所屬分類、考科及領域標籤");
    if (
      r.stats?.some((x) => x.year >= r.year) ||
      !unique((r.stats ?? []).map((x) => x.year)) ||
      r.labs?.some((l) => !r.tags.includes(l.tag))
    )
      fail("請核對歷年統計與實驗室標籤");
    if (r.combined_quota && r.working) fail("合併名額不可另列在職生名額");
    if (!r.seats && !r.working) fail("至少要有一個名額");
    if (r.review + r.oral + r.written !== 100) fail("各項配分合計須為 100");
    if (!!r.exam !== !!r.written || !!r.interview !== !!r.oral)
      fail("考試日期與配分不符");
    if (
      r.start > r.end ||
      r.end > r.result ||
      [r.exam, r.interview].some((d) => d && (d < r.end || d > r.result))
    )
      fail("請確認報名、考試與放榜順序");
    if (
      r.subject_tags.includes("純書審免筆試") !== (r.review === 100) ||
      r.subject_tags.some((s) => s !== "純書審免筆試") !== !!r.written
    )
      fail("考科與評分不符");
    if (
      !unique(r.history.map((h) => h.year)) ||
      r.history.some((h) => h.year >= r.year)
    )
      fail("遞補學年度須早於招生年度且不可重複");
  });
export type Track = z.infer<typeof row>;
export const key = (r: Track) =>
  JSON.stringify([
    r.domain,
    r.year,
    r.school,
    r.department,
    r.track,
    r.channel,
  ]);
export const dataset = z
  .array(row)
  .min(1)
  .refine(
    (a) => unique(a.map((r) => r.id)) && unique(a.map(key)),
    "識別碼或招生組合重複",
  );
export function domainView(all: Track[], domain: string) {
  const rows = all.filter(
    (r) => r.domain === domain || r.secondary_domains?.includes(domain),
  );
  const config = catalog[domain];
  const shared = rows.filter((r) => r.domain !== domain);
  const merge = (base: string[], extra: string[]) => [
    ...new Set([...base, ...extra]),
  ];
  return {
    rows,
    subjects: merge(
      config.subjects,
      shared.flatMap((r) => r.subject_tags),
    ),
    tags: merge(
      config.tags,
      shared.flatMap((r) => r.tags),
    ),
    categories: merge(
      config.categories,
      shared.map((r) => r.category),
    ),
    presets: config.presets,
  };
}
export function matches(
  r: Track,
  fields: string[],
  allowed: string[],
  excluded: string[],
  presets: string[],
  domain = r.domain,
) {
  return (
    (!fields.length || r.tags.some((t) => fields.includes(t))) &&
    !r.subject_tags.some((s) => excluded.includes(s)) &&
    (!allowed.length ||
      (!!r.subject_tags.length &&
        r.subject_tags.every((s) => allowed.includes(s)))) &&
    catalog[domain].presets
      .filter((p) => presets.includes(p.label))
      .every(
        (p) =>
          !r.subject_tags.some((s) => p.deny.includes(s)) &&
          (!p.allow.length ||
            (!!r.subject_tags.length &&
              r.subject_tags.every((s) => p.allow.includes(s)))),
      )
  );
}
export function agenda(rows: Track[]) {
  const days = new Map<string, { row: Track; kind: string }[]>();
  for (const row of rows)
    for (const [kind, date] of [
      ["筆試", row.exam],
      ["面試", row.interview],
    ] as const) {
      if (date) days.set(date, [...(days.get(date) ?? []), { row, kind }]);
    }
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, events]) => ({
      date,
      events,
      conflict: events.some((a, i) =>
        events
          .slice(i + 1)
          .some(
            (b) =>
              a.row.id !== b.row.id &&
              !(
                a.kind === "筆試" &&
                b.kind === "筆試" &&
                a.row.session &&
                a.row.session === b.row.session
              ),
          ),
      ),
    }));
}

export function quickMatch(
  r: Track,
  q: NonNullable<(typeof catalog)[string]["quick"]>[number],
) {
  if (q.reviewOnly) return r.review === 100;
  if (q.deny) return !r.subject_tags.some((t) => q.deny?.includes(t));
  return !!(
    q.categories?.includes(r.category) ||
    q.tracks?.some((t) => r.track.includes(t)) ||
    q.tags?.some((t) => r.tags.includes(t))
  );
}
export function comparisonIds(rows: Track[], value: string) {
  const result = new Set<string>();
  let year: number | undefined;
  for (const id of value.split(",")) {
    const found = rows.find((r) => r.id === id);
    if (!found || (year !== undefined && found.year !== year)) continue;
    year = found.year;
    result.add(id);
    if (result.size === 3) break;
  }
  return { result, year };
}

export function sharedSelection(
  rows: Track[],
  year: number,
  saved: ReadonlySet<string>,
) {
  return rows.filter(
    (r) => r.year === year && catalog[r.domain].enabled && saved.has(r.id),
  );
}
export function applyTemplate(
  rows: Track[],
  year: number,
  domain: string,
  saved: Set<string>,
  replace: boolean,
) {
  for (const r of rows) {
    if (r.domain !== domain || r.year !== year) continue;
    if (r.seed) saved.add(r.id);
    else if (replace) saved.delete(r.id);
  }
}
