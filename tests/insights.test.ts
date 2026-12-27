import assert from "node:assert/strict";
import { test } from "node:test";
import { dataset, row } from "../model";
import { profile, analysis } from "../views";
import { searchUrl } from "../insights";
import data from "../examples/reviewed.json";
const all = dataset.parse(
  ["甲組", "乙組", "丙組"].map((track, i) => ({
    ...data[0],
    track,
    id: "example-" + i,
  })),
);
const sample = all.find((r) => r.insights);
test("手動整理的區塊與產業分布格式", () => {
  assert.ok(sample?.insights);
  const i = sample.insights;
  const ratio = i.career_track_ratio;
  for (const percent of [-1, 1, 99.9, 101]) {
    const values = [{ label: "自訂產業", percent }];
    assert.equal(
      row.safeParse({
        ...sample,
        insights: { ...i, career_track_ratio: { ...ratio, values } },
      }).success,
      false,
    );
  }
  assert.equal(
    row.safeParse({
      ...sample,
      insights: { ...i, lab_source: "javascript:alert(0)" },
    }).success,
    false,
  );
  assert.equal(
    row.safeParse({
      ...sample,
      demo: false,
      insights: { ...i, rating_basis: "example" },
    }).success,
    false,
  );
});
test("搜尋連結依學校、管道及特殊字元生成", () => {
  const url = new URL(
    searchUrl({
      short: "成大",
      department: "資訊工程學系",
      track: "AI & IC",
      channel: "甄試入學",
    }),
  );
  assert.equal(url.searchParams.get("query"), "成大資工 AI & IC 推甄");
  assert.equal(url.hostname, "www.dcard.tw");
});
test("詳情及三校比較共用來源與聲明，外校比例分開呈現", () => {
  const records = all.filter((r) => r.insights).slice(0, 3);
  const html = analysis(all, new Set(records.map((r) => r.id)));
  for (const r of records) {
    const content = profile(r);
    assert.ok(html.includes(content));
    assert.ok(content.includes("實際評分以當年度系所審查為準"));
    assert.ok(content.includes("資料分類參考 104 升學就業地圖與系所公開流向"));
    if (r.insights?.career_track_ratio?.scope === "external")
      assert.ok(content.includes("非本校數據"));
  }
});
test("所有欄位顯示為純文字，未收錄時仍可使用", () => {
  assert.ok(sample?.insights);
  assert.ok(
    !profile({
      ...sample,
      insights: { ...sample.insights, community_rumor_summary: "<img src=x>" },
    }).includes("<img"),
  );
  assert.ok(profile({ ...sample, insights: undefined }).includes("尚無"));
});

test("十校以外的分類也可安全顯示，缺值不補比例", () => {
  assert.ok(sample?.insights);
  const entry = {
    ...sample,
    insights: {
      ...sample.insights,
      rating_basis: "unknown",
      cross_background_friendly: null,
      career_track_ratio: null,
    },
  };
  const shown = profile(row.parse(entry));
  assert.ok(shown.includes("資料不足"));
  assert.ok(!shown.includes('class="segments"'));
  const custom = row.parse({
    ...sample,
    insights: {
      ...sample.insights,
      career_track_ratio: {
        scope: "program",
        population: "範例母體",
        source: "https://example.org/",
        values: [
          { label: "金融", percent: 63.8 },
          { label: "製造", percent: 36.2 },
        ],
      },
    },
  });
  assert.ok(profile(custom).includes("63.8%"));
});
