import { EmbedBuilder, SlashCommandBuilder, ChannelType } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const channelInfoCommand: Command = {
  name: "channelinfo", description: "View information about a channel",
  aliases: ["ci"], slash: true, prefix: true,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("channelinfo").setDescription("View information about a channel")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to inspect")),
  async execute(ctx) {
    const channel = ctx.interaction?.options.getChannel("channel")
      ?? ctx.message?.mentions.channels.first()
      ?? ctx.message?.channel;
    if (!channel) return;
    const name = "name" in channel ? String(channel.name) : "Unknown";
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle(`📺 #${name}`)
      .addFields(
        { name: "Channel ID", value: channel.id },
        { name: "Type", value: ChannelType[channel.type] ?? String(channel.type), inline: true },
        { name: "Created", value: "Not available for every channel type", inline: true },
      ).setFooter({ text: "Starlight Sernenade • Nebula UI" });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed], ephemeral: true });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
