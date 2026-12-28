import {
  MessageFlags,
  AttachmentBuilder,
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { Command } from "../../../types/Command.js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type BackupOverwrite = {
  id: string;
  type: number;
  allow: string;
  deny: string;
  name?: string;
};

type BackupChannel = {
  id: string;
  name: string;
  type: number;
  position: number;
  parentId: string | null;
  topic?: string | null;
  nsfw?: boolean;
  rateLimitPerUser?: number;
  bitrate?: number;
  userLimit?: number;
  rtcRegion?: string | null;
  videoQualityMode?: number | null;
  defaultAutoArchiveDuration?: number | null;
  defaultThreadRateLimitPerUser?: number | null;
  overwrites: BackupOverwrite[];
};

type ChannelBackup = {
  format: "starlight-channel-backup";
  version: 1;
  createdAt: string;
  sourceGuild: { id: string; name: string };
  channels: BackupChannel[];
};

const supportedTypes = new Set<number>([
  ChannelType.GuildCategory,
  ChannelType.GuildText,
  ChannelType.GuildAnnouncement,
  ChannelType.GuildVoice,
  ChannelType.GuildStageVoice,
  ChannelType.GuildForum,
]);

function replyText(ctx: Parameters<Command["execute"]>[0], content: string) {
  if (ctx.interaction) return ctx.interaction.reply({ content, flags: MessageFlags.Ephemeral });
  return ctx.message?.reply(content);
}

function getAction(ctx: Parameters<Command["execute"]>[0]) {
  return ctx.interaction?.options.getString("action") ?? ctx.args[0]?.toLowerCase();
}

function getAttachment(ctx: Parameters<Command["execute"]>[0]) {
  return ctx.interaction?.options.getAttachment("file")
    ?? ctx.message?.attachments.find(a => a.name?.toLowerCase().endsWith(".json"));
}

async function buildBackup(guild: NonNullable<Parameters<Command["execute"]>[0]["interaction"]>["guild"]) {
  if (!guild) throw new Error("Guild unavailable");
  await guild.channels.fetch();
  const channels = [...guild.channels.cache.values()]
    .filter(channel => supportedTypes.has(channel.type))
    .sort((a, b) => {
      const ap = a.parentId ?? "";
      const bp = b.parentId ?? "";
      const apos = "position" in a && typeof a.position === "number" ? a.position : 0;
      const bpos = "position" in b && typeof b.position === "number" ? b.position : 0;
      return ap.localeCompare(bp) || apos - bpos;
    })
    .map((channel): BackupChannel => {
      const raw = channel as any;
      const overwrites: BackupOverwrite[] = raw.permissionOverwrites
        ? [...raw.permissionOverwrites.cache.values()].map((ow: any) => ({
            id: ow.id,
            type: ow.type,
            allow: ow.allow.bitfield.toString(),
            deny: ow.deny.bitfield.toString(),
            name: ow.type === 0
              ? guild.roles.cache.get(ow.id)?.name
              : guild.members.cache.get(ow.id)?.user.username,
          }))
        : [];
      const data: BackupChannel = {
        id: channel.id,
        name: channel.name,
        type: channel.type,
        position: "position" in channel && typeof channel.position === "number" ? channel.position : 0,
        parentId: channel.parentId,
        overwrites,
      };
      if ("topic" in raw) data.topic = raw.topic ?? null;
      if ("nsfw" in raw) data.nsfw = Boolean(raw.nsfw);
      if ("rateLimitPerUser" in raw) data.rateLimitPerUser = raw.rateLimitPerUser;
      if ("bitrate" in raw) data.bitrate = raw.bitrate;
      if ("userLimit" in raw) data.userLimit = raw.userLimit;
      if ("rtcRegion" in raw) data.rtcRegion = raw.rtcRegion ?? null;
      if ("videoQualityMode" in raw) data.videoQualityMode = raw.videoQualityMode ?? null;
      if ("defaultAutoArchiveDuration" in raw) data.defaultAutoArchiveDuration = raw.defaultAutoArchiveDuration ?? null;
      if ("defaultThreadRateLimitPerUser" in raw) data.defaultThreadRateLimitPerUser = raw.defaultThreadRateLimitPerUser ?? null;
      return data;
    });
  return {
    format: "starlight-channel-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    sourceGuild: { id: guild.id, name: guild.name },
    channels,
  } satisfies ChannelBackup;
}

function validateBackup(value: unknown): ChannelBackup {
  if (!value || typeof value !== "object") throw new Error("JSON root must be an object.");
  let root: any = value;
  if (Array.isArray(root)) {
    root = {
      channels: root,
      createdAt: new Date().toISOString(),
      sourceGuild: { id: "", name: "Imported Discord channel JSON" },
    };
  }
  if (root.backup && typeof root.backup === "object") root = root.backup;
  if (!Array.isArray(root.channels)) {
    const keys = Object.keys(root).slice(0, 20).join(", ") || "(no keys)";
    throw new Error(`Unsupported JSON layout. Expected a top-level "channels" array; found keys: ${keys}. Attach a Starlight export JSON or a channel JSON with a channels array.`);
  }
  if (root.channels.length > 500) throw new Error("Backup exceeds the 500-channel safety limit.");

  const typeAliases: Record<string, number> = {
    category: ChannelType.GuildCategory, guildcategory: ChannelType.GuildCategory,
    text: ChannelType.GuildText, guildtext: ChannelType.GuildText,
    announcement: ChannelType.GuildAnnouncement, guildannouncement: ChannelType.GuildAnnouncement,
    voice: ChannelType.GuildVoice, guildvoice: ChannelType.GuildVoice,
    stage: ChannelType.GuildStageVoice, stagevoice: ChannelType.GuildStageVoice,
    guildstagevoice: ChannelType.GuildStageVoice,
    forum: ChannelType.GuildForum, guildforum: ChannelType.GuildForum,
  };

  const channels: BackupChannel[] = root.channels.map((raw: any, index: number) => {
    if (!raw || typeof raw !== "object") throw new Error(`Invalid channel entry at index ${index}.`);
    const name = typeof raw.name === "string" ? raw.name : typeof raw.channelName === "string" ? raw.channelName : "";
    let type: number | undefined = typeof raw.type === "number" ? raw.type : undefined;
    if (type === undefined && typeof raw.type === "string") {
      const key = raw.type.replace(/[^a-z]/gi, "").toLowerCase();
      type = typeAliases[key];
      if (type === undefined && Number.isInteger(Number(raw.type))) type = Number(raw.type);
    }
    if (type === undefined && typeof raw.typeName === "string") {
      type = typeAliases[raw.typeName.replace(/[^a-z]/gi, "").toLowerCase()];
    }
    const overwritesRaw = Array.isArray(raw.overwrites) ? raw.overwrites
      : Array.isArray(raw.permissionOverwrites) ? raw.permissionOverwrites
      : Array.isArray(raw.permission_overwrites) ? raw.permission_overwrites : [];
    const overwrites: BackupOverwrite[] = overwritesRaw.map((ow: any) => {
      const allowValue = ow?.allow?.bitfield ?? ow?.allow ?? "0";
      const denyValue = ow?.deny?.bitfield ?? ow?.deny ?? "0";
      const targetType = typeof ow?.type === "string"
        ? (ow.type.toLowerCase() === "role" ? 0 : ["member", "user"].includes(ow.type.toLowerCase()) ? 1 : -1)
        : ow?.type;
      return {
        id: String(ow?.id ?? ow?.targetId ?? ""),
        type: targetType,
        allow: String(allowValue),
        deny: String(denyValue),
        name: typeof ow?.name === "string" ? ow.name : undefined,
      };
    });
    return {
      id: String(raw.id ?? raw.channelId ?? `source-${index}`),
      name,
      type: type ?? -1,
      position: Number.isFinite(Number(raw.position)) ? Number(raw.position) : index,
      parentId: raw.parentId != null ? String(raw.parentId) : raw.parent_id != null ? String(raw.parent_id) : raw.parent == null ? null : String(raw.parent),
      topic: raw.topic ?? raw.description ?? undefined,
      nsfw: typeof raw.nsfw === "boolean" ? raw.nsfw : undefined,
      rateLimitPerUser: Number.isFinite(Number(raw.rateLimitPerUser ?? raw.slowmode)) ? Number(raw.rateLimitPerUser ?? raw.slowmode) : undefined,
      bitrate: Number.isFinite(Number(raw.bitrate)) ? Number(raw.bitrate) : undefined,
      userLimit: Number.isFinite(Number(raw.userLimit)) ? Number(raw.userLimit) : undefined,
      rtcRegion: raw.rtcRegion ?? undefined,
      videoQualityMode: raw.videoQualityMode ?? undefined,
      defaultAutoArchiveDuration: raw.defaultAutoArchiveDuration ?? undefined,
      defaultThreadRateLimitPerUser: raw.defaultThreadRateLimitPerUser ?? undefined,
      overwrites,
    };
  });

  for (const channel of channels) {
    if (channel.name.length < 1 || channel.name.length > 100) throw new Error("Backup contains a channel with an invalid name.");
    for (const ow of channel.overwrites) {
      if (!ow.id || !/^\d{5,25}$/.test(ow.id)
        || !/^\d+$/.test(ow.allow) || !/^\d+$/.test(ow.deny)
        || (ow.type !== 0 && ow.type !== 1)) throw new Error("Backup contains an invalid permission overwrite.");
    }
  }

  return {
    format: "starlight-channel-backup",
    version: 1,
    createdAt: typeof root.createdAt === "string" ? root.createdAt : new Date().toISOString(),
    sourceGuild: root.sourceGuild && typeof root.sourceGuild === "object"
      ? { id: String(root.sourceGuild.id ?? ""), name: String(root.sourceGuild.name ?? "Imported backup") }
      : { id: String(root.guildId ?? ""), name: String(root.guildName ?? "Imported backup") },
    channels,
  };
}

export const channelBackupCommand: Command = {
  name: "channelbackup",
  description: "Export, preview, or restore a server's channel layout using JSON",
  aliases: ["chbackup", "channelrestore"],
  slash: true,
  prefix: true,
  cooldown: 10,
  permissions: [PermissionFlagsBits.Administrator],
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("channelbackup")
    .setDescription("Export, preview, or restore channel structure as JSON")
    .addStringOption(option => option
      .setName("action")
      .setDescription("Choose an operation")
      .setRequired(true)
      .addChoices(
        { name: "Export JSON", value: "export" },
        { name: "Preview JSON", value: "preview" },
        { name: "Restore JSON", value: "restore" },
      ))
    .addAttachmentOption(option => option
      .setName("file")
      .setDescription("JSON backup file (required for preview/restore)")
      .setRequired(false)),
  async execute(ctx) {
    const guild = ctx.interaction?.guild ?? ctx.message?.guild;
    if (!guild) {
      await replyText(ctx, "❌ Use this command inside a server.");
      return;
    }
    const action = getAction(ctx);
    if (!["export", "preview", "restore"].includes(action ?? "")) {
      await replyText(ctx, "Usage: `S!channelbackup export` or attach a `.json` file with `S!channelbackup preview/restore`.");
      return;
    }

    if (action === "export") {
      await ctx.interaction?.deferReply({ flags: MessageFlags.Ephemeral });
      const backup = await buildBackup(guild);
      const json = JSON.stringify(backup, null, 2);
      const dir = path.join(process.cwd(), "data", "channel-backups");
      await mkdir(dir, { recursive: true });
      const filename = `channels-${guild.id}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
      await writeFile(path.join(dir, filename), json, "utf8");
      const file = new AttachmentBuilder(Buffer.from(json, "utf8"), { name: filename });
      const message = `✅ Exported **${backup.channels.length} channels** from **${guild.name}**. A copy was saved locally at \`data/channel-backups/${filename}\`.`;
      if (ctx.interaction) await ctx.interaction.editReply({ content: message, files: [file] });
      else await ctx.message?.reply({ content: message, files: [file] });
      return;
    }

    const attachment = getAttachment(ctx);
    if (!attachment) {
      await replyText(ctx, "❌ Attach the channel-backup `.json` file and run `preview` or `restore`.");
      return;
    }
    if (attachment.size > 2_000_000 || !attachment.name?.toLowerCase().endsWith(".json")) {
      await replyText(ctx, "❌ Please attach a `.json` file no larger than 2 MB.");
      return;
    }

    await ctx.interaction?.deferReply({ flags: MessageFlags.Ephemeral });
    const response = await fetch(attachment.url);
    if (!response.ok) throw new Error(`Could not download the attached JSON (HTTP ${response.status}).`);
    const text = await response.text();
    if (text.length > 2_000_000) throw new Error("JSON file exceeds the 2 MB safety limit.");
    const backup = validateBackup(JSON.parse(text));
    const supported = backup.channels.filter(channel => supportedTypes.has(channel.type));
    const skippedTypes = backup.channels.length - supported.length;

    if (action === "preview") {
      const counts = new Map<string, number>();
      for (const channel of supported) {
        const typeName = ChannelType[channel.type] ?? String(channel.type);
        counts.set(typeName, (counts.get(typeName) ?? 0) + 1);
      }
      const summary = [...counts].map(([name, count]) => `• ${name}: ${count}`).join("\n") || "No supported channels.";
      const content = `**Backup preview** from **${backup.sourceGuild?.name ?? "unknown server"}**\nChannels to create: **${supported.length}**\nUnsupported channel types to skip: **${skippedTypes}**\n\n${summary}\n\nPreview does not modify your server. Restore creates channels and does not delete existing ones.`;
      if (ctx.interaction) await ctx.interaction.editReply({ content });
      else await ctx.message?.reply(content);
      return;
    }

    const parentMap = new Map<string, string>();
    const channelMap = new Map<string, string>();
    let created = 0;
    let skipped = skippedTypes;
    let overwriteSkipped = 0;
    const sorted = [...supported].sort((a, b) =>
      Number(b.type === ChannelType.GuildCategory) - Number(a.type === ChannelType.GuildCategory)
      || a.position - b.position);

    for (const item of sorted) {
      if (item.type !== ChannelType.GuildCategory && item.parentId && !parentMap.has(item.parentId)) {
        const knownParent = channelMap.get(item.parentId);
        if (knownParent) parentMap.set(item.parentId, knownParent);
      }
      const options: any = { name: item.name, type: item.type };
      if (item.type !== ChannelType.GuildCategory && item.parentId && parentMap.has(item.parentId)) {
        options.parent = parentMap.get(item.parentId);
      }
      if (item.topic !== undefined && item.topic !== null) options.topic = item.topic;
      if (item.nsfw !== undefined) options.nsfw = item.nsfw;
      if (item.rateLimitPerUser !== undefined) options.rateLimitPerUser = item.rateLimitPerUser;
      if (item.type === ChannelType.GuildVoice || item.type === ChannelType.GuildStageVoice) {
        if (item.bitrate !== undefined) options.bitrate = Math.min(item.bitrate, guild.maximumBitrate);
        if (item.userLimit !== undefined) options.userLimit = item.userLimit;
        if (item.rtcRegion !== undefined) options.rtcRegion = item.rtcRegion;
        if (item.videoQualityMode !== undefined && item.videoQualityMode !== null) options.videoQualityMode = item.videoQualityMode;
      }
      if (item.defaultAutoArchiveDuration != null) options.defaultAutoArchiveDuration = item.defaultAutoArchiveDuration;
      if (item.defaultThreadRateLimitPerUser != null) options.defaultThreadRateLimitPerUser = item.defaultThreadRateLimitPerUser;
      const overwrites: any[] = [];
      for (const ow of item.overwrites) {
        let targetId: string | undefined;
        if (ow.type === 0) {
          if (ow.id === backup.sourceGuild?.id) targetId = guild.id;
          else if (guild.roles.cache.has(ow.id)) targetId = ow.id;
          else if (ow.name) {
            const matches = guild.roles.cache.filter(role => role.name === ow.name && role.id !== guild.id);
            if (matches.size === 1) targetId = matches.first()?.id;
          }
        } else if (guild.members.cache.has(ow.id)) {
          targetId = ow.id;
        }
        if (!targetId) {
          overwriteSkipped++;
          continue;
        }
        overwrites.push({ id: targetId, type: ow.type, allow: BigInt(ow.allow), deny: BigInt(ow.deny) });
      }
      if (overwrites.length) options.permissionOverwrites = overwrites;
      try {
        const channel = await guild.channels.create(options);
        channelMap.set(item.id, channel.id);
        if (item.type === ChannelType.GuildCategory) parentMap.set(item.id, channel.id);
        created++;
      } catch (error) {
        console.error(`Channel restore failed for "${item.name}":`, error);
        skipped++;
      }
    }
    const report = `✅ Restore finished.\nCreated: **${created}**\nSkipped/failed: **${skipped}**\nPermission overwrites skipped (role/member not safely matched): **${overwriteSkipped}**\n\nExisting channels were not deleted. Check bot permissions and the server audit log for any failed creations.`;
    if (ctx.interaction) await ctx.interaction.editReply({ content: report });
    else await ctx.message?.reply(report);
  },
};
