import { z } from "zod";
const source = z.url({
  protocol: /^https$/,
  hostname: /^[a-z0-9.-]+\.edu\.tw$/i,
});
const update = z.strictObject({
  changed_at: z.iso.datetime().optional(),
  group: z.string().trim().min(1),
  source,
  kind: z.enum(["rank", "stage"]),
  value: z.int().positive().max(9999),
});
export const updates = z
  .array(update)
  .min(1)
  .refine((a) => new Set(a.map((x) => x.group)).size === a.length);
const time = z.iso.datetime();
const base = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  domain: z.string().min(1),
  year: z.int().positive().max(999),
  school: z.string().min(1),
  channel: z.string().min(1),
  index: source,
  last_checked_at: time,
});
const success = base.extend({
  status: z.literal("ok"),
  last_success_at: time,
  items: updates,
});
const failure = base.extend({
  status: z.literal("error"),
  last_success_at: time.nullable(),
  items: z.array(update),
});
export const statuses = z
  .array(z.discriminatedUnion("status", [success, failure]))
  .refine(
    (a) =>
      new Set(a.map((x) => x.id)).size === a.length &&
      a.every(
        (x) =>
          !!x.last_success_at === !!x.items.length &&
          (!x.last_success_at ||
            Date.parse(x.last_success_at) <= Date.parse(x.last_checked_at)),
      ),
    "公告來源或時間不一致",
  );
export type Status = z.infer<typeof statuses>[number];
export type Progress = z.infer<typeof update>;
