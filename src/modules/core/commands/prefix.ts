import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command, CommandContext } from "../../../types/Command.js";
import { ServerConfig } from "../../../core/config/ServerConfig.js";

export const prefixCommand: Command = {
  name: "prefix",
  description: "View or change the server prefix",
  aliases: ["setprefix"],
  slash: true,
  prefix: true,
  text: true,
  permissions: [PermissionFlagsBits.ManageGuild],

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("prefix")
      .setDescription("View or change the server prefix")
      .addStringOption(option =>
        option
          .setName("value")
          .setDescription("New server prefix (1–5 characters, no spaces)")
          .setRequired(false)
      ),

  async execute(context: CommandContext) {
    const guild = context.interaction?.guild ?? context.message?.guild;
    if (!guild) return;

    const current = await ServerConfig.getPrefix(guild.id);
    const rawPrefix =
      context.interaction?.options.getString("value") ?? context.args[0];
    const newPrefix = rawPrefix?.trim();

    if (!newPrefix) {
      const reply = `⚙️ Current prefix: \`${current}\`\n\nUse \`${current}prefix <new prefix>\` or \`/prefix\` to change it.`;
      if (context.interaction) {
        await context.interaction.reply({ content: reply, ephemeral: true });
      } else if (context.message) {
        await context.message.reply(reply);
      }
      return;
    }

    if (newPrefix.length > 5 || /\s/.test(newPrefix)) {
      const reply = "❌ Prefix must be 1–5 characters with no spaces.";
      if (context.interaction) {
        await context.interaction.reply({ content: reply, ephemeral: true });
      } else if (context.message) {
        await context.message.reply(reply);
      }
      return;
    }

    await ServerConfig.setPrefix(guild.id, newPrefix);

    const reply = `✅ Server prefix changed from \`${current}\` to \`${newPrefix}\`.`;
    if (context.interaction) {
      await context.interaction.reply({ content: reply, ephemeral: true });
    } else if (context.message) {
      await context.message.reply(reply);
    }
  },
};
