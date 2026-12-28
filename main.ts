import { calendarFile } from "./events";
import {
  compact,
  verification,
  scheduleBadge,
  score,
  subjects as subjectPills,
  calendar,
  closing,
  ring,
} from "./charts";
import { dashboard, analysis, histories, esc, profile } from "./views";
import { boardHtml, loadBoard } from "./board";
import {
  createIcons,
  Radar,
  Compass,
  Star,
  Moon,
  Sun,
  LayoutGrid,
  List,
  House,
  ChartPie,
  GraduationCap,
  SlidersHorizontal,
  Search,
  MapPin,
  Users,
  CalendarDays,
  ChevronRight,
  Building2,
  TriangleAlert,
  X,
  ExternalLink,
  BookOpen,
  CalendarClock,
  Check,
  Filter,
} from "lucide";
import { settings } from "./settings";
import {
  dataset,
  domainView,
  sharedSelection,
  applyTemplate,
  quickMatch,
  comparisonIds,
  tiers,
  catalog,
  activeDomain as defaultDomain,
  channels,
  matches,
  agenda,
  type Track,
} from "./model";
const requested = new URLSearchParams(location.search).get("domain") || "";
const domain = catalog[requested]?.enabled ? requested : defaultDomain;

async function loadRows() {
  const embedded = document.getElementById("offline-data");
  if (embedded)
    return dataset.parse(JSON.parse(embedded.textContent || "null"));
  const response = await fetch(
    import.meta.env.BASE_URL + "data/programs.json",
    {
      cache: "no-cache",
    },
  );
  if (!response.ok) throw Error("讀取招生資料失敗");
  return dataset.parse(await response.json());
}
const allRows = await loadRows().catch(() => {
  document.querySelector("main")!.innerHTML =
    '<div class="empty" role="alert">無法載入招生資料，請確認網路與資料格式後再試。<button>重新載入</button></div>';
  document
    .querySelector("main button")!
    .addEventListener("click", () => location.reload());
  throw Error("無法載入招生資料");
});
const { rows, subjects, tags, categories, presets } = domainView(
  allRows,
  domain,
);
const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const icons = () =>
  createIcons({
    icons: {
      Radar,
      Compass,
      Star,
      Moon,
      Sun,
      LayoutGrid,
      List,
      House,
      ChartPie,
      GraduationCap,
      SlidersHorizontal,
      Search,
      MapPin,
      Users,
      CalendarDays,
      ChevronRight,
      Building2,
      TriangleAlert,
      X,
      ExternalLink,
      BookOpen,
      CalendarClock,
      Check,
      Filter,
    },
  });
const icon = (name: string) => '<i data-lucide="' + name + '"></i>';
const date = (s: string) => s.slice(5).replace("-", "/");
const roc = (s: string) => Number(s.slice(0, 4)) - 1911 + "/" + date(s);
const year = $<HTMLSelectElement>("#year");
const sort = $<HTMLSelectElement>("#sort");
const form = $<HTMLFormElement>("form");
const dialog = $<HTMLDialogElement>("dialog");
const years = [
  ...new Set(
    allRows.filter((r) => catalog[r.domain].enabled).map((r) => r.year),
  ),
].sort((a, b) => b - a);
year.innerHTML = years
  .map((y) => '<option value="' + y + '">' + y + " 學年度</option>")
  .join("");
const notes = new Map<string, string>();
let onboarding = false;
const saved = new Set<string>();
let board = false;
$(".domains").innerHTML = Object.entries(catalog)
  .map(
    ([key, c]) =>
      `<button data-domain="${esc(key)}" aria-pressed="${key === domain}" ${c.enabled ? "" : "disabled"}>${esc(c.name)}${c.enabled ? "" : "<span>擴充籌備中</span>"}</button>`,
  )
  .join("");
const strip = $(".domains");
const activeChip = strip.querySelector<HTMLButtonElement>(
  '[aria-pressed="true"]',
)!;
if (
  activeChip.getBoundingClientRect().right > strip.getBoundingClientRect().right
)
  strip.scrollLeft =
    activeChip.getBoundingClientRect().left -
    strip.getBoundingClientRect().left;
let planner = false,
  query = "",
  persistent = true;
const storageKey = "gradradar-settings:" + import.meta.env.BASE_URL;
const snapshot = () => ({
  version: 1,
  year: Number(year.value),
  ids: [...saved],
  notes: Object.fromEntries(notes),
});
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshot()));
    persistent = true;
  } catch {
    persistent = false;
  }
}
function merge(input: unknown) {
  const backup = settings.parse(input);
  const ids = new Set(backup.ids);
  const before = saved.size;
  for (const r of allRows) {
    const note = backup.notes?.[r.id];
    if (typeof note === "string" && !notes.has(r.id)) notes.set(r.id, note);
  }
  for (const r of allRows) if (ids.delete(r.id)) saved.add(r.id);
  if (years.includes(backup.year)) year.value = String(backup.year);
  return (
    "新增 " +
    (saved.size - before) +
    " 筆收藏，略過 " +
    ids.size +
    " 筆已下架或不存在的分組。"
  );
}
try {
  const text =
    localStorage.getItem(storageKey) ??
    localStorage.getItem("eecs-settings:" + import.meta.env.BASE_URL);
  if (text) merge(JSON.parse(text));
  else {
    const old = localStorage.getItem("eecs-bookmarks");
    if (old) {
      merge({ ...snapshot(), ids: JSON.parse(old) });
      persist();
    } else {
      onboarding = true;
      applyTemplate(allRows, Number(year.value), domain, saved, false);
      persist();
    }
  }
} catch {
  persistent = false;
}
$("#export").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(snapshot(), null, 2)], {
      type: "application/json",
    }),
  );
  link.download = "gradradar-settings.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
const picker = $<HTMLInputElement>("#file");
$("#restore").onclick = () => picker.click();
picker.onchange = async () => {
  const file = picker.files?.[0];
  picker.value = "";
  if (!file) return;
  if (file.size > 4000000) {
    $("#feedback").textContent = "檔案超過 4 MB，請選擇個人設定備份。";
    return;
  }
  try {
    $("#feedback").textContent = merge(JSON.parse(await file.text()));
    persist();
    render();
  } catch {
    $("#feedback").textContent =
      "無法讀取設定，請確認檔案格式與版本。原清單已保留。";
  }
};
const exportCalendar = $<HTMLButtonElement>("#ics");
exportCalendar.onclick = () => {
  const tracks = selected();
  if (!tracks.length) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([calendarFile(tracks)], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "GradRadar-" + year.value + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $("#feedback").textContent =
    "已匯出 " +
    tracks.length +
    " 筆分組的全天行程。" +
    (tracks.some((r) => !r.is_verified)
      ? "標示「範例展示」的日期僅供體驗。"
      : "");
};
let onlyVerified = false;
const activeQuick = new Set<number>();
const quick = catalog[domain].quick ?? [];
function shortcuts() {
  const bar = $("#shortcuts");
  const toggle = $("#verified");
  toggle.hidden = view !== "explore" && view !== "home";
  toggle.setAttribute("aria-checked", String(onlyVerified));
  bar.hidden =
    toggle.hidden ||
    (view === "home" &&
      (!onlyVerified || current().some((r) => r.is_verified)));
  if (toggle.hidden) return;
  bar.innerHTML =
    (view === "explore"
      ? quick
          .map(
            (q, i) =>
              `<button data-quick="${i}" aria-pressed="${activeQuick.has(i)}">${esc(q.label)}</button>`,
          )
          .join("")
      : "") +
    (onlyVerified && !current().some((r) => r.is_verified)
      ? '<small role="status">本學年度尚無已核對簡章。關閉開關即可查看範例。</small>'
      : "");
  $("#verified").onclick = () => {
    onlyVerified = !onlyVerified;
    render();
    $("#verified").focus();
  };
  bar.querySelectorAll<HTMLButtonElement>("[data-quick]").forEach(
    (b) =>
      (b.onclick = () => {
        const n = Number(b.dataset.quick);
        if (activeQuick.has(n)) activeQuick.delete(n);
        else activeQuick.add(n);
        b.setAttribute("aria-pressed", String(activeQuick.has(n)));
        search();
      }),
  );
}
const current = () => rows.filter((r) => r.year === Number(year.value));
const selected = () => sharedSelection(allRows, Number(year.value), saved);
function options(name: string, items: readonly string[]) {
  return items
    .map(
      (v) =>
        `<label><input type="checkbox" name="${name}" value="${esc(v)}">${esc(v)}</label>`,
    )
    .join("");
}
form.innerHTML = `<fieldset class="tiers"><legend>學校梯隊</legend>${options("tier", tiers)}</fieldset>
<fieldset><legend>入學管道</legend>${options("channel", channels)}</fieldset>
<fieldset><legend>研究領域</legend>${options("tag", tags)}</fieldset>
<fieldset><legend>考科組合</legend>${options(
  "preset",
  presets.map((p) => p.label),
)}
<details><summary>自訂準備科目</summary><small>只列出考科全在勾選範圍內的組別。書審搭配口試不列入。</small>${options("subject", subjects)}</details>
<details><summary>排除指定考科</summary>${options("exclude", subjects)}</details></fieldset>
<fieldset><legend>系所分類</legend>${options("category", categories)}</fieldset>`;
const button = (r: Track) =>
  `<button data-save="${r.id}" class="save" aria-pressed="${saved.has(r.id)}" aria-label="${saved.has(r.id) ? "取消追蹤" : "加入清單"} ${esc(r.short + r.department + r.track)}">${icon("star")}</button>`;
const tagsHtml = (r: Track) =>
  r.tags
    .map(
      (t) =>
        `<span class="tag t${catalog[r.domain].tags.indexOf(t) % 5}">${esc(t)}</span>`,
    )
    .join("");
function card(r: Track) {
  const color = rows.findIndex((x) => x.school === r.school) % 5;
  return `<article><div class="between"><div class="school"><span class="crest t${color}">${icon("building-2")}</span><div><b>${esc(r.school)}</b><small>${icon("map-pin")}${esc(r.city)} · ${esc(r.campus)}</small></div></div>${button(r)}</div>
 <h3><button data-open="${r.id}">${esc(r.department)} <em>${esc(r.track)}</em></button></h3>
 <div class="tags">${tagsHtml(r)}</div>
 ${subjectPills(r)}${score(r)}<div class="facts"><span>${icon("users")}${r.combined_quota ? "一般與在職合計" : "一般生"} <b>${r.seats} 名</b></span><span>${icon("calendar-days")}${r.exam ? "筆試 <b>" + date(r.exam) + "</b>" : r.interview ? "面試 <b>" + date(r.interview) + "</b>" : "純書審"}</span></div>
 <small class="route ${closing(r.end) ? "danger" : ""}">${date(r.end)} 截止 · ${esc(r.route ?? "招生方式待查")}${scheduleBadge(r)}</small>
 <footer><span>${r.channel} ${verification(r)}</span><button data-compare="${r.id}">分析</button><button data-open="${r.id}">查看詳情 ${icon("chevron-right")}</button></footer></article>`;
}
function search() {
  const f = new FormData(form);
  const vals = (k: string) => f.getAll(k).map(String);
  const exclude = vals("exclude");

  const normalize = (s: string) =>
    s.toLowerCase().replaceAll("台", "臺").replace(/\s/g, "");
  const hits = current().filter(
    (r) =>
      (!onlyVerified || r.is_verified) &&
      [...activeQuick].every((i) => quickMatch(r, quick[i])) &&
      ["category", "tier", "channel"].every(
        (k) => !f.has(k) || vals(k).includes(String(r[k as keyof Track])),
      ) &&
      matches(
        r,
        vals("tag"),
        vals("subject"),
        exclude,
        vals("preset"),
        domain,
      ) &&
      normalize(
        [
          r.school,
          r.short,
          r.department,
          r.category,
          r.track,
          r.city,
          r.campus,
          ...r.tags,
          ...r.subject_tags,
        ].join(" "),
      ).includes(normalize(query)),
  );
  hits.sort((a, b) =>
    sort.selectedIndex === 1
      ? a.end.localeCompare(b.end)
      : sort.selectedIndex === 2
        ? b.seats - a.seats
        : sort.selectedIndex === 3
          ? (a.exam || "z").localeCompare(b.exam || "z")
          : 0,
  );
  $("#total").textContent = hits.length + " 筆";
  $("#cards").classList.toggle("tableMode", tableMode);
  $("#applyFilter").textContent = "查看 " + hits.length + " 筆結果";
  $("#cards").innerHTML =
    (tableMode && hits.length
      ? compact(hits, button)
      : hits.map(card).join("")) ||
    '<div class="empty">找不到符合條件的分組。<button data-clear>清除篩選</button></div>';
  icons();
}
function siblings(r: Track) {
  const others = allRows.filter(
    (x) =>
      x.year === r.year &&
      catalog[x.domain].enabled &&
      x.school === r.school &&
      x.id !== r.id &&
      !saved.has(x.id),
  );
  return others.length
    ? `<div class="siblings"><select aria-label="其他分組" id="other-${r.id}">${others.map((x) => `<option value="${x.id}">${esc(catalog[x.domain].name + " · " + x.department + " " + x.track + " · " + x.channel)}</option>`).join("")}</select><button data-sibling="${r.id}">加選</button><button data-sibling="${r.id}" data-switch>切換</button></div>`
    : "";
}
function plan() {
  const tracks = selected(),
    days = agenda(tracks);
  const n = days.filter((d) => d.conflict).length;
  exportCalendar.disabled = !tracks.length;
  const seeds = current().filter((r) => r.domain === domain && r.seed);
  const add = $("#addSeed");
  add.hidden = !seeds.some((r) => !saved.has(r.id));
  add.textContent = "加入" + catalog[domain].name + "預設精選";
  $("#resetList").textContent = "恢復" + catalog[domain].name + "預設精選";
  $("#resetList").hidden = !seeds.length;
  $("#emptyList").hidden = !tracks.length;
  const counts = Object.entries(catalog)
    .filter(([, c]) => c.enabled)
    .map(
      ([key, c]) =>
        c.name + " " + tracks.filter((r) => r.domain === key).length + " 筆",
    );
  $("#heading p").textContent = "跨學門共同追蹤 · " + counts.join(" ／ ");

  $("#planner").innerHTML = tracks.length
    ? `<div class="panel"><h2>${icon("calendar-clock")}考試行事曆</h2>
 <p class="${n ? "warn" : ""}">${n ? "有 " + n + " 天可能撞期，請核對場次、考場與聯招共卷規定。" : "目前沒有同日跨組考試。"}</p>
 ${calendar(tracks)}<details class="dayList"><summary>展開逐日考場清單</summary>${days.map((d) => `<div class="day ${d.conflict ? "warn" : ""}"><b>${roc(d.date)} ${d.conflict ? "撞期" : ""}</b><div>${d.events.map((e) => `<button data-open="${e.row.id}">${e.kind} ${esc(e.row.short + " " + e.row.department + " " + e.row.track)}</button>`).join("")}</div></div>`).join("")}
 </details><small>只比對筆試與面試，純書審組請留意報名截止日。</small></div>
 <h2>報考清單</h2>${tracks
   .sort((a, b) => a.end.localeCompare(b.end))
   .map(
     (r) =>
       `<section class="fav panel"><div class="entry"><button data-open="${r.id}"><span class="domainMark">${esc(catalog[r.domain].name)}</span>${esc(r.school + " " + r.department + " " + r.track)}<small>${r.channel} · ${roc(r.end)} 截止報名 · ${esc(r.route ?? "招生方式待查")} · ${roc(r.result)} 放榜 ${verification(r)}</small></button>${button(r)}</div>${siblings(r)}<textarea placeholder="新增個人備註" aria-label="${esc(r.short + r.track)}備註" maxlength="1000" data-note="${r.id}">${esc(notes.get(r.id) ?? "")}</textarea></section>`,
   )
   .join("")}`
    : '<div class="empty">這個學年度還沒有追蹤分組。<button data-home>簡章查找</button></div>';
  icons();
}
function refresh() {
  $("#count").textContent = String(selected().length);
  const n = agenda(selected()).filter((d) => d.conflict).length;
  $("#notice").innerHTML =
    (!persistent ? "瀏覽器無法儲存，清單僅保留至重新整理。" : "") +
    (!planner && n
      ? `<button data-plan class="warn">${icon("triangle-alert")} 清單有 ${n} 天可能撞期，查看行事曆</button>`
      : "");
  if (planner) plan();
  else search();
}
const picked = new Set<string>();
let view = "";
function restoreCompare() {
  const url = new URL(location.href);
  if (
    !url.searchParams.has("compare") ||
    (url.hash && url.hash !== "#analysis")
  )
    return;
  const { result, year: chosenYear } = comparisonIds(
    rows,
    url.searchParams.get("compare")!,
  );
  if (!chosenYear) return;
  year.value = String(chosenYear);
  picked.clear();
  for (const id of result) picked.add(id);
  if (!url.hash) history.replaceState(null, "", url.href + "#analysis");
}
function syncCompare() {
  if (location.protocol === "file:") return;
  const url = new URL(location.href);
  if (view === "analysis" && picked.size)
    url.searchParams.set("compare", [...picked].join(","));
  else url.searchParams.delete("compare");
  if (url.href !== location.href) history.replaceState(null, "", url);
}
restoreCompare();
function go(name: string) {
  if (location.hash === "#" + name) render();
  else location.hash = name;
}
window.addEventListener("hashchange", () => {
  drawer(false);
  dialog.close();
  restoreCompare();
  render();
  window.scrollTo(0, 0);
});
function showComparison() {
  syncCompare();
  $("#analysisView").innerHTML = analysis(current(), picked);
  const copy = $<HTMLButtonElement>("#share");
  copy.disabled = !picked.size;
  copy.hidden = location.protocol === "file:";
  copy.textContent = "複製比較連結";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent = "已複製連結";
    } catch {
      window.prompt("請複製比較連結", location.href);
    }
  };
}
function render() {
  const route = location.hash.slice(1);
  view = ["home", "explore", "updates", "analysis", "list"].includes(route)
    ? route
    : "home";
  planner = view === "list";
  shortcuts();
  if (view !== "analysis") syncCompare();
  $("#welcome span").textContent =
    "已預載" +
    catalog[domain].name +
    " " +
    selected().length +
    " 校範本。點選校系卡的 ★ 即可跨學門收藏。";
  $("#welcome").hidden =
    !onboarding ||
    !(planner || view === "home") ||
    !selected().length ||
    !selected().every((r) => r.seed && r.domain === domain);
  board = view === "updates";
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.id === view));
  for (const [key, page] of Object.entries({
    dashboard: "home",
    board: "updates",
    analysisView: "analysis",
    planner: "list",
    backup: "list",
    finder: "explore",
  }))
    $("#" + key).hidden = page !== view;
  $("#heading").hidden = view === "home";
  $("#notice").hidden = view !== "explore" && !planner;
  $("#count").textContent = String(selected().length);
  const title = $("nav .active").textContent?.replace(/[0-9]/g, "").trim();
  document.title = title + "｜研途雷達 GradRadar TW";
  if (view === "home") {
    const eligible = (r: Track) => !onlyVerified || r.is_verified;
    $("#dashboard").innerHTML = dashboard(
      current().filter(eligible),
      selected().filter(eligible),
      domain,
      Number(year.value),
    );
    icons();
    return;
  }
  if (board) {
    $("#heading").innerHTML =
      '<div><h1>榜單查找</h1><p>資料說明：校方公告之遞補通知名次僅供進度追蹤，實際錄取以完成報到為準；尚未串接即時更新之分組，暫提供歷年安全水位參考。</p></div><div class="search"><input type="search" aria-label="搜尋榜單" placeholder="搜尋學校、分組或管道"></div>';
    $("#board").innerHTML =
      boardHtml(domain, Number(year.value), esc) + histories(current());
    const input = $<HTMLInputElement>("#heading input");
    input.oninput = () => {
      const norm = (s: string) =>
        s.replaceAll("台", "臺").replace(/\s/g, "").toLowerCase();
      const needle = norm(input.value);
      for (const node of document.querySelectorAll<HTMLElement>(
        ".source,.history",
      ))
        node.hidden = !norm(node.textContent || "").includes(needle);
    };
    icons();
    return;
  }
  if (view === "analysis") {
    $("#heading").innerHTML =
      "<div><h1>校系分析</h1><p>最多可勾選 3 個分組進行並排比較（標示「範例」之統計圖表為功能展示數據，僅供介面體驗參考）。</p></div><button class=primary id=share>複製比較連結</button>";
    if (!picked.size)
      for (const r of current()
        .filter((r) => r.seed)
        .slice(0, 2))
        picked.add(r.id);
    showComparison();
    icons();
    return;
  }

  $("#heading").innerHTML =
    `<div><h1>${planner ? "個人精選" : "簡章查找"}</h1><p>${current().some((r) => r.demo) ? "註：標示「範例」之數據為系統展示用途，實際名額、考科與日程請以各校當年度正式簡章為準。" : "報考前請再次核對最新招生簡章。"}</p></div>${planner ? "" : `<div class="search">${icon("search")}<input type="search" placeholder="搜尋學校、系所或關鍵字" aria-label="搜尋學校、系所或關鍵字" value="${esc(query)}"></div><button id="mobile">${icon("filter")}篩選條件</button>`}`;
  if (!planner) {
    $<HTMLInputElement>(".search input").oninput = (e) => {
      query = (e.target as HTMLInputElement).value;
      search();
    };
    $("#mobile").onclick = () => drawer(true);
  }
  refresh();
}
function detail(r: Track) {
  dialog.innerHTML = `<div class="between"><b>${esc(r.school)}</b><button data-close aria-label="關閉">${icon("x")}</button></div><h2>${esc(r.department + " " + r.track)}</h2>
 <p>${esc(r.route ?? "招生方式待查")} · ${r.year} 學年度 · ${r.channel} · ${r.system} ${verification(r)}</p><p>${esc(r.city + " " + r.campus)} · ${esc(r.category)}</p>
 ${r.demo ? '<p class="warn">範例資料，分組、名額、考科與時程均供測試。</p>' : ""}
 ${r.admission_note ? "<p class=admissionNote>" + esc(r.admission_note) + "</p>" : ""}
 <div class="tags">${tagsHtml(r)}</div>
 <dl>${[
   [
     "招生名額",
     r.combined_quota
       ? `一般生與在職生合計 ${r.seats} 名`
       : `一般生 ${r.seats} 名、在職生 ${r.working} 名`,
   ],
   ["評分方式", `書審 ${r.review}%、面試 ${r.oral}%、筆試 ${r.written}%`],
   ["考科", r.subject_tags.join("、") || "免筆試，含面試"],
   ["報名期間", roc(r.start) + " 至 " + roc(r.end)],
   ["筆試", r.exam ? roc(r.exam) : "無"],
   ["面試", r.interview ? roc(r.interview) : "無"],
   ["放榜", roc(r.result)],
   [
     "遞補參考",
     r.history.map((h) => h.year + " 學年度至備取 " + h.rank).join("、") ||
       "無資料",
   ],
 ]
   .map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>")
   .join("")}</dl><h3>研究領域分布</h3>${ring(r)}${profile(r)}
 <div class="between"><a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${r.is_verified ? "官方簡章" : "校方網站"} ${icon("external-link")}</a><button class="primary" data-save="${r.id}">${saved.has(r.id) ? "取消追蹤" : "加入清單"}</button></div>`;
  icons();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function clear() {
  form.reset();
  onlyVerified = false;
  activeQuick.clear();
  query = "";
  sort.selectedIndex = 0;
  render();
}
/* 介面偏好只存在本機 */
const pref = storageKey + ":display";
let tableMode = false,
  dark = false;
try {
  const ui = JSON.parse(localStorage.getItem(pref) || "{}");
  dark = ui.dark === true;
  tableMode = ui.tableMode === true;
} catch {
  /* 儲存停用時使用預設值 */
}
function display() {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme").title = dark ? "切換亮色模式" : "切換深色模式";
  $("#theme").innerHTML = icon(dark ? "sun" : "moon");
  $("#theme").setAttribute(
    "aria-label",
    dark ? "切換亮色模式" : "切換深色模式",
  );
  $("#gridMode").setAttribute("aria-pressed", String(!tableMode));
  $("#tableMode").setAttribute("aria-pressed", String(tableMode));
  try {
    localStorage.setItem(pref, JSON.stringify({ dark, tableMode }));
  } catch {
    /* 仍可在本頁切換 */
  }
  icons();
}
display();
$("#theme").onclick = () => {
  dark = !dark;
  display();
};
$("#welcome button").onclick = () => {
  onboarding = false;
  $("#welcome").hidden = true;
};
$("#gridMode").onclick = () => {
  tableMode = false;
  display();
  search();
};
$("#tableMode").onclick = () => {
  tableMode = true;
  display();
  search();
};
for (const set of form.querySelectorAll("fieldset")) {
  const legend = set.querySelector("legend")!;
  const wrap = document.createElement("details");
  wrap.open = true;
  const title = document.createElement("summary");
  title.textContent = legend.textContent;
  legend.remove();
  wrap.append(title, set);
  form.append(wrap);
}
function drawer(open: boolean) {
  const aside = $("aside");
  const was = aside.classList.contains("show");
  aside.classList.toggle("show", open);
  $("#shade").hidden = !open;
  document.body.classList.toggle("locked", open);
  for (const el of document.querySelectorAll<HTMLElement>(
    "header,#notice,#heading,#shortcuts,#finder>div:not(#shade)",
  ))
    el.inert = open;
  if (open) $("#reset").focus();
  else if (was) document.getElementById("mobile")?.focus();
}
$("#applyFilter").onclick = $("#shade").onclick = () => drawer(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("aside").classList.contains("show"))
    drawer(false);
});
matchMedia("(max-width:740px)").onchange = () => drawer(false);

$("#reset").onclick = clear;
form.onchange = search;
sort.onchange = search;
year.onchange = () => {
  picked.clear();
  persist();
  render();
};
document.addEventListener("input", (e) => {
  const t = e.target as HTMLTextAreaElement;
  if (t.dataset.note) {
    if (t.value) notes.set(t.dataset.note, t.value);
    else notes.delete(t.dataset.note);
    persist();
    if (!persistent) $("#feedback").textContent = "無法儲存，請先匯出設定。";
  }
});
document.addEventListener("change", (e) => {
  const t = e.target as HTMLInputElement;
  const id = t.dataset.pick;
  if (id) {
    if (t.checked && picked.size < 3) picked.add(id);
    else picked.delete(id);
    showComparison();
    $<HTMLDetailsElement>(".choose").open = true;
  }
});
document.addEventListener("click", (e) => {
  const b = (e.target as Element).closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.domain && catalog[d.domain]?.enabled) {
    if (d.domain === domain) return;
    const url = new URL(location.href);
    url.searchParams.set("domain", d.domain);
    if (d.domain !== domain) url.searchParams.delete("compare");
    location.assign(url);
    return;
  }
  if (b.closest("nav")) {
    go(b.id);
    return;
  }
  if (d.select) {
    saved.add(d.select);
    persist();
  }
  if (d.go) {
    go(d.go);
    return;
  }
  if ("more" in d) {
    document
      .querySelectorAll<HTMLElement>(".event[hidden]")
      .forEach((el) => (el.hidden = false));
    b.remove();
    return;
  }
  if ("home" in d) {
    go("explore");
    return;
  }
  if ("plan" in d) {
    go("list");
    return;
  }
  if ("clear" in d) clear();
  if (b.id === "addSeed") {
    applyTemplate(allRows, Number(year.value), domain, saved, false);
    onboarding = false;
    persist();
    render();
    $("#feedback").textContent = "已加入本學門預設精選，原有精選及備註已保留。";
    return;
  }
  if (b.id === "emptyList" || b.id === "resetList") {
    const restore = b.id === "resetList";
    if (
      !confirm(
        restore
          ? "將本年度「" +
              catalog[domain].name +
              "」精選恢復為預設？其他學門與備註會保留。"
          : "清空本年度所有學門的精選？原有備註會保留。",
      )
    )
      return;
    if (restore)
      applyTemplate(allRows, Number(year.value), domain, saved, true);
    else for (const r of selected()) saved.delete(r.id);
    onboarding = false;
    $("#feedback").textContent = "";
    persist();
    render();
    return;
  }
  if (d.compare) {
    picked.clear();
    picked.add(d.compare);
    go("analysis");
    return;
  }
  if (d.sibling) {
    const choice = $<HTMLSelectElement>("#other-" + d.sibling);
    if (choice.value) {
      if ("switch" in d) saved.delete(d.sibling);
      saved.add(choice.value);
      persist();
      render();
    }
    return;
  }
  const r = allRows.find((r) => r.id === (d.open || d.save));
  if ("close" in d) dialog.close();
  if (r && d.open) detail(r);
  if (r && d.save) {
    onboarding = false;
    if (saved.has(r.id)) saved.delete(r.id);
    else saved.add(r.id);
    persist();
    dialog.close();
    render();
  }
});
render();

void loadBoard(domain).then((extra) => {
  for (const y of extra)
    if (!years.includes(y)) {
      years.push(y);
      year.add(new Option(y + " 學年度", String(y)));
    }
  if (board || view === "home") render();
});
