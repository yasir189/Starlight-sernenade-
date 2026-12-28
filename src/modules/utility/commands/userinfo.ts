import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const userInfoCommand: Command = {
  name: "userinfo", description: "View information about a user",
  aliases: ["whois"], slash: true, prefix: true,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("userinfo").setDescription("View information about a user")
    .addUserOption(o => o.setName("user").setDescription("User to inspect")),
  async execute(ctx) {
    const user = ctx.interaction?.options.getUser("user")
      ?? ctx.message?.mentions.users.first()
      ?? ctx.message?.author;
    if (!user) return;
    const member = ctx.interaction?.guild?.members.cache.get(user.id)
      ?? ctx.message?.guild?.members.cache.get(user.id);
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle(`👤 ${user.username}`).setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: "User ID", value: user.id },
        { name: "Account created", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
        { name: "Joined server", value: member ? `<t:${Math.floor(member.joinedTimestamp! / 1000)}:D>` : "Not in this server", inline: true },
        { name: "Bot account", value: user.bot ? "Yes" : "No", inline: true },
      ).setFooter({ text: "Starlight Sernenade • Nebula UI" });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed], ephemeral: true });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
