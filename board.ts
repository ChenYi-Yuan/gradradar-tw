import { bullet } from "./charts";
import { statuses, type Status } from "./status";
let entries: Status[] | undefined;
const stamp = (s: string) =>
  new Intl.DateTimeFormat("zh-TW-u-ca-roc", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(s));
export async function loadBoard(domain: string) {
  try {
    const local = document.getElementById("offline-status");
    if (local)
      entries = statuses.parse(JSON.parse(local.textContent || "null"));
    else {
      const response = await fetch(
        import.meta.env.BASE_URL + "data/admissions-status.json",
        { cache: "no-cache" },
      );
      if (!response.ok) throw Error("無法取得公告");
      entries = statuses.parse(await response.json());
    }
  } catch {
    entries = undefined;
  }
  return entries?.filter((e) => e.domain === domain).map((e) => e.year) ?? [];
}
export function boardHtml(
  domain: string,
  year: number,
  esc: (s: string) => string,
) {
  if (!entries)
    return '<div class="empty">暫時無法讀取榜單，請稍後重新整理。系所查詢和收藏仍可使用。</div>';
  const shown = entries.filter((e) => e.domain === domain && e.year === year);
  if (!shown.length) return '<div class="empty">此學年度尚無可追蹤公告。</div>';
  return shown
    .map(
      (e) => `<section class="panel source">
 <div class="between"><h2>${esc(e.school)}</h2><span class="tag ${e.status === "ok" ? "t2" : "t4"}">${e.status === "ok" ? "查詢成功" : e.last_success_at ? "查詢失敗，保留前次資料" : "尚未取得公告"}</span></div>
 <p>${year} 學年度 · ${esc(e.channel)}</p>
 ${e.items.map((item) => `<div class="bulletin"><b>${esc(item.group)}</b><span>${item.kind === "rank" ? "通知至備取第 " + item.value + " 名" : "第 " + item.value + " 階段名單"}</span>${item.kind === "rank" ? bullet(e.id, item.group, item.value) : "<small>階段不換算名次</small>"}<a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">校方原文 ↗</a></div>`).join("")}
 ${e.id === "nsysu-116-review" ? `<small class="basis">虛線為近兩年首批通知末位的較小值，無法預測錄取機率。<a href="https://cse.nsysu.edu.tw/p/406-1205-345826,r2646.php?Lang=zh-tw" target="_blank" rel="noopener">114 年度 ↗</a><a href="https://cse.nsysu.edu.tw/p/406-1205-368069,r2646.php?Lang=zh-tw" target="_blank" rel="noopener">115 年度 ↗</a></small>` : ""}<small>最後檢查 ${stamp(e.last_checked_at)}</small>
 <small>最後成功更新 ${e.last_success_at ? stamp(e.last_success_at) : "尚無紀錄"}</small>
 <a href="${esc(e.index)}" target="_blank" rel="noopener noreferrer">查看全部校方公告 ↗</a></section>`,
    )
    .join("");
}

export function announcements(domain: string, year: number) {
  return entries
    ?.filter((e) => e.year === year && e.domain === domain)
    .flatMap((e) =>
      e.items.map((i) => ({
        ...i,
        school: e.school,
        channel: e.channel,
        stale: e.status === "error",
      })),
    )
    .sort((a, b) => (b.changed_at ?? "").localeCompare(a.changed_at ?? ""));
}
