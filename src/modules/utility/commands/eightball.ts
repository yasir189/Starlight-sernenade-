import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

const answers = [
  "Absolutely! ✨", "Looks promising. 🌟", "Most likely!", "The signs point to yes.",
  "Ask again in a little while.", "I can't predict that one.", "Probably not.",
  "Unlikely. 🌧️", "The outlook isn't great.", "Definitely not!",
];

export const eightBallCommand: Command = {
  name: "eightball", description: "Ask the magic 8-ball a question",
  aliases: ["8ball"], slash: true, prefix: true, cooldown: 2,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("eightball").setDescription("Ask the magic 8-ball a question")
    .addStringOption(o => o.setName("question").setDescription("Your question").setRequired(true).setMaxLength(300)),
  async execute(ctx) {
    const question = ctx.interaction?.options.getString("question") ?? ctx.args.join(" ");
    if (!question.trim()) {
      if (ctx.interaction) await ctx.interaction.reply({ content: "Ask me a question first!", ephemeral: true });
      else await ctx.message?.reply("Ask me a question first!");
      return;
    }
    const answer = answers[Math.floor(Math.random() * answers.length)]!;
    const embed = new EmbedBuilder().setColor(0x7c3aed)
      .setTitle("🔮 The Magic 8-Ball")
      .addFields({ name: "Your question", value: question.slice(0, 1000) },
                 { name: "The answer", value: answer })
      .setFooter({ text: "Starlight Sernenade • For fun only" });
    if (ctx.interaction) await ctx.interaction.reply({ embeds: [embed] });
    else await ctx.message?.reply({ embeds: [embed] });
  },
};
