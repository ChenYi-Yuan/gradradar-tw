import { agenda, type Track } from "./model";
import { announcements } from "./board";
import { searchUrl } from "./insights";
import { esc, today, ring, milestones, scheduleBadge } from "./charts";
export { esc, today };
const label = (r: Track) => esc([r.short, r.department, r.track].join(" "));
export function timeline(rows: Track[], now = today()) {
  return rows
    .flatMap((r) =>
      (
        [
          ["報名開始", r.start],
          ["報名截止", r.end],
          ["筆試", r.exam],
          ["面試", r.interview],
          ["放榜", r.result],
        ] as const
      ).flatMap(([kind, date]) =>
        date && date >= now
          ? [
              {
                r,
                date,
                kind,
                left: (Date.parse(date) - Date.parse(now)) / 86400000,
              },
            ]
          : [],
      ),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
const radar = `<svg class="scope" viewBox="0 0 460 240" aria-hidden="true">
<defs><linearGradient id="sweep"><stop stop-color="#56e4fa" stop-opacity="0"/><stop offset="1" stop-color="#56e4fa" stop-opacity=".48"/></linearGradient></defs>
<g transform="translate(244 128)" fill="none" stroke="#aadfff" stroke-opacity=".29">
${[42, 82, 122, 162, 202].map((r) => `<circle r="${r}"/>`).join("")}
<circle r="147" stroke-dasharray="2 7" stroke-width="5"/>
<path d="M-225 0H219 M0 -159V145 M-150 -150L150 150 M-150 150L150 -150"/>
<path d="M0 0L38 -160A165 165 0 0 1 151 -66Z" fill="url(#sweep)" stroke="none"/>
<path d="M0 0L151 -66" stroke="#75f5ff" stroke-width="2" stroke-opacity="1"/>
${[
  [0, 0],
  [96, -42],
  [-67, -46],
  [48, 67],
  [-140, 31],
  [159, 18],
]
  .map(
    ([x, y]) =>
      `<g transform="translate(${x} ${y})"><circle r="12" fill="#70f6e6" opacity=".24"/><circle r="5" fill="#85ffea" stroke="white"/></g>`,
  )
  .join("")}</g></svg>`;
export function overview(rows: Track[], selected: Track[], now: string) {
  const sunday = new Date(now);
  sunday.setUTCDate(sunday.getUTCDate() + ((7 - sunday.getUTCDay()) % 7));
  const end = sunday.toISOString().slice(0, 10);
  const days = agenda(selected).filter((d) => d.conflict);
  return {
    schools: new Set(rows.map((r) => r.school)).size,
    groups: new Set(
      rows.map((r) => JSON.stringify([r.school, r.department, r.track])),
    ).size,
    closing: rows.filter((r) => r.end >= now && r.end <= end).length,
    conflicts: days.length,
    affected: new Set(days.flatMap((d) => d.events.map((e) => e.row.id))).size,
  };
}
export function dashboard(
  rows: Track[],
  selected: Track[],
  domain: string,
  year: number,
) {
  const now = today(),
    localSelection = selected.filter((r) => rows.includes(r)),
    events = timeline(localSelection.length ? localSelection : rows, now);
  const { schools, groups, closing, conflicts, affected } = overview(
    rows,
    selected,
    now,
  );
  const lead = events[0];
  const news = announcements(domain, year);
  const changes = news?.filter(
    (x) => x.changed_at && today(new Date(x.changed_at)) === now,
  );
  const ranks = changes?.filter((x) => x.kind === "rank");
  const updated = ranks
    ? new Set(ranks.map((x) => JSON.stringify([x.school, x.group]))).size
    : "—";
  return `<section class="hero">${radar}<div><small>${year} 學年度 ／ ${Number(now.slice(0, 4)) - 1911} 年 ${now.slice(5, 7)} 月 ${now.slice(8)} 日</small>
 <h1>${lead ? `${lead.left ? "倒數 " + lead.left + " 天" : "今天"} · ${esc(lead.r.short)}${lead.kind}` : "研究所報考總覽"}</h1>
 <p>${lead ? label(lead.r) + "・" + lead.r.channel + scheduleBadge(lead.r) : "目前沒有即將到來的時程"}</p>
 <button data-go="list">個人精選 ${selected.length} 筆 · ${conflicts} 天可能撞期 →</button></div></section>
 ${milestones(rows, now)}<div class="metrics">${[
   [
     "explore",
     "building-2",
     "收錄系所組別",
     groups,
     "組",
     schools + " 校 · " + rows.length + " 筆簡章",
   ],
   ["explore", "calendar-clock", "本週報名截止", closing, "筆", "今天至本週日"],
   [
     "updates",
     "radar",
     "今日備取異動",
     updated,
     "組",
     news?.length ? "依已追蹤公告" : "尚無公告資料",
   ],
   [
     "list",
     "triangle-alert",
     "全清單撞期衝突",
     affected,
     "筆",
     conflicts + " 天可能撞期",
   ],
 ]
   .map(
     ([id, icon, title, n, unit, hint]) =>
       `<button data-go="${id}" class="${n && id === "list" ? "alertMetric" : ""}"><span>${title}</span><i data-lucide="${icon}"></i><strong>${n}<small>${unit}</small></strong><small>${hint}</small></button>`,
   )
   .join("")}</div>
 <div class="columns"><section class="panel"><div class="between"><h2>${localSelection.length ? "本學門精選" : "本學門"}近期時程</h2><button data-go="explore">查簡章 →</button></div>
 <p>依台灣時間倒數${rows.some((r) => r.demo) ? " · 標示「預估時程」的日期僅供展示" : ""}</p>
 ${events.map(({ r, kind, date, left }, i) => `<button data-open="${r.id}" class="event ${kind === "報名截止" && left <= 3 ? "danger" : ""}" ${i >= 6 ? "hidden" : ""}><time>${date.slice(5).replace("-", "/")}</time><span><b>${label(r)}</b><small>${kind} · ${r.channel}${scheduleBadge(r)}</small></span><em>${left ? "剩 " + left + " 天" : "今天"}</em></button>`).join("") || "<p>沒有後續時程</p>"}
 ${events.length > 6 ? "<button data-more>展開其餘時程</button>" : ""}</section>
 <section class="panel"><div class="between"><h2>榜單快訊</h2><button data-go="updates">全部榜單 →</button></div>
 <p>${news ? (changes?.length ? "今日偵測到 " + changes.length + " 筆異動" : "今天尚未偵測到異動，以下為最近收錄的公告。") : "尚未取得公告資料。"}</p>
 ${
   news
     ?.slice(0, 6)
     .map(
       (x) =>
         `<a class="event" href="${esc(x.source)}" target="_blank" rel="noopener noreferrer"><span><b>${esc(x.school)} · ${esc(x.group)}</b><small>${esc(x.channel)} · ${x.stale ? "前次紀錄" : x.changed_at && today(new Date(x.changed_at)) === now ? "今日異動" : "收錄公告"}</small></span><em>${x.kind === "rank" ? "通知至備 " + x.value : "第 " + x.value + " 階段"} ↗</em></a>`,
     )
     .join("") || ""
 }
 <small>通知名次不代表已完成報到，請以校方原文為準。</small></section></div>`;
}
export function histories(rows: Track[]) {
  return `<section class="panel"><h2>歷年遞補參考</h2><p>各組依入學管道分列。標示「範例」的名次僅供展示，歷年末位不保證今年錄取。</p>
 ${rows.map((r) => `<button class="history" data-open="${r.id}"><b>${label(r)} · ${r.channel}${r.demo ? "（範例）" : ""}</b><span>${r.history.map((h) => h.year + " 年度至備 " + h.rank).join(" ／ ") || "尚無資料"}</span></button>`).join("")}</section>`;
}
const bar = (value: number, max: number) =>
  `<div class="meter"><div style="width:${(100 * value) / Math.max(max, 1)}%"></div></div>`;
export function analysis(rows: Track[], ids: Set<string>) {
  const chosen = [...ids].flatMap((id) => rows.filter((r) => r.id === id));
  const max = Math.max(
    1,
    ...chosen.flatMap((r) => r.stats?.map((x) => x.applied) ?? []),
  );
  return `<details class="panel choose" ${chosen.length ? "" : "open"}><summary>選擇比較分組（${chosen.length} / 3）</summary><div>${rows.map((r) => `<label><input type="checkbox" data-pick="${r.id}" ${ids.has(r.id) ? "checked" : chosen.length === 3 ? "disabled" : ""}>${label(r)} · ${r.channel}</label>`).join("")}</div></details>
 <div class="comparison" style="--cols:${Math.max(1, chosen.length)}">${chosen
   .map((r) => {
     const paired = rows.filter(
       (x) =>
         x.school === r.school &&
         x.department === r.department &&
         x.track === r.track &&
         x.demo === r.demo,
     );
     const quota = (channel: string) =>
       paired.find((x) => x.channel === channel)?.seats;
     const review = quota("甄試入學"),
       exam = quota("一般考試入學");

     const n = r.written ? r.subject_tags.length : 0;
     return `<section class="panel"><div class="profile-head"><button data-open="${r.id}"><h2>${label(r)}</h2></button><small>${r.channel} · ${r.demo ? "範例" : "已核對簡章"}</small></div>
 ${profile(r)}<div>
 <h3>研究方向與實驗室</h3>${ring(r)}
 <h3>報名人數與錄取率</h3>${r.stats?.map((x) => `<div class="between"><span>${x.year} 年度</span><span>${x.applied} 人 · 錄取 ${x.admitted} 人</span><b>${((x.admitted / x.applied) * 100).toFixed(1)}%</b></div>${bar(x.applied, max)}`).join("") || "尚無統計"}
 <h3>推甄與考試${r.combined_quota ? "一般與在職合計" : "一般生名額"}</h3>推甄 ${review ?? "未收錄"} ／ 考試 ${exam ?? "未收錄"}
 ${review != null && exam != null && review + exam ? `<div class="ratio">${bar(review, review + exam)}</div>推甄占 ${Math.round((100 * review) / (review + exam))}%` : ""}
 <h3>跨領域準備負擔</h3><b>${n === 0 ? "免筆試" : n <= 2 ? "較少" : "較多"} · ${n} 個筆試標籤</b><p>${esc(r.subject_tags.join("、")) || "書審與面試"}</p>
 ${r.admission_note ? "<p>" + esc(r.admission_note) + "</p>" : ""}
 <small>書審 ${r.review}% ／ 面試 ${r.oral}% ／ 筆試 ${r.written}%</small>
 <button data-go="list" class="link" data-select="${r.id}">加入個人精選 →</button></div></section>`;
   })
   .join(
     "",
   )}</div><p>報名長條共用同一刻度，錄取率為錄取人數除以報名人數。跨領域準備負擔依筆試標籤數估算，1～2 項為較少，3 項以上為較多，未包含先修限制。</p>`;
}

const externalLink = (url: string, label: string) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(label)} ↗</a>`;
const pills = (values: string[]) =>
  `<div class="topics">${values.map((v) => `<span>#${esc(v)}</span>`).join("")}</div>`;
const grades = {
  high: ["友善", "可用專題與作品展現跨領域實作能力。"],
  medium: ["普通", "先確認核心先修課程與補修規定。"],
  low: ["嚴格", "準備本科背景、在校系排和核心課程成績。"],
};
export function profile(r: Track) {
  const p = r.insights;
  if (!p)
    return '<section class="insight"><h3>💬 社群傳聞</h3><p>尚無可核對的社群資料。</p></section><section class="insight"><h3>💼 社畜未來</h3><p>尚無可核對的職涯資料。</p></section>';
  const level = p.cross_background_friendly;
  const example = p.rating_basis === "example";
  const ratio = p.career_track_ratio;
  const chart = ratio
    ? `<div class="distribution"><p>${esc(ratio.population)}</p>
 <div class="segments" aria-hidden="true">${ratio.values.map((x, i) => `<div class="shade${i % 10}" style="width:${x.percent}%"></div>`).join("")}</div>
 <ul>${ratio.values.map((x, i) => `<li><i class="shade${i % 10}"></i>${esc(x.label)}<b>${x.percent}%</b></li>`).join("")}</ul>
 ${externalLink(ratio.source, "查看統計原文")}</div>`
    : "";
  const reference = ratio?.scope === "external";
  const mainIntent = r.channel === "甄試入學" ? "推甄" : "找教授";
  const otherIntent = mainIntent === "推甄" ? "找教授" : "推甄";
  const checked =
    Number(p.reviewed_on.slice(0, 4)) -
    1911 +
    "/" +
    p.reviewed_on.slice(5).replace("-", "/");
  return `<section class="insight community">
 <div class="between"><h3>💬 社群傳聞</h3><small>整理於 ${checked}</small></div>
 <div class="signal ${level ?? "unknown"}"><b>跨考友善度 · ${level ? grades[level][0] : "資料不足"}</b>${example ? "<span>燈號示範</span>" : ""}</div>
 ${level ? `<p>${grades[level][1]}${example ? "此評級僅供展示，無法推論該系錄取偏好。" : ""}</p>` : ""}
 <h4>書審與面談準備</h4>${pills(p.review_focus_tags)}
 <p>${esc(p.community_rumor_summary)}</p>
 <div class="refs">${p.community_sources.map((x) => externalLink(x.url, x.label)).join("")}</div>
 <div class="outbound">${externalLink(p.dcard_search_url ?? searchUrl(r), "Dcard 搜尋" + mainIntent)}${externalLink(searchUrl(r, otherIntent), "Dcard 搜尋" + otherIntent)}</div>
 <small class="fine">${p.community_sources.every((x) => new URL(x.url).hostname.endsWith(".edu.tw")) ? "依研究方向整理的準備建議，尚無足夠社群資料推論甄選偏好，實際評分以當年度系所審查為準" : "註：社群風向彙整自歷年考生經驗分享，僅供選校參考，實際評分以當年度系所審查為準"}</small>
 </section>
 <section class="insight career"><h3>💼 社畜未來</h3>
 <h4>畢業出路分布</h4>
 ${!ratio || reference ? "<p>尚無可核對的本組產業比例。</p>" : ""}
 ${reference ? `<details><summary>展開外校參考（非本校數據）</summary>${chart}</details>` : chart}
 <h4>實驗室與系所資源</h4>${pills(p.lab_resource_tags)}
 <h4>相關職缺方向</h4>${pills(p.top_job_roles)}
 <div class="outbound">${externalLink(p.lab_source, "校方資源")}${externalLink(p.job_source, "104 升學就業地圖")}</div>
 <small class="fine">資料分類參考 104 升學就業地圖與系所公開流向。職缺依研究方向整理，未按畢業生人數排序。設備使用資格請洽實驗室。</small>
 </section>`;
}
