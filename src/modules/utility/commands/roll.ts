import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const rollCommand: Command = {
  name: "roll",
  description: "Roll dice, such as 2d6 or 1d20",
  aliases: ["dice"],
  slash: true,
  prefix: true,
  cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll dice (default: 1d20)")
    .addStringOption(o => o.setName("dice").setDescription("Format: NdS, e.g. 2d6").setRequired(false).setMaxLength(12)),
  async execute(ctx) {
    const raw = (ctx.interaction?.options.getString("dice") ?? ctx.args[0] ?? "1d20").trim().toLowerCase();
    const match = /^(\d{1,2})d(\d{1,4})$/.exec(raw);
    if (!match) {
      const msg = "Use dice notation like `S!roll 2d6` (maximum 20 dice, 1000 sides).";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const count = Number(match[1]);
    const sides = Number(match[2]);
    if (count < 1 || count > 20 || sides < 2 || sides > 1000) {
      const msg = "Choose 1–20 dice and 2–1000 sides per die.";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🎲 Dice Roll")
      .setDescription(`**${count}d${sides}**\nRolls: ${rolls.join(", ")}\n**Total: ${rolls.reduce((a, b) => a + b, 0)}**`);
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
