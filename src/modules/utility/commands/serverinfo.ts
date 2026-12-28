import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const serverInfoCommand: Command = {
  name: "serverinfo",
  description: "View detailed information about this server",
  aliases: ["si"],
  slash: true,
  prefix: true,
  cooldown: 3,

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("serverinfo")
      .setDescription("View information about this server"),

  async execute(context) {
    const guild = context.interaction
      ? context.interaction.guild
      : context.message?.guild;

    if (!guild) {
      const content = "❌ This command can only be used inside a server.";

      if (context.interaction) {
        await context.interaction.reply({ content, ephemeral: true });
      } else if (context.message) {
        await context.message.reply(content);
      }

      return;
    }

    const owner = await guild.fetchOwner().catch(() => null);
    const embed = new EmbedBuilder()
      .setColor(0x7c3aed)
      .setTitle(`🌌 ${guild.name}`)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .setDescription(
        [
          `**Owner:** ${owner ? `<@${owner.id}>` : "Unavailable"}`,
          `**Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>`,
          `**Server ID:** \`${guild.id}\``,
        ].join("\n"),
      )
      .addFields(
        {
          name: "👥 Members",
          value: guild.memberCount.toLocaleString(),
          inline: true,
        },
        {
          name: "💬 Channels",
          value: guild.channels.cache.size.toString(),
          inline: true,
        },
        {
          name: "🚀 Boosts",
          value: guild.premiumSubscriptionCount?.toString() ?? "0",
          inline: true,
        },
        {
          name: "🔐 Verification",
          value: guild.verificationLevel.toString(),
          inline: true,
        },
        {
          name: "✨ Roles",
          value: guild.roles.cache.size.toString(),
          inline: true,
        },
        {
          name: "🌍 Preferred Locale",
          value: guild.preferredLocale,
          inline: true,
        },
      )
      .setFooter({ text: "Starlight Sernenade • Server Overview" })
      .setTimestamp();

    if (context.interaction) {
      await context.interaction.reply({ embeds: [embed], ephemeral: true });
    } else if (context.message) {
      await context.message.reply({ embeds: [embed] });
    }
  },
};
