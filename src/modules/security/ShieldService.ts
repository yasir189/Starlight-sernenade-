import {
  PermissionFlagsBits,
  type Message,
  type GuildMember,
} from "discord.js";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

export type ShieldSettings = {
  spam: boolean;
  invites: boolean;
  mentions: boolean;
  raid: boolean;
};

type SettingsStore = Record<string, ShieldSettings>;

const defaults: ShieldSettings = {
  spam: true,
  invites: false,
  mentions: true,
  raid: false,
};

const file = join(process.cwd(), "data", "shield.json");
const recentMessages = new Map<string, number[]>();
const recentJoins = new Map<string, number[]>();

async function readStore(): Promise<SettingsStore> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as SettingsStore;
  } catch {
    return {};
  }
}

async function writeStore(data: SettingsStore): Promise<void> {
  await mkdir(join(process.cwd(), "data"), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export const ShieldService = {
  async get(guildId: string): Promise<ShieldSettings> {
    const store = await readStore();
    return { ...defaults, ...store[guildId] };
  },

  async set(guildId: string, key: keyof ShieldSettings, value: boolean) {
    const store = await readStore();
    store[guildId] = { ...defaults, ...store[guildId], [key]: value };
    await writeStore(store);
    return store[guildId];
  },

  async handleMessage(message: Message): Promise<void> {
    if (!message.guild || message.author.bot || !message.member) return;

    const member = message.member;
    if (member.permissions.has(PermissionFlagsBits.Administrator) ||
        member.permissions.has(PermissionFlagsBits.ManageMessages)) return;

    const settings = await this.get(message.guild.id);
    const now = Date.now();
    const key = `${message.guild.id}:${message.author.id}`;
    const times = (recentMessages.get(key) ?? []).filter(t => now - t < 7000);
    times.push(now);
    recentMessages.set(key, times);

    let violation = "";

    if (settings.spam && times.length >= 6) {
      violation = "Repeated messages";
    } else if (settings.invites &&
      /(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)\S+/i.test(message.content)) {
      violation = "Discord invite links are disabled";
    } else if (settings.mentions &&
      message.mentions.users.size + message.mentions.roles.size >= 5) {
      violation = "Excessive mentions";
    }

    if (!violation) return;

    try {
      await message.delete();
    } catch {
      // Missing Manage Messages permission: report below without crashing.
    }

    if (settings.spam && times.length >= 6 && member.moderatable) {
      await member.timeout(30_000, "Starlight Shield: repeated messages").catch(() => null);
      recentMessages.set(key, []);
    }

    await message.reply({
      content: `🛡️ Starlight Shield flagged your message. Reason: **${violation}**.`,
      allowedMentions: { users: [], roles: [], repliedUser: false },
    }).then(notice => {
      setTimeout(() => {
        void notice.delete().catch(() => null);
      }, 5000);
    }).catch(() => null);
  },

  async handleJoin(member: GuildMember): Promise<void> {
    const settings = await this.get(member.guild.id);
    if (!settings.raid) return;

    const now = Date.now();
    const times = (recentJoins.get(member.guild.id) ?? []).filter(t => now - t < 10_000);
    times.push(now);
    recentJoins.set(member.guild.id, times);

    if (times.length === 8) {
      await member.guild.systemChannel?.send(
        `🛡️ **Raid alert:** ${times.length} members joined within 10 seconds. Review recent joins and enable server verification if needed.`
      ).catch(() => null);
    }
  },
};
