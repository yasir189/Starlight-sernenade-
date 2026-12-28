import {
  PermissionFlagsBits,
  type GuildMember,
} from "discord.js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Command, CommandContext } from "../../../types/Command.js";

type Warning = {
  moderatorId: string;
  reason: string;
  createdAt: string;
};

type WarningStore = Record<string, Warning[]>;

const warningFile = join(process.cwd(), "data", "warnings.json");

async function readWarnings(): Promise<WarningStore> {
  try {
    return JSON.parse(await readFile(warningFile, "utf8")) as WarningStore;
  } catch {
    return {};
  }
}

async function saveWarnings(data: WarningStore): Promise<void> {
  await mkdir(join(process.cwd(), "data"), { recursive: true });
  await writeFile(warningFile, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function targetMember(context: CommandContext): GuildMember | undefined {
  return context.message?.mentions.members?.first() ?? undefined;
}

function reasonFrom(context: CommandContext, start = 1): string {
  return context.args.slice(start).join(" ").trim() || "No reason provided";
}

export const moderationCommands: Command[] = [
  {
    name: "warn",
    description: "Issue and save a member warning",
    aliases: ["warning"],
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.ModerateMembers],
    async execute(context) {
      const message = context.message;
      if (!message?.guild || !message.member) return;

      const target = targetMember(context);
      if (!target) {
        await message.reply("Mention a member. Example: `s!warn @member Spamming`");
        return;
      }
      if (target.id === message.author.id || target.user.bot) {
        await message.reply("❌ You cannot warn yourself or a bot.");
        return;
      }

      const reason = reasonFrom(context);
      try {
        const store = await readWarnings();
        const list = store[target.id] ?? [];
        list.push({ moderatorId: message.author.id, reason, createdAt: new Date().toISOString() });
        store[target.id] = list;
        await saveWarnings(store);

        await message.reply(
          `⚠️ **Warning recorded**\n` +
          `**Member:** ${target.user.tag}\n` +
          `**Total warnings:** ${list.length}\n` +
          `**Reason:** ${reason}`
        );
      } catch {
        await message.reply("❌ I couldn't save the warning. Check the bot's data-folder permissions.");
      }
    },
  },
  {
    name: "warnings",
    description: "View a member's saved warnings",
    aliases: ["warns"],
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.ModerateMembers],
    async execute(context) {
      const message = context.message;
      if (!message?.guild) return;
      const target = targetMember(context);
      if (!target) {
        await message.reply("Mention a member. Example: `s!warnings @member`");
        return;
      }

      const store = await readWarnings();
      const list = store[target.id] ?? [];
      if (!list.length) {
        await message.reply(`✅ **${target.user.tag}** has no saved warnings.`);
        return;
      }

      const recent = list.slice(-10).reverse();
      const lines = recent.map((warning, index) =>
        `**${index + 1}.** ${warning.reason}\n` +
        `Moderator: <@${warning.moderatorId}> • ` +
        `${new Date(warning.createdAt).toLocaleString()}`
      );
      await message.reply(
        `📋 **Warnings for ${target.user.tag}** — ${list.length} total\n\n` +
        lines.join("\n\n") +
        (list.length > recent.length ? "\n\n*Showing the 10 most recent.*" : "")
      );
    },
  },
  {
    name: "kick",
    description: "Kick a member from the server",
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.KickMembers],
    async execute(context) {
      const message = context.message;
      if (!message?.guild) return;
      const target = targetMember(context);
      if (!target) {
        await message.reply("Mention a member. Example: `s!kick @member Repeated spam`");
        return;
      }
      if (target.id === message.author.id || !target.kickable) {
        await message.reply("❌ That member cannot be kicked. Check role hierarchy and bot permissions.");
        return;
      }

      const reason = reasonFrom(context);
      try {
        await target.kick(reason);
        await message.reply(`👢 **${target.user.tag}** was kicked.\n**Reason:** ${reason}`);
      } catch {
        await message.reply("❌ Kick failed. Check the bot's permissions and role hierarchy.");
      }
    },
  },
  {
    name: "ban",
    description: "Ban a member from the server",
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.BanMembers],
    async execute(context) {
      const message = context.message;
      if (!message?.guild) return;
      const target = targetMember(context);
      if (!target) {
        await message.reply("Mention a member. Example: `s!ban @member Raid account`");
        return;
      }
      if (target.id === message.author.id || !target.bannable) {
        await message.reply("❌ That member cannot be banned. Check role hierarchy and bot permissions.");
        return;
      }

      const reason = reasonFrom(context);
      try {
        await target.ban({ reason });
        await message.reply(`🔨 **${target.user.tag}** was banned.\n**Reason:** ${reason}`);
      } catch {
        await message.reply("❌ Ban failed. Check the bot's permissions and role hierarchy.");
      }
    },
  },
  {
    name: "unban",
    description: "Remove a server ban using a user ID",
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.BanMembers],
    async execute(context) {
      const message = context.message;
      if (!message?.guild) return;
      const userId = context.args[0]?.trim();
      if (!userId || !/^\d{17,20}$/.test(userId)) {
        await message.reply("Provide a valid Discord user ID. Example: `s!unban 123456789012345678 Appeal accepted`");
        return;
      }

      const reason = reasonFrom(context, 1);
      try {
        await message.guild.members.unban(userId, reason);
        await message.reply(`✅ Ban removed for user ID \`${userId}\`.\n**Reason:** ${reason}`);
      } catch {
        await message.reply("❌ Could not unban that ID. Check whether the user is banned and the bot has Ban Members permission.");
      }
    },
  },
  {
    name: "purge",
    description: "Bulk-delete recent messages from this channel",
    aliases: ["clear", "clean"],
    prefix: true,
    text: true,
    permissions: [PermissionFlagsBits.ManageMessages],
    async execute(context) {
      const message = context.message;
      if (!message?.guild || !message.channel.isTextBased()) return;

      const amount = Number(context.args[0]);
      if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
        await message.reply("Choose a number from **1 to 100**. Example: `s!purge 25`");
        return;
      }

      try {
        const channel = message.channel;
        if (!("bulkDelete" in channel)) {
          await message.reply("❌ Bulk deletion isn't supported in this channel.");
          return;
        }
        const deleted = await channel.bulkDelete(amount, true);
        const notice = await channel.send(`🧹 Deleted **${deleted.size}** recent messages. Messages older than 14 days are skipped.`);
        setTimeout(() => notice.delete().catch(() => undefined), 5000);
      } catch {
        await message.reply("❌ Purge failed. Check the bot's Manage Messages permission.");
      }
    },
  },
];
