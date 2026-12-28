import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const channelCountCommand: Command = {
  name: "channelcount",
  description: "Count this server's channels",
  aliases: ["channels", "cc"],
  slash: true, prefix: true, cooldown: 3,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("channelcount").setDescription("Count this server's channels"),
  async execute(context) {
    const guild = context.interaction?.guild ?? context.message?.guild;
    if (!guild) {
      const content = "This command can only be used inside a server.";
      if (context.interaction) await context.interaction.reply({ content, ephemeral: true });
      else if (context.message) await context.message.reply(content);
      return;
    }
    const channels = guild.channels.cache;
    const text = channels.filter(c => c.isTextBased() && !c.isDMBased()).size;
    const voice = channels.filter(c => c.isVoiceBased()).size;
    const categories = channels.filter(c => c.type === 4).size;
    const embed = new EmbedBuilder()
      .setColor(0x7c3aed).setTitle(`📊 ${guild.name} — Channels`)
      .addFields(
        { name: "Total", value: String(channels.size), inline: true },
        { name: "Text", value: String(text), inline: true },
        { name: "Voice", value: String(voice), inline: true },
        { name: "Categories", value: String(categories), inline: true },
      ).setTimestamp();
    if (context.interaction) await context.interaction.reply({ embeds: [embed], ephemeral: true });
    else if (context.message) await context.message.reply({ embeds: [embed] });
  },
};
