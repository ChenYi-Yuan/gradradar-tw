import type { Track } from "./model";
const escapeText = (s: string) =>
  s
    .replaceAll("\\", "\\\\")
    .replace(/\r\n|[\r\n]/g, "\\n")
    .replace(/[,;]/g, "\\$&");
const encoder = new TextEncoder();
// 每行最多 75 個位元組，續行開頭的空白也要計入。
function fold(s: string) {
  let line = "",
    size = 0;
  for (const char of s) {
    const length = encoder.encode(char).length;
    if (size + length > 75) {
      line += "\r\n ";
      size = 1;
    }
    line += char;
    size += length;
  }
  return line;
}
export function calendarFile(rows: Track[], now = new Date()) {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GradRadar TW//Admissions//ZH-TW",
    "CALSCALE:GREGORIAN",
  ];
  for (const r of rows) {
    for (const [key, title] of [
      ["end", "報名截止"],
      ["exam", "筆試"],
      ["interview", "面試"],
      ["result", "放榜"],
    ] as const) {
      const day = r[key];
      if (!day) continue;
      const tomorrow = new Date(Date.parse(day) + 86400000)
        .toISOString()
        .slice(0, 10);
      const label =
        (r.is_verified ? "" : "【範例展示】") +
        [r.short, r.department, r.track, r.channel, title].join(" ");
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + r.id + "-" + key + "@gradradar.tw",
        "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + day.replaceAll("-", ""),
        "DTEND;VALUE=DATE:" + tomorrow.replaceAll("-", ""),
        "SUMMARY:" + escapeText(label),
        "DESCRIPTION:" +
          escapeText(
            r.year +
              " 學年度 · " +
              (r.is_verified
                ? "實際時間請核對校方公告"
                : "範例日期僅供展示，請勿作為報考依據") +
              "\n" +
              r.source,
          ),
        "END:VEVENT",
      );
    }
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
