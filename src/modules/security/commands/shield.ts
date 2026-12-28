import { PermissionFlagsBits } from "discord.js";
import type { Command } from "../../../types/Command.js";
import { ShieldService, type ShieldSettings } from "../ShieldService.js";

const options: Record<string, keyof ShieldSettings> = {
  spam: "spam",
  invites: "invites",
  mentions: "mentions",
  raid: "raid",
};

export const shieldCommand: Command = {
  name: "shield",
  description: "Configure Starlight's automatic server protections",
  prefix: true,
  text: true,
  permissions: [PermissionFlagsBits.Administrator],
  async execute({ message, args }) {
    if (!message?.guild) return;

    const option = args[0]?.toLowerCase();
    const value = args[1]?.toLowerCase();

    if (!option || option === "status") {
      const config = await ShieldService.get(message.guild.id);
      await message.reply(
        `🛡️ **Starlight Shield**\n` +
        Object.entries(config).map(([key, enabled]) =>
          `**${key}:** ${enabled ? "ON" : "OFF"}`
        ).join("\n") +
        "\n\nToggle: `s!shield spam on` (spam, invites, mentions, raid)"
      );
      return;
    }

    const key = options[option];
    if (!key || !["on", "off"].includes(value ?? "")) {
      await message.reply("Usage: `s!shield status` or `s!shield spam on|off`\nOptions: `spam`, `invites`, `mentions`, `raid`.");
      return;
    }

    await ShieldService.set(message.guild.id, key, value === "on");
    await message.reply(`🛡️ **${option}** protection is now **${value!.toUpperCase()}**.`);
  },
};
