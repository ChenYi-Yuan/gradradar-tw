import { test } from "node:test";
import assert from "node:assert/strict";
import { today, timeline } from "../views";
import { dataset, agenda } from "../model";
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
