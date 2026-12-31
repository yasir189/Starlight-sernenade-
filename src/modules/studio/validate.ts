import { PermissionFlagsBits } from "discord.js";
import { CHANNEL_TYPES, type CategoryDef, type ChannelDef, type DesignKind, type OverwriteDef, type RoleDef, type StudioChannelType, type StudioDesign } from "./types.js";

export class DesignError extends Error {}

type Obj = Record<string, unknown>;
const fail = (path: string, why: string): never => { throw new DesignError(`${path}: ${why}`); };

function obj(v: unknown, path: string): Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : fail(path, "expected an object");
}
function list(v: unknown, path: string, max: number): unknown[] {
  if (!Array.isArray(v)) return fail(path, "expected a list");
  return v.length <= max ? v : fail(path, `more than ${max} items`);
}
function str(v: unknown, path: string, max: number, min = 1): string {
  if (typeof v !== "string") return fail(path, "expected text");
  const s = v.trim();
  return s.length >= min && s.length <= max ? s : fail(path, `length must be ${min}-${max}`);
}
function bool(v: unknown, path: string): boolean {
  return typeof v === "boolean" ? v : fail(path, "expected true or false");
}
function int(v: unknown, path: string, max: number): number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : fail(path, `expected a whole number 0-${max}`);
}
function hex(v: unknown, path: string): string {
  const s = str(v, path, 7);
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : fail(path, "expected #RRGGBB");
}
function perms(v: unknown, path: string): string[] {
  return list(v, path, 64).map((p) =>
    typeof p === "string" && Object.hasOwn(PermissionFlagsBits, p) ? p : fail(path, `unknown permission ${String(p)}`));
}
function overwrites(v: unknown, path: string): OverwriteDef[] {
  return list(v, path, 50).map((raw, i) => {
    const o = obj(raw, `${path}[${i}]`);
    return { role: str(o.role, `${path}[${i}].role`, 100), allow: perms(o.allow ?? [], `${path}[${i}].allow`), deny: perms(o.deny ?? [], `${path}[${i}].deny`) };
  });
}
function channel(raw: unknown, path: string): ChannelDef {
  const o = obj(raw, path);
  const type = o.type as StudioChannelType;
  if (!CHANNEL_TYPES.includes(type)) fail(`${path}.type`, `use one of ${CHANNEL_TYPES.join(", ")}`);
  const c: ChannelDef = { name: str(o.name, `${path}.name`, 100), type };
  if (o.topic !== undefined) c.topic = str(o.topic, `${path}.topic`, 1024, 0);
  if (o.nsfw !== undefined) c.nsfw = bool(o.nsfw, `${path}.nsfw`);
  if (o.slowmode !== undefined) c.slowmode = int(o.slowmode, `${path}.slowmode`, 21600);
  if (o.userLimit !== undefined) c.userLimit = int(o.userLimit, `${path}.userLimit`, 99);
  if (o.overwrites !== undefined) c.overwrites = overwrites(o.overwrites, `${path}.overwrites`);
  return c;
}
function category(raw: unknown, path: string): CategoryDef {
  const o = obj(raw, path);
  const c: CategoryDef = {
    name: o.name === null ? null : str(o.name, `${path}.name`, 100),
    channels: list(o.channels, `${path}.channels`, o.name === null ? 500 : 50).map((x, i) => channel(x, `${path}.channels[${i}]`)),
  };
  if (o.overwrites !== undefined) c.overwrites = overwrites(o.overwrites, `${path}.overwrites`);
  return c;
}
function role(raw: unknown, path: string): RoleDef {
  const o = obj(raw, path);
  const name = str(o.name, `${path}.name`, 100);
  if (name === "@everyone" || name === "@here") fail(path, "reserved role name");
  return { name, color: hex(o.color, `${path}.color`), hoist: bool(o.hoist, `${path}.hoist`), mentionable: bool(o.mentionable, `${path}.mentionable`), permissions: perms(o.permissions, `${path}.permissions`) };
}

export function parseDesign(input: unknown): StudioDesign {
  const o = obj(input, "design");
  if (o.schema !== 1) fail("schema", "must be 1");
  const kind = o.kind as DesignKind;
  if (!["server", "channels", "roles"].includes(kind)) fail("kind", "use server, channels or roles");
  const id = str(o.id, "id", 60);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail("id", "use lowercase letters, digits and hyphens");
  const design: StudioDesign = {
    schema: 1, kind, id,
    name: str(o.name, "name", 80), vibe: str(o.vibe ?? "", "vibe", 90, 0), accent: hex(o.accent ?? "#5B4B8A", "accent"),
    categories: list(o.categories ?? [], "categories", 50).map((x, i) => category(x, `categories[${i}]`)),
    roles: list(o.roles ?? [], "roles", 249).map((x, i) => role(x, `roles[${i}]`)),
  };
  if (kind !== "roles" && design.categories.length === 0) fail("categories", "empty");
  if (kind === "roles" && design.roles.length === 0) fail("roles", "empty");
  return design;
}
