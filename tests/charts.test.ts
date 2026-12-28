import { test } from "node:test";
import assert from "node:assert/strict";
import { dataset } from "../model";
import {
  scheduleBadge,
  closing,
  calendar,
  bullet,
  ring,
  score,
  milestones,
} from "../charts";
import records from "./fixtures.json";
const rows = dataset.parse(records);
test("截止警告涵蓋今天至三天後，不含逾期", () => {
  const now = "2026-12-28";
  assert.deepEqual(
    ["2026-12-27", now, "2026-12-31", "2027-01-01"].map((x) => closing(x, now)),
    [false, true, true, false],
  );
});
test("配分及事件日期圖示", () => {
  assert.match(score(rows[0]), /筆試 80%/);
  assert.match(calendar(rows.slice(0, 2)), /撞期/);
  assert.match(milestones(rows, "2026-12-02"), /考試報名期/);
  assert.match(
    ring({ ...rows[0], labs: [{ tag: "系統軟體", count: 3 }] }),
    /100%/,
  );
});
test("公告只比對相同年度來源與分組", () => {
  assert.match(bullet("nsysu-116-review", "資工碩甲組", 22), /reached/);
  assert.match(bullet("nsysu-116-review", "資工碩乙組", 3), /尚差 2 名/);
  assert.match(bullet("nsysu-116-exam", "資工碩甲組", 22), /無同組/);
});

test("預估時程只標示範例，正式簡章不加展示說明", () => {
  const sample = { ...rows[0], demo: true };
  const official = { ...sample, demo: false };
  assert.match(scheduleBadge(sample), /預估時程/);
  assert.equal(scheduleBadge(official), "");
  assert.match(
    milestones([sample], "2026-12-02"),
    /彙整已收錄分組之關鍵時程（含預估模擬排程）/,
  );
  assert.doesNotMatch(milestones([official], "2026-12-02"), /模擬/);
});
