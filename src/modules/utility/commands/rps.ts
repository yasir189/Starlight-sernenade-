import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

const choices = ["rock", "paper", "scissors"] as const;

export const rpsCommand: Command = {
  name: "rps",
  description: "Play Rock, Paper, Scissors",
  aliases: ["rockpaperscissors"],
  slash: true,
  prefix: true,
  cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("rps")
    .setDescription("Play Rock, Paper, Scissors")
    .addStringOption(o => o.setName("choice").setDescription("Your move").setRequired(true)
      .addChoices(
        { name: "Rock", value: "rock" },
        { name: "Paper", value: "paper" },
        { name: "Scissors", value: "scissors" },
      )),
  async execute(ctx) {
    const player = (ctx.interaction?.options.getString("choice") ?? ctx.args[0] ?? "").toLowerCase();
    if (!choices.includes(player as typeof choices[number])) {
      const msg = "Choose `rock`, `paper`, or `scissors`. Example: `S!rps rock`";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    const bot = choices[Math.floor(Math.random() * choices.length)]!;
    const result = player === bot ? "It's a tie!" :
      (player === "rock" && bot === "scissors") ||
      (player === "paper" && bot === "rock") ||
      (player === "scissors" && bot === "paper") ? "You win!" : "I win!";
    const emoji: Record<string, string> = { rock: "🪨", paper: "📄", scissors: "✂️" };
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🎮 Rock, Paper, Scissors")
      .setDescription(`You: ${emoji[player]} **${player}**\nStarlight: ${emoji[bot]} **${bot}**\n\n**${result}**`);
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
