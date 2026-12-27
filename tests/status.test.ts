import { test } from "node:test";
import assert from "node:assert/strict";
import { refresh } from "../scripts/engine";
import { nsysu } from "../scripts/adapters/nsysu";
import { nycu } from "../scripts/adapters/nycu";
import { statuses } from "../status";
import { catalog, row } from "../model";
import data from "./fixtures.json";
const a = nsysu(116, "甄試入學"),
  b = nycu(116, "甄試入學");
const time = "2026-12-01T04:30:00.000Z",
  later = "2026-12-01T09:30:00.000Z";
const heading = "116學年度碩士班甄試入學備取生遞補作業";
const mock = async (url: string) =>
  url === a.index
    ? '<a href="/notice">' + heading + "</a>"
    : url === b.index
      ? '<a href="/announcements/detail/10">116學年度陽明交通大學碩士班甄試入學 資訊工程學系各所組第10階段備取生名單</a>'
      : heading + " 資工碩甲組備取生第16~20名 資安碩備取生第6名";
test("分組名次與公告階段分開解析", async () => {
  const entries = await refresh([], [a, b], mock, time);
  assert.deepEqual(
    entries.map((r) => r.items.map((p) => [p.kind, p.value])),
    [
      [
        ["rank", 20],
        ["rank", 6],
      ],
      [["stage", 10]],
    ],
  );
  for (const value of [-1, null, 0, 1.5]) {
    const bad = structuredClone(entries);
    Object.assign(bad[0].items[0], { value });
    assert.equal(statuses.safeParse(bad).success, false);
  }
});
test("逾時保留前次成功值，其他校照常更新，錯頁不清空", async () => {
  const old = await refresh([], [a, b], mock, time);
  for (const response of [
    async () => {
      throw Error("逾時");
    },
    async () => "<html></html>",
    async (u: string) => (await mock(u)).replace("16~20", "2"),
  ]) {
    const next = await refresh(
      old,
      [a, b],
      async (u) => (u === b.index ? mock(u) : response(u)),
      later,
    );
    assert.deepEqual(next[0], {
      ...old[0],
      status: "error",
      last_checked_at: later,
    });
    assert.equal(next[1].last_success_at, later);
  }
});
test("初次失敗不產生虛構排名", async () => {
  const [s] = await refresh([], [a], async () => "", time);
  assert.deepEqual(s.items, []);
  assert.equal(s.last_success_at, null);
});
test("標籤依所屬領域驗證", () => {
  const original = catalog.management;
  try {
    catalog.management = {
      ...original,
      categories: ["財金"],
      subjects: ["統計"],
      tags: ["投資"],
    };
    const record = {
      ...data[0],
      domain: "management",
      category: "財金",
      subject_tags: ["統計"],
      tags: ["投資"],
    };
    assert.ok(row.safeParse(record).success);
    assert.ok(!row.safeParse({ ...record, domain: "eecs" }).success);
  } finally {
    catalog.management = original;
  }
});
