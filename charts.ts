import { agenda, type Track } from "./model";
export const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const today = (when = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(when);
const day = (s: string) => s.slice(5).replace("-", "/");
export function closing(end: string, now = today()) {
  const remaining = (Date.parse(end) - Date.parse(now)) / 86400000;
  return remaining >= 0 && remaining <= 3;
}
export function score(r: Track) {
  const parts = [
    ["書審", r.review],
    ["筆試", r.written],
    ["面試", r.oral],
  ] as const;
  return `<div class="score"><div class="split" aria-hidden="true">${parts.map(([, n], i) => `<i class="c${i}" style="width:${n}%"></i>`).join("")}</div><div class="scoreKey">${parts.map(([name, n], i) => (n ? `<span><i class="c${i}"></i>${name} ${n}%</span>` : "")).join("")}</div></div>`;
}
export function subjects(r: Track) {
  return `<div class="pills">${!r.written ? '<b class="good">' + (r.review === 100 ? "純書審 · 免筆試" : "免筆試") + "</b>" : "<b class=subjectCount>" + r.subject_tags.length + " 個考科標籤</b>" + r.subject_tags.map((x) => "<span>" + esc(x) + "</span>").join("")}</div>`;
}
export const verification = (r: Track) =>
  r.is_verified
    ? '<span class="sourceBadge verified">已核對簡章</span>'
    : '<span class="sourceBadge">範例展示</span>';
export function compact(rows: Track[], button: (row: Track) => string) {
  return `<div class="tableWrap"><table><thead><tr><th>校系與分組</th><th>名額</th><th>報名截止</th><th>筆試／面試</th><th>考科</th><th>評分配比</th><th>精選</th></tr></thead><tbody>${rows.map((r) => `<tr><td><button data-open="${r.id}">${esc(r.short + " " + r.department + " " + r.track)}</button><small>${r.channel} ${verification(r)}</small></td><td>${r.combined_quota ? "一般與在職合計" : "一般生"} ${r.seats}</td><td class="${closing(r.end) ? "danger" : ""}">${day(r.end)}</td><td>${r.exam ? "筆 " + day(r.exam) : ""} ${r.interview ? "面 " + day(r.interview) : ""}${!r.exam && !r.interview ? "純書審" : ""}</td><td>${subjects(r)}</td><td>${score(r)}</td><td>${button(r)}</td></tr>`).join("")}</tbody></table></div>`;
}
export const scheduleBadge = (r: Track) =>
  r.demo
    ? '<span class="estimate" title="範例資料，僅供展示">預估時程</span>'
    : "";
export function milestones(rows: Track[], now: string) {
  const stages = Object.entries({
    推甄報名: ["甄試入學", "start"],
    推甄放榜: ["甄試入學", "result"],
    考試報名: ["一般考試入學", "start"],
    筆試與面試: ["一般考試入學", "exam"],
    考試放榜: ["一般考試入學", "result"],
  } as const).flatMap(([name, [channel, kind]]) => {
    const group = rows.filter((r) => r.channel === channel);
    const dates = group
      .flatMap((r) =>
        kind === "exam"
          ? [r.exam, r.interview]
          : kind === "start"
            ? [r.start, r.end]
            : [r.result],
      )
      .filter((s): s is string => !!s)
      .sort();
    return dates.length
      ? [{ name, from: dates[0], to: dates[dates.length - 1] }]
      : [];
  });
  if (!stages.length) return "";
  const i = stages.findIndex((s) => s.to >= now);
  const phase =
    i < 0
      ? "本期已結束"
      : now < stages[i].from
        ? stages[i].name + "準備期"
        : stages[i].name + "期";
  return `<section class="panel milestones"><div class="between"><h2>升學里程碑</h2><b>${phase}</b></div><ol>${stages.map((s, j) => `<li class="${j === i ? "now" : s.to < now ? "done" : ""}">${s.name}<small>${day(s.from)}${s.from === s.to ? "" : " – " + day(s.to)}</small></li>`).join("")}</ol><small>彙整已收錄分組之關鍵時程${rows.some((r) => r.demo) ? "（含預估模擬排程）" : ""}</small></section>`;
}
export function ring(r: Track) {
  const total = r.labs?.reduce((n, x) => n + x.count, 0) ?? 0;
  if (!total) return esc(r.tags.join("、"));
  let angle = 0;
  const stops = r.labs!.map((x, i) => {
    const start = angle;
    angle += (360 * x.count) / total;
    return "var(--c" + (i % 5) + ") " + start + "deg " + angle + "deg";
  });
  return `<div class="ringbox"><div class="ring" style="background:conic-gradient(${stops.join(",")})"><b>${total} 間</b></div><div>${r.labs!.map((x, i) => `<div class="legend"><i class="c${i % 5}"></i>${esc(x.tag)}<b>${x.count} 間 · ${Math.round((100 * x.count) / total)}%</b></div>`).join("")}</div></div><small>按實驗室數計算，未含師資人數${r.demo ? " · 範例" : ""}</small>`;
}
export function bullet(id: string, group: string, value: number) {
  const known: Record<string, number[]> = {
    資工碩甲組: [15, 26],
    資工碩乙組: [5, 7],
  };
  const history =
    id === "nsysu-116-review" && Object.hasOwn(known, group)
      ? known[group]
      : null;
  if (!history) return "<small>無同組可比基準</small>";
  const target = Math.min(...history),
    max = Math.ceil(Math.max(...history, value) * 1.16);
  return `<div class="bullet ${value >= target ? "reached" : "watch"}"><div class="gauge"><i style="width:${(value / max) * 100}%"></i><b style="left:${(target / max) * 100}%"></b></div><small>虛線 備 ${target} · ${value >= target ? "已達首批參考值" : "尚差 " + (target - value) + " 名"}（歷年首批 ${history.join("、")}）</small></div>`;
}
export function calendar(rows: Track[]) {
  const days = agenda(rows);
  const dates = [
    ...new Set(
      rows.flatMap((r) => [
        r.start,
        r.end,
        ...[r.exam, r.interview].filter((d): d is string => !!d),
      ]),
    ),
  ].sort();
  const conflict = (d: string) => days.some((x) => x.date === d && x.conflict);
  return `<div class="gantt"><div class="matrix" style="grid-template-columns:145px repeat(${dates.length},minmax(55px,1fr))"><b>校系／日期</b>${dates.map((d) => `<time class="${conflict(d) ? "collision" : ""}">${day(d)}${conflict(d) ? "<strong>撞期</strong>" : ""}</time>`).join("")}
 ${rows
   .map(
     (r) =>
       `<button data-open="${r.id}">${esc(r.short + " " + r.track)}<small>${esc(r.department)} · ${r.channel === "甄試入學" ? "甄" : "考"}</small></button>${dates
         .map((d) => {
           const event = [
             r.exam === d ? "筆" : "",
             r.interview === d ? "面" : "",
           ].join("");
           return `<div class="slot ${conflict(d) ? "collision" : ""}">${event ? `<button data-open="${r.id}" class="${conflict(d) ? "clash" : "exam"}">${event}</button>` : r.start <= d && d <= r.end ? '<span class="application">' + (d === r.start ? "起" : d === r.end ? "迄" : "") + "</span>" : ""}</div>`;
         })
         .join("")}`,
   )
   .join(
     "",
   )}</div></div><small>藍帶為報名期間，筆／面代表考試。只列事件日期，紅框串起同日衝突。</small>`;
}
