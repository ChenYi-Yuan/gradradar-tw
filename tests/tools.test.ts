import { verification } from "../charts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFile } from "../events";
import { dataset, row, catalog, quickMatch, comparisonIds } from "../model";
import data from "../data/programs.json";
const rows = dataset.parse(data);
const a = rows[0];
test("簡章狀態必填且不可相互矛盾", () => {
  for (const is_verified of [undefined, true, "false"])
    assert.equal(
      row.safeParse({ ...a, demo: true, is_verified }).success,
      false,
    );
  assert.ok(
    row.safeParse({ ...a, insights: undefined, demo: false, is_verified: true })
      .success,
  );
});
test("快捷條件分別對應純書審、資安、軟韌與排除電子學", () => {
  const quick = catalog.eecs.quick!;
  for (const q of quick)
    assert.ok(
      rows.some((r) => quickMatch(r, q)) && rows.some((r) => !quickMatch(r, q)),
    );
  assert.ok(!quickMatch({ ...a, review: 60, oral: 40, written: 0 }, quick[0]));
  assert.ok(quickMatch({ ...a, category: "獨立資安類", tags: [] }, quick[1]));
  assert.ok(quickMatch({ ...a, tags: ["系統軟體"] }, quick[2]));
  assert.ok(!quickMatch({ ...a, subject_tags: ["電子學"] }, quick[3]));
});
test("比較連結只保留同年有效分組，限制三組且不重複", () => {
  const ids = rows.slice(0, 4).map((r) => r.id);
  const result = comparisonIds(
    [...rows, { ...a, year: 117, id: "other" }],
    ["missing", ids[0], "other", ...ids].join(","),
  );
  assert.deepEqual([...result.result], ids.slice(0, 3));
  assert.equal(result.year, 116);
});
test("行事曆使用全天日期，處理跨年、缺考、跳脫與中文折行", () => {
  const file = calendarFile(
    [
      {
        ...a,
        short: "校,名;甲\n乙",
        end: "2026-12-31",
        exam: null,
        interview: null,
      },
    ],
    new Date("2026-01-01T01:02:03Z"),
  );
  assert.ok(file.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  const text = file.replaceAll("\r\n ", "");
  assert.equal(text.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.ok(
    text.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"),
  );
  assert.ok(text.includes("DTSTAMP:20260101T010203Z"));
  assert.ok(text.includes("【範例展示】校\\,名\\;甲\\n乙"));
  assert.ok(text.endsWith("END:VCALENDAR\r\n"));
});

test("核對徽章以簡章狀態為準", () => {
  assert.match(
    verification({ ...a, is_verified: true, demo: false }),
    /已核對簡章/,
  );
  assert.match(
    verification({ ...a, is_verified: false, demo: true }),
    /範例展示/,
  );
});
