import { statuses, updates, type Status, type Progress } from "../status";
export type Reader = (url: string) => Promise<string>;
export type Adapter = Pick<
  Status,
  "school" | "channel" | "index" | "domain" | "year" | "id"
> & { collect: (read: Reader) => Promise<Progress[]> };
export async function refresh(
  old: Status[],
  sources: Adapter[],
  read: Reader,
  now: string,
) {
  const map = new Map(statuses.parse(old).map((s) => [s.id, s]));
  for (const { collect, ...info } of sources) {
    const prior = map.get(info.id);
    if (
      prior &&
      (prior.year !== info.year ||
        prior.school !== info.school ||
        prior.channel !== info.channel ||
        prior.domain !== info.domain)
    )
      throw Error("公告識別碼重複使用");
    const meta = { ...info, last_checked_at: now };
    try {
      const incoming = updates.parse(await collect(read));
      const merged = new Map(prior?.items.map((p) => [p.group, p]));
      for (const p of incoming) {
        const prev = merged.get(p.group);
        if (prev && (prev.kind !== p.kind || prev.value > p.value))
          throw Error("進度倒退");
        merged.set(p.group, {
          ...p,
          changed_at:
            prior?.last_success_at &&
            (!prev || prev.value !== p.value || prev.source !== p.source)
              ? now
              : prev?.changed_at,
        });
      }
      map.set(info.id, {
        ...meta,
        status: "ok",
        last_success_at: now,
        items: [...merged.values()],
      });
    } catch {
      console.warn(info.school + " 查詢失敗，保留最後成功紀錄");
      map.set(info.id, {
        ...meta,
        status: "error",
        last_success_at: prior?.last_success_at ?? null,
        items: prior?.items ?? [],
      });
    }
  }
  return statuses.parse([...map.values()]);
}
export async function download(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    redirect: "error",
    headers: { "User-Agent": "GradRadar-TW/1.0 (public admissions notices)" },
  });
  if (!res.ok) throw Error("公告讀取失敗");
  return res.text();
}
