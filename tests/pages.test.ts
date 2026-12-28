import { test } from "node:test";
import assert from "node:assert/strict";
import { today, timeline, overview } from "../views";
import {
  sharedSelection,
  applyTemplate,
  domainView,
  catalog,
  dataset,
  agenda,
  tiers,
} from "../model";
import { settings } from "../settings";
import data from "../data/programs.json";
const rows = dataset.parse(data);
test("台灣跨日倒數", () => {
  const now = today(new Date("2026-12-31T16:30:00Z"));
  assert.equal(now, "2027-01-01");
  assert.equal(timeline([{ ...rows[0], exam: "2027-01-01" }], now)[0].left, 0);
});
test("共卷不重複警示，但同日不同考試仍需警示", () => {
  const pair = [
    { ...rows[0], session: "a" },
    { ...rows[0], id: "second", session: "a" },
  ];
  assert.equal(agenda(pair)[0].conflict, false);
  assert.ok(agenda([...pair, { ...rows[0], id: "third" }])[0].conflict);
});
test("備份支援清空、舊版與備註", () => {
  const empty = { version: 1, year: 116, ids: [] };
  assert.deepEqual(settings.parse(empty).ids, []);
  assert.ok(
    settings.safeParse({ ...empty, notes: { abc: "確認報名" } }).success,
  );
});

test("二十校分五梯隊，主流十校預設保持不變", () => {
  const current = rows.filter((r) => r.year === 116 && r.domain === "eecs");
  for (const tier of tiers)
    assert.equal(
      new Set(current.filter((r) => r.tier === tier).map((r) => r.school)).size,
      4,
    );
  assert.ok(current.every((r) => r.tier && r.insights?.dcard_search_url));
  assert.deepEqual(
    current
      .filter((r) => r.seed)
      .map((r) => r.short)
      .sort(),
    "臺大 清大 陽明交大 成大 中央 中山 中興 中正 臺科大 北科大"
      .split(" ")
      .sort(),
  );
});
test("同組合併、跨年週日與撞期去重", () => {
  const pair = ["2027-01-03", "2027-01-04"].map((end, i) => ({
    ...rows[0],
    end,
    id: String(i),
    interview: "2027-02-06",
    exam: "2027-02-05",
  }));
  assert.deepEqual(overview(pair, pair, "2026-12-28"), {
    schools: 1,
    groups: 1,
    closing: 1,
    conflicts: 2,
    affected: 2,
  });
  assert.equal(overview(pair, [], "2027-01-03").closing, 1);
});

test("理工二十校、已核對來源與學門專屬標籤", () => {
  const eng = domainView(rows, "engineering");
  assert.equal(new Set(eng.rows.map((r) => r.school)).size, 20);
  assert.equal(eng.rows.filter((r) => r.is_verified).length, 16);
  assert.ok(
    eng.rows.every(
      (r) =>
        r.insights?.dcard_search_url &&
        r.insights.top_job_roles.length &&
        (!r.is_verified ||
          (r.admission_note && r.source.includes("#page=") && !r.stats)),
    ),
  );
  for (const s of catalog.engineering.subjects)
    assert.ok(
      eng.rows.some((r) => r.subject_tags.includes(s)),
      s,
    );
  for (const t of catalog.engineering.tags)
    assert.ok(
      eng.rows.some((r) => r.tags.includes(t)),
      t,
    );
  assert.ok(!domainView(rows, "eecs").subjects.includes("熱力學"));
  assert.ok(!eng.subjects.includes("作業系統"));
});
test("跨學門精選共用，恢復單一學門範本不更動另一學門", () => {
  const ids = new Set(["116-1", "116-eng-ntu-0"]);
  const picked = sharedSelection(rows, 116, ids);
  assert.equal(picked.length, 2);
  assert.ok(agenda(picked).some((day) => day.conflict));
  assert.equal(sharedSelection(rows, 117, ids).length, 0);
  applyTemplate(rows, 116, "engineering", ids, false);
  assert.equal(ids.size, 11);
  ids.add("116-eng-ntust-0310");
  applyTemplate(rows, 116, "engineering", ids, true);
  assert.ok(ids.has("116-1") && !ids.has("116-eng-ntust-0310"));
  applyTemplate(rows, 116, "eecs", ids, true);
  assert.equal(ids.size, 20);
});

test("116 學年度已核對分組附官方分則，聯招名額與場次不拆算", () => {
  const verified = rows.filter((r) => r.year === 116 && r.is_verified);
  assert.equal(verified.length, 33);
  for (const r of verified) {
    assert.match(new URL(r.source).hostname, /\.edu\.tw$/);
    assert.match(r.source, /#page=\d+$/);
    assert.ok(
      !r.demo && r.admission_note && !r.stats && !r.labs && !r.history.length,
    );
  }
  const joint = verified.filter((r) => r.session === "116-nycu-810");
  assert.deepEqual(
    joint.map((r) => r.seats),
    [54, 16],
  );
  assert.ok(joint.every((r) => r.combined_quota));
  assert.ok(!agenda(joint).some((day) => day.conflict));
  assert.equal(verified.find((r) => r.id === "116-27")?.result, "2027-03-18");
  assert.equal(
    verified.find((r) => r.id === "116-eng-ntnu-5")?.result,
    "2027-02-25",
  );
});
