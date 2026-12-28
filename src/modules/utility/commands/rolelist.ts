import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const roleListCommand: Command = {
  name: "rolelist",
  description: "List roles in this server",
  aliases: ["roles", "rl"],
  slash: true, prefix: true, cooldown: 5,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("rolelist").setDescription("List roles in this server"),
  async execute(context) {
    const guild = context.interaction?.guild ?? context.message?.guild;
    if (!guild) {
      const content = "This command can only be used inside a server.";
      if (context.interaction) await context.interaction.reply({ content, ephemeral: true });
      else if (context.message) await context.message.reply(content);
      return;
    }
    const roles = guild.roles.cache
      .filter(role => role.id !== guild.id)
      .sort((a, b) => b.position - a.position);
    const lines = roles.map(role => `${role} — ${role.members.size} members`);
    let description = lines.join("\\n") || "No custom roles found.";
    if (description.length > 4000) description = description.slice(0, 3950) + "\\n…list shortened";
    const embed = new EmbedBuilder()
      .setColor(0x7c3aed).setTitle(`🎭 Roles in ${guild.name}`)
      .setDescription(description)
      .setFooter({ text: `${roles.size} custom roles` }).setTimestamp();
    if (context.interaction) await context.interaction.reply({ embeds: [embed], ephemeral: true });
    else if (context.message) await context.message.reply({ embeds: [embed] });
  },
};
