import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const avatarCommand: Command = {
  name: "avatar",
  description: "View a user's avatar in high resolution",
  aliases: ["av", "pfp"],
  slash: true,
  prefix: true,
  cooldown: 2,

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("avatar")
      .setDescription("View a user's avatar")
      .addUserOption(option =>
        option
          .setName("user")
          .setDescription("Whose avatar to view")
          .setRequired(false),
      ),

  async execute(context) {
    const user = context.interaction
      ? context.interaction.options.getUser("user") ??
        context.interaction.user
      : context.message?.mentions.users.first() ??
        context.message?.author;

    if (!user) return;

    const url = user.displayAvatarURL({ extension: "png", size: 1024 });
    const embed = new EmbedBuilder()
      .setColor(0x7c3aed)
      .setTitle(`🖼️ ${user.username}'s Avatar`)
      .setImage(url)
      .setDescription(`[Open full-size avatar](${url})`)
      .setFooter({ text: "Starlight Sernenade • Nebula UI" });

    if (context.interaction) {
      await context.interaction.reply({ embeds: [embed], ephemeral: true });
    } else if (context.message) {
      await context.message.reply({ embeds: [embed] });
    }
  },
};
