import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const reverseCommand: Command = {
  name: "reverse",
  description: "Reverse a piece of text",
  aliases: ["rev"],
  slash: true,
  prefix: true,
  cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("reverse")
    .setDescription("Reverse text")
    .addStringOption(o => o.setName("text").setDescription("Text to reverse").setRequired(true).setMaxLength(900)),
  async execute(ctx) {
    const value = ctx.interaction?.options.getString("text") ?? ctx.args.join(" ");
    if (!value.trim()) {
      const msg = "Provide text to reverse. Example: `S!reverse hello`";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const reversed = Array.from(value).reverse().join("");
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🔄 Text Reversed")
      .setDescription(reversed.slice(0, 4000));
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
