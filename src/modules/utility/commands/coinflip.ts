import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const coinflipCommand: Command = {
  name: "coinflip", description: "Flip a coin",
  aliases: ["coin"], slash: true, prefix: true, cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("coinflip").setDescription("Flip a coin"),
  async execute(ctx) {
    const result = Math.random() < 0.5 ? "Heads" : "Tails";
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🪙 Coin Flip").setDescription(`The coin landed on **${result}!**`);
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
