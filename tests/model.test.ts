import { test } from "node:test";
import assert from "node:assert/strict";
import data from "./fixtures.json";
import { dataset, row, matches, agenda, catalog } from "../model";
const rows = dataset.parse(data);
const { subjects, presets } = catalog.eecs;
const a = rows[0];
test("資料完整且不接受重複組合", () => {
  assert.ok(rows.length >= 15);
  assert.ok(!dataset.safeParse([a, { ...a, id: "other" }]).success);
});
test("拒絕錯誤日期與配分", () => {
  for (const p of [
    { exam: "2027-02-29" },
    { written: 99 },
    { exam: null },
    { end: a.result },
  ])
    assert.ok(!row.safeParse({ ...a, ...p }).success);
});
test("六科聯集與排除條件", () => {
  assert.ok(matches(a, ["系統軟體"], [], [], [presets[0].label]));
  assert.ok(matches(rows[5], [], [], [], [presets[0].label]));
  assert.ok(!matches(rows[4], [], [], [subjects[5]], []));
  assert.ok(!matches(a, [], [subjects[0]], [], []));
});
test("同日跨組筆面試與單組排除", () => {
  assert.ok(agenda([a, { ...rows[8], interview: a.exam }])[0].conflict);
  assert.ok(!agenda([{ ...a, interview: a.exam }])[0].conflict);
  assert.equal(agenda([rows[5]]).length, 0);
});
