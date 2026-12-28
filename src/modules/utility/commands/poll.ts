import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

export const pollCommand: Command = {
  name: "poll", description: "Create a quick yes/no poll",
  slash: true, prefix: true, cooldown: 5,
  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("poll").setDescription("Create a quick yes/no poll")
    .addStringOption(o => o.setName("question").setDescription("Poll question").setRequired(true).setMaxLength(800)),
  async execute(ctx) {
    const question = ctx.interaction?.options.getString("question")
      ?? ctx.args.join(" ");
    if (!question.trim()) {
      const msg = "Usage: `S!poll Should we start?`";
      if (ctx.interaction) await ctx.interaction.reply({ content: msg, ephemeral: true });
      else await ctx.message?.reply(msg);
      return;
    }
    if (ctx.interaction) {
      await ctx.interaction.reply({ content: `📊 **${question.trim()}**\n\n👍 Yes\n👎 No` });
      const reply = await ctx.interaction.fetchReply();
      await reply.react("👍");
      await reply.react("👎");
    } else {
      const reply = await ctx.message!.reply(`📊 **${question.trim()}**\n\n👍 Yes\n👎 No`);
      await reply.react("👍");
      await reply.react("👎");
    }
  },
};
