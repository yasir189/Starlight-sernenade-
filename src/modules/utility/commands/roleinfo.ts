import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const roleInfoCommand: Command = {
  name: "roleinfo", description: "View information about a server role",
  slash: true, prefix: true,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("roleinfo").setDescription("View information about a server role")
    .addRoleOption(o => o.setName("role").setDescription("Role to inspect").setRequired(false)),
  async execute(ctx) {
    const guild = ctx.interaction?.guild ?? ctx.message?.guild;
    if (!guild) {
      if (ctx.interaction) await ctx.interaction.reply({ content: "This command only works in a server.", ephemeral: true });
      else await ctx.message?.reply("This command only works in a server.");
      return;
    }
    const roleId = ctx.interaction?.options.getRole("role")?.id
      ?? ctx.message?.mentions.roles.first()?.id;
    const role = roleId ? guild.roles.cache.get(roleId) : undefined;
    if (!role) {
      const msg = "Choose a role with `/roleinfo` or mention one with `S!roleinfo @role`.";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const embed = new EmbedBuilder().setColor(role.color || 0x7c3aed)
      .setTitle(`🎭 ${role.name}`)
      .addFields(
        { name: "Role ID", value: role.id },
        { name: "Members", value: String(role.members.size), inline: true },
        { name: "Position", value: String(role.position), inline: true },
        { name: "Mentionable", value: role.mentionable ? "Yes" : "No", inline: true },
        { name: "Color", value: role.hexColor, inline: true },
        { name: "Created", value: `<t:${Math.floor(role.createdTimestamp / 1000)}:D>`, inline: true },
      ).setFooter({ text: "Starlight Sernenade • Nebula UI" });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed], ephemeral: true });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
