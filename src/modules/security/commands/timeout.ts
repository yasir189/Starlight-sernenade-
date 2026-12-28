import {
  PermissionFlagsBits,
} from "discord.js";

import type {
  Command,
  CommandContext,
} from "../../../types/Command.js";

import { SecurityService } from "../SecurityService.js";

function parseDuration(input: string): number | null {
  const match = input.match(/^(\d+)(s|m|h|d)$/i);

  if (!match) return null;

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const duration = value * multipliers[unit];

  if (
    duration <= 0 ||
    duration > 28 * 24 * 60 * 60 * 1000
  ) {
    return null;
  }

  return duration;
}

export const timeoutCommand: Command = {
  name: "timeout",
  description: "Temporarily timeout a member",

  aliases: ["mute"],

  prefix: true,
  text: true,

  permissions: [
    PermissionFlagsBits.ModerateMembers,
  ],

  async execute(context: CommandContext) {
    const message = context.message;

    if (!message?.guild || !message.member) return;

    const target = message.mentions.members?.first();

    if (!target) {
      await message.reply(
        "❌ Please mention a member.\n" +
        "Example: `s!timeout @user 10m Spamming`"
      );
      return;
    }

    const durationInput = context.args[1];

    if (!durationInput) {
      await message.reply(
        "❌ Please provide a duration such as `10m`, `1h`, or `1d`."
      );
      return;
    }

    const duration = parseDuration(durationInput);

    if (!duration) {
      await message.reply(
        "❌ Invalid duration. Use `10s`, `10m`, `1h`, or `1d`."
      );
      return;
    }

    const reason =
      context.args.slice(2).join(" ").trim() ||
      "No reason provided";

    const success = await SecurityService.timeout(
      message.member,
      target,
      duration,
      reason
    );

    if (!success) {
      await message.reply(
        "❌ I can't timeout that member. Check permissions and role hierarchy."
      );
      return;
    }

    await message.reply(
      `🔇 **${target.user.tag}** has been timed out for **${durationInput}**.\n` +
      `> ${reason}`
    );
  },
};
