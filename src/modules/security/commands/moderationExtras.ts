import { PermissionFlagsBits } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const moderationExtras: Command[] = [
  {
    name: "slowmode",
    description: "Set channel slowmode in seconds (0-21600)",
    permissions: [PermissionFlagsBits.ManageChannels],
    prefix: true, text: true,
    async execute({ message, args }) {
      if (!message?.guild) return;
      const seconds = Number(args[0]);
      if (!Number.isInteger(seconds) || seconds < 0 || seconds > 21600) {
        await message.reply("Use `s!slowmode 5` (0-21600 seconds).");
        return;
      }
      if (!("setRateLimitPerUser" in message.channel)) {
        await message.reply("This channel doesn't support slowmode.");
        return;
      }
      try {
        await (message.channel as import("discord.js").TextChannel).setRateLimitPerUser(seconds);
        await message.reply(`⏱️ Slowmode set to **${seconds} seconds**.`);
      } catch {
        await message.reply("Couldn't set slowmode. Check my channel permissions.");
      }
    },
  },
  {
    name: "lock",
    description: "Lock this channel for @everyone",
    permissions: [PermissionFlagsBits.ManageChannels],
    prefix: true, text: true,
    async execute({ message }) {
      if (!message?.guild || !("permissionOverwrites" in message.channel)) return;
      try {
        await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
          SendMessages: false,
          SendMessagesInThreads: false,
        });
        await message.reply("🔒 Channel locked for @everyone.");
      } catch {
        await message.reply("Couldn't lock this channel. Check my permissions.");
      }
    },
  },
  {
    name: "unlock",
    description: "Remove this channel's @everyone send-message overrides",
    permissions: [PermissionFlagsBits.ManageChannels],
    prefix: true, text: true,
    async execute({ message }) {
      if (!message?.guild || !("permissionOverwrites" in message.channel)) return;
      try {
        await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
          SendMessages: null,
          SendMessagesInThreads: null,
        });
        await message.reply("🔓 Send-message overrides cleared; channel permissions now inherit normally.");
      } catch {
        await message.reply("Couldn't unlock this channel. Check my permissions.");
      }
    },
  },
  {
    name: "nickname",
    description: "Change a member's server nickname",
    aliases: ["nick"],
    permissions: [PermissionFlagsBits.ManageNicknames],
    prefix: true, text: true,
    async execute({ message, args }) {
      if (!message?.guild) return;
      const target = message.mentions.members?.first();
      if (!target) {
        await message.reply("Use `s!nickname @member New nickname`.");
        return;
      }
      const nickname = args.slice(1).join(" ").trim();
      if (nickname.length > 32) {
        await message.reply("Nicknames must be 32 characters or fewer.");
        return;
      }
      try {
        await target.setNickname(nickname || null, `Nickname changed by ${message.author.tag}`);
        await message.reply(`✅ Nickname updated for **${target.user.tag}**.`);
      } catch {
        await message.reply("Couldn't change that nickname. Check role hierarchy and permissions.");
      }
    },
  },
  {
    name: "untimeout",
    description: "Remove a member's active timeout",
    aliases: ["unmute"],
    permissions: [PermissionFlagsBits.ModerateMembers],
    prefix: true, text: true,
    async execute({ message }) {
      if (!message?.guild) return;
      const target = message.mentions.members?.first();
      if (!target) {
        await message.reply("Use `s!untimeout @member`.");
        return;
      }
      if (!target.moderatable) {
        await message.reply("I can't modify that member's timeout. Check role hierarchy.");
        return;
      }
      try {
        await target.timeout(null, `Timeout removed by ${message.author.tag}`);
        await message.reply(`✅ Timeout removed for **${target.user.tag}**.`);
      } catch {
        await message.reply("Couldn't remove that timeout. Check my permissions.");
      }
    },
  },
];
