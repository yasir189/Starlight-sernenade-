import { ChannelType, OverwriteType, PermissionFlagsBits, PermissionsBitField, type CategoryChannel, type Guild, type OverwriteResolvable, type PermissionsString, type Role } from "discord.js";
import type { ChannelDef, OverwriteDef, RoleDef, StudioChannelType, StudioDesign } from "./types.js";

export interface Receipt { created: string[]; skipped: string[]; failed: string[]; notes: string[] }
export interface DeployInput { guild: Guild; channels: StudioDesign; roles: StudioDesign; perms: boolean; invoker: Readonly<PermissionsBitField>; reason: string }

const textLike = new Set<StudioChannelType>(["text", "announcement", "forum"]);
export const normalize = (name: string, type?: StudioChannelType) => {
  const n = name.trim().toLowerCase();
  return type && textLike.has(type) ? n.replace(/\s+/g, "-") : n;
};
const why = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 120);

function resolveType(guild: Guild, type: StudioChannelType) {
  const community = guild.features.includes("COMMUNITY");
  switch (type) {
    case "voice": return ChannelType.GuildVoice;
    case "announcement": return community ? ChannelType.GuildAnnouncement : ChannelType.GuildText;
    case "stage": return community ? ChannelType.GuildStageVoice : ChannelType.GuildVoice;
    case "forum": return community ? ChannelType.GuildForum : ChannelType.GuildText;
    default: return ChannelType.GuildText;
  }
}

/** What a deploy would do right now. Used for the preview and re-checked before deploying. */
export async function preflight({ guild, channels, roles, perms }: DeployInput) {
  await guild.roles.fetch();
  await guild.channels.fetch();
  const me = await guild.members.fetchMe();
  const blockers: string[] = [], warnings: string[] = [];
  let newChannels = 0, newCategories = 0, skips = 0;

  if (!me.permissions.has(PermissionFlagsBits.ManageChannels)) blockers.push("I need Manage Channels.");
  if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) blockers.push("I need Manage Roles.");

  const have = new Set(guild.roles.cache.map((r) => normalize(r.name)));
  const newRoles = roles.roles.filter((r) => {
    const k = normalize(r.name);
    if (have.has(k)) { skips++; return false; }
    have.add(k);
    return true;
  }).length;

  for (const cat of channels.categories) {
    const parent = cat.name === null ? null : guild.channels.cache.find((c) => c.type === ChannelType.GuildCategory && normalize(c.name) === normalize(cat.name!));
    if (cat.name !== null && !parent) newCategories++;
    const inside = parent === undefined ? [] : [...guild.channels.cache.filter((c) => c.parentId === (parent?.id ?? null) && c.type !== ChannelType.GuildCategory && !c.isThread()).values()];
    const seen = new Set(inside.map((c) => c.name.toLowerCase()));
    let added = 0;
    for (const c of cat.channels) {
      const k = normalize(c.name, c.type);
      if (seen.has(k)) skips++;
      else { seen.add(k); added++; }
    }
    newChannels += added;
    if (cat.name !== null && inside.length + added > 50) blockers.push(`"${cat.name}" would exceed 50 channels.`);
  }

  if (guild.channels.cache.filter((c) => !c.isThread()).size + newChannels + newCategories > 500) blockers.push("Server channel limit (500) would be exceeded.");
  if (guild.roles.cache.size + newRoles > 250) blockers.push("Server role limit (250) would be exceeded.");

  const usesPrivacy = channels.categories.some((c) => [c, ...c.channels].some((x) => x.overwrites?.length));
  if (!perms && usesPrivacy) warnings.push("Design Perms is OFF: private areas in this design will be visible to everyone.");
  if (channels.categories.some((c) => c.channels.some((x) => ["announcement", "stage", "forum"].includes(x.type))) && !guild.features.includes("COMMUNITY"))
    warnings.push("Not a Community server: announcement/forum become text, stage becomes voice.");
  if (perms && roles.roles.some((r) => r.permissions.includes("Administrator"))) warnings.push("Administrator is never granted by Studio.");
  if (perms) {
    const known = new Set([...have, "@everyone"]);
    const missing = new Set(channels.categories.flatMap((c) => [c, ...c.channels]).flatMap((x) => x.overwrites ?? [])
      .map((o) => o.role).filter((n) => !known.has(normalize(n))));
    if (missing.size) warnings.push(`Missing roles: ${[...missing].join(", ")}. Channels that need them will not be created.`);
  }
  warnings.push("New roles sit at the bottom of the list; existing roles are not moved.");
  return { newRoles, newCategories, newChannels, skips, blockers, warnings };
}

/** Grant only what both the bot and the invoking member already hold. */
function grantable(def: RoleDef, bot: Readonly<PermissionsBitField>, invoker: Readonly<PermissionsBitField>, notes: string[]) {
  const ok: PermissionsString[] = [], dropped: string[] = [];
  for (const p of def.permissions as PermissionsString[]) {
    if (p !== "Administrator" && bot.has(p) && invoker.has(p)) ok.push(p);
    else dropped.push(p);
  }
  if (dropped.length) notes.push(`${def.name}: not granted ${dropped.join(", ")}`);
  return ok;
}

export async function deploy(input: DeployInput, progress: (done: string) => Promise<void>): Promise<Receipt> {
  const { guild, channels, roles, perms, invoker, reason } = input;
  const check = await preflight(input);
  const receipt: Receipt = { created: [], skipped: [], failed: [], notes: [] };
  if (check.blockers.length) { receipt.failed.push(...check.blockers); return receipt; }
  const me = await guild.members.fetchMe();

  const byName = new Map<string, Role>(guild.roles.cache.map((r) => [normalize(r.name), r]));
  // Highest first: Discord inserts each new role at the bottom.
  for (const def of [...roles.roles].reverse()) {
    const label = `role ${def.name}`;
    if (byName.has(normalize(def.name))) { receipt.skipped.push(`${label} (exists)`); continue; }
    try {
      const role = await guild.roles.create({ name: def.name, color: /^#[0-9a-fA-F]{6}$/.test(String(def.color ?? "")) ? (def.color as `#${string}`) : "#99AAB5", hoist: def.hoist, mentionable: def.mentionable,
        permissions: perms ? grantable(def, me.permissions, invoker, receipt.notes) : [], reason });
      byName.set(normalize(def.name), role);
      receipt.created.push(label);
    } catch (e) { receipt.failed.push(`${label}: ${why(e)}`); }
  }
  await progress("Roles done. Building channels…");

  /** Fails closed: if any rule cannot be applied, the channel is not created. */
  function overwritesFor(defs: OverwriteDef[] | undefined, parent: CategoryChannel | undefined): OverwriteResolvable[] | undefined {
    if (!perms || !defs?.length) return undefined; // inherit from the category
    const map = new Map<string, { allow: bigint; deny: bigint; type: OverwriteType }>();
    for (const o of parent?.permissionOverwrites.cache.values() ?? []) map.set(o.id, { allow: o.allow.bitfield, deny: o.deny.bitfield, type: o.type });
    let hides = false;
    for (const d of defs) {
      const id = d.role === "@everyone" ? guild.id : byName.get(normalize(d.role))?.id;
      if (!id) throw new Error(`role "${d.role}" not found, so privacy cannot be applied`);
      const allow = PermissionsBitField.resolve(d.allow as PermissionsString[]);
      const deny = PermissionsBitField.resolve(d.deny as PermissionsString[]);
      if (!me.permissions.has(allow | deny)) throw new Error(`I lack a permission used in the rules for ${d.role}`);
      if (allow & PermissionFlagsBits.Administrator) throw new Error("Administrator cannot be used in channel rules");
      const prev = map.get(id);
      map.set(id, { allow: ((prev?.allow ?? 0n) & ~deny) | allow, deny: ((prev?.deny ?? 0n) & ~allow) | deny, type: OverwriteType.Role });
      if (deny & PermissionFlagsBits.ViewChannel) hides = true;
    }
    if (hides) map.set(me.id, { allow: PermissionFlagsBits.ViewChannel, deny: 0n, type: OverwriteType.Member });
    return [...map].map(([id, v]) => ({ id, ...v }));
  }

  async function createChannel(def: ChannelDef, parent: CategoryChannel | undefined) {
    const type = resolveType(guild, def.type);
    const isVoice = type === ChannelType.GuildVoice || type === ChannelType.GuildStageVoice;
    if (type === ChannelType.GuildText && def.type !== "text") receipt.notes.push(`${def.name}: ${def.type} created as text`);
    if (type === ChannelType.GuildVoice && def.type === "stage") receipt.notes.push(`${def.name}: stage created as voice`);
    await guild.channels.create({ name: def.name, type, parent: parent?.id, nsfw: def.nsfw, reason,
      topic: isVoice ? undefined : def.topic,
      rateLimitPerUser: def.slowmode,
      userLimit: type === ChannelType.GuildVoice ? def.userLimit : undefined,
      permissionOverwrites: overwritesFor(def.overwrites, parent) });
  }

  for (const cat of channels.categories) {
    let parent: CategoryChannel | undefined;
    if (cat.name !== null) {
      parent = guild.channels.cache.find((c): c is CategoryChannel => c.type === ChannelType.GuildCategory && normalize(c.name) === normalize(cat.name!));
      if (parent) receipt.skipped.push(`category ${cat.name} (exists, adding inside)`);
      else {
        try {
          parent = await guild.channels.create({ name: cat.name, type: ChannelType.GuildCategory, permissionOverwrites: overwritesFor(cat.overwrites, undefined), reason });
          receipt.created.push(`category ${cat.name}`);
        } catch (e) {
          receipt.failed.push(`category ${cat.name} and its ${cat.channels.length} channels: ${why(e)}`);
          continue;
        }
      }
    }
    const existing = new Set(guild.channels.cache.filter((c) => c.parentId === (parent?.id ?? null) && c.type !== ChannelType.GuildCategory && !c.isThread()).map((c) => c.name.toLowerCase()));
    for (const def of cat.channels) {
      const key = normalize(def.name, def.type);
      if (existing.has(key)) { receipt.skipped.push(`#${def.name} (exists)`); continue; }
      try {
        await createChannel(def, parent);
        existing.add(key);
        receipt.created.push(`#${def.name}`);
      } catch (e) { receipt.failed.push(`#${def.name}: ${why(e)}`); }
    }
    await progress(`Finished ${cat.name ?? "uncategorised channels"}…`);
  }
  return receipt;
}
