import { ChannelType, OverwriteType, type Guild, type NonThreadGuildBasedChannel } from "discord.js";
import type { CategoryDef, ChannelDef, DesignKind, OverwriteDef, StudioChannelType, StudioDesign } from "./types.js";
import { parseDesign } from "./validate.js";

const TYPE_NAMES: Partial<Record<ChannelType, StudioChannelType>> = {
  [ChannelType.GuildText]: "text", [ChannelType.GuildVoice]: "voice", [ChannelType.GuildAnnouncement]: "announcement",
  [ChannelType.GuildStageVoice]: "stage", [ChannelType.GuildForum]: "forum",
};

/** Member-specific overwrites are left out: they do not transfer between servers. */
function overwritesOf(c: NonThreadGuildBasedChannel): OverwriteDef[] | undefined {
  const out: OverwriteDef[] = [];
  for (const o of c.permissionOverwrites.cache.values()) {
    if (o.type !== OverwriteType.Role) continue;
    const role = c.guild.roles.cache.get(o.id);
    if (!role || role.managed) continue;
    out.push({ role: role.id === c.guild.id ? "@everyone" : role.name, allow: o.allow.toArray(), deny: o.deny.toArray() });
  }
  return out.length ? out : undefined;
}

export async function captureGuild(guild: Guild, kind: DesignKind, id: string): Promise<StudioDesign> {
  await guild.roles.fetch();
  const all = [...(await guild.channels.fetch()).values()].filter((c): c is NonThreadGuildBasedChannel => c !== null)
    .sort((a, b) => a.rawPosition - b.rawPosition);
  const channelsUnder = (parentId: string | null): ChannelDef[] => all.flatMap((c) => {
    const type = TYPE_NAMES[c.type];
    if (!type || c.parentId !== parentId) return [];
    const def: ChannelDef = { name: c.name, type, overwrites: overwritesOf(c) };
    if ("topic" in c && c.topic) def.topic = c.topic.slice(0, 1024);
    if ("nsfw" in c && c.nsfw) def.nsfw = true;
    if ("rateLimitPerUser" in c && c.rateLimitPerUser) def.slowmode = c.rateLimitPerUser;
    if (c.type === ChannelType.GuildVoice && c.userLimit) def.userLimit = c.userLimit;
    return [def];
  });
  const categories: CategoryDef[] = [];
  const loose = channelsUnder(null);
  if (loose.length) categories.push({ name: null, channels: loose });
  for (const c of all) if (c.type === ChannelType.GuildCategory) categories.push({ name: c.name, overwrites: overwritesOf(c), channels: channelsUnder(c.id) });

  const roles = [...guild.roles.cache.values()].filter((r) => r.id !== guild.id && !r.managed)
    .sort((a, b) => b.comparePositionTo(a))
    .map((r) => ({ name: r.name, color: r.hexColor, hoist: r.hoist, mentionable: r.mentionable, permissions: r.permissions.toArray() }));

  return parseDesign({ schema: 1, kind, id, name: guild.name.slice(0, 80), vibe: "exported", accent: "#5B4B8A",
    categories: kind === "roles" ? [] : categories, roles: kind === "channels" ? [] : roles });
}
