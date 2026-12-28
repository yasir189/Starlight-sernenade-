import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const chooseCommand: Command = {
  name: "choose", description: "Choose randomly between options",
  aliases: ["pick"], slash: true, prefix: true, cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("choose").setDescription("Choose randomly between options")
    .addStringOption(o => o.setName("options").setDescription("Options separated by commas").setRequired(true).setMaxLength(900)),
  async execute(ctx) {
    const raw = ctx.interaction?.options.getString("options") ?? ctx.args.join(" ");
    const options = raw.split(",").map(s => s.trim()).filter(Boolean);
    if (options.length < 2) {
      const msg = "Give me at least two options separated by commas. Example: `S!choose pizza, pasta`";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const choice = options[Math.floor(Math.random() * options.length)]!;
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🎯 Starlight Chooses").setDescription(`I choose **${choice}**`)
      .addFields({ name: "Options considered", value: options.slice(0, 15).map(x => `• ${x}`).join("\n").slice(0, 1000) });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
