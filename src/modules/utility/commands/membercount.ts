import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const memberCountCommand: Command = {
  name: "membercount",
  description: "Show this server's member count",
  aliases: ["members", "mc"],
  slash: true, prefix: true, cooldown: 3,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("membercount").setDescription("Show this server's member count"),
  async execute(context) {
    const guild = context.interaction?.guild ?? context.message?.guild;
    const content = guild
      ? `👥 **${guild.name}** has **${guild.memberCount.toLocaleString()}** members.`
      : "This command can only be used inside a server.";
    if (context.interaction) await context.interaction.reply({ content, ephemeral: true });
    else if (context.message) await context.message.reply(content);
  },
};
