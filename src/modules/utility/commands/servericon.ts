import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const serverIconCommand: Command = {
  name: "servericon", description: "View the server icon",
  aliases: ["guildicon"], slash: true, prefix: true,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("servericon").setDescription("View this server's icon"),
  async execute(ctx) {
    const guild = ctx.interaction?.guild ?? ctx.message?.guild;
    if (!guild) {
      if (ctx.interaction) await ctx.interaction.reply({ content: "This command only works in a server.", ephemeral: true });
      else await ctx.message?.reply("This command only works in a server.");
      return;
    }
    const url = guild.iconURL({ size: 1024 });
    if (!url) {
      if (ctx.interaction) await ctx.interaction.reply({ content: "This server doesn't have an icon yet.", ephemeral: true });
      else await ctx.message?.reply("This server doesn't have an icon yet.");
      return;
    }
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle(`🖼️ ${guild.name} • Server Icon`).setImage(url)
      .setDescription(`[Open full-size icon](${url})`)
      .setFooter({ text: "Starlight Sernenade • Nebula UI" });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
