import type { CategoryDef, ChannelDef, RoleDef, StudioDesign } from "./types.js";
import { DesignError, parseDesign } from "./validate.js";

const COLS = ["kind", "category", "name", "type", "topic", "nsfw", "slowmode", "userLimit", "color", "hoist", "mentionable", "permissions", "overwrites"] as const;
type Row = Partial<Record<(typeof COLS)[number], string>>;

/** Quotes every cell and defuses spreadsheet formulas. */
const cell = (v = "") => `"${(/^[=+\-@']/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
const json = (v: unknown) => (v === undefined ? "" : JSON.stringify(v));

export function toCsv(d: StudioDesign): string {
  const rows: Row[] = [];
  for (const cat of d.categories) {
    const category = cat.name ?? "";
    rows.push({ kind: "category", category, overwrites: json(cat.overwrites) });
    for (const c of cat.channels) {
      rows.push({ kind: "channel", category, name: c.name, type: c.type, topic: c.topic ?? "", nsfw: String(c.nsfw ?? ""), slowmode: String(c.slowmode ?? ""), userLimit: String(c.userLimit ?? ""), overwrites: json(c.overwrites) });
    }
  }
  for (const r of d.roles) rows.push({ kind: "role", name: r.name, color: r.color, hoist: String(r.hoist), mentionable: String(r.mentionable), permissions: r.permissions.join("|") });
  return [COLS.join(","), ...rows.map((r) => COLS.map((c) => cell(r[c])).join(","))].join("\n");
}

function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], value = "", quoted = false;
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (src[i + 1] === '"') { value += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(value); value = ""; }
    else if (c === "\n") { row.push(value); rows.push(row); row = []; value = ""; }
    else value += c;
  }
  if (quoted) throw new DesignError("CSV: unclosed quote");
  if (value || row.length) rows.push([...row, value]);
  return rows.filter((r) => r.some((v) => v !== ""));
}

export function fromCsv(text: string, meta: Pick<StudioDesign, "id" | "name">): StudioDesign {
  const [head = [], ...body] = parseRows(text);
  const missing = ["kind", "name"].filter((c) => !head.includes(c));
  if (missing.length) throw new DesignError(`CSV: missing columns ${missing.join(", ")}`);
  const categories = new Map<string, CategoryDef>();
  const roles: unknown[] = [];
  const flag = (v?: string) => (v ? (v.toLowerCase() === "true" ? true : v.toLowerCase() === "false" ? false : v) : undefined);
  const num = (v?: string) => (v ? Number(v) : undefined);
  const parseJson = (v?: string): unknown => {
    if (!v) return undefined;
    try { return JSON.parse(v); } catch { throw new DesignError("CSV: overwrites column is not valid JSON"); }
  };
  for (const values of body) {
    const r = Object.fromEntries(head.map((h, i) => [h, (values[i] ?? "").replace(/^'(?=[=+\-@'])/, "")])) as Row;
    if (r.kind === "role") {
      roles.push({ name: r.name, color: r.color, hoist: flag(r.hoist) ?? false, mentionable: flag(r.mentionable) ?? false, permissions: r.permissions ? r.permissions.split("|") : [] } as RoleDef);
      continue;
    }
    if (r.kind !== "category" && r.kind !== "channel") throw new DesignError(`CSV: unknown kind "${r.kind ?? ""}"`);
    const key = r.category ?? "";
    const cat = categories.get(key) ?? { name: key || null, channels: [] };
    categories.set(key, cat);
    if (r.kind === "category") cat.overwrites = parseJson(r.overwrites) as CategoryDef["overwrites"];
    else cat.channels.push({ name: r.name, type: r.type, topic: r.topic || undefined, nsfw: flag(r.nsfw), slowmode: num(r.slowmode), userLimit: num(r.userLimit), overwrites: parseJson(r.overwrites) } as ChannelDef);
  }
  const kind = categories.size && roles.length ? "server" : roles.length ? "roles" : "channels";
  return parseDesign({ schema: 1, kind, ...meta, categories: [...categories.values()], roles });
}
