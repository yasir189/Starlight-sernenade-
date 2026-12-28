import type { Command, CommandContext } from "../../../types/Command.js";

export const pingCommand: Command = {
  name: "ping",
  description: "Check Starlight's latency",

  slash: true,
  prefix: true,
  text: true,

  aliases: ["p"],

  async execute(context: CommandContext) {
    if (context.interaction) {
      const latency = context.interaction.client.ws.ping;

      await context.interaction.reply({
        content: `🏓 Pong! **${latency}ms**`,
      });

      return;
    }

    if (context.message) {
      const latency = context.message.client.ws.ping;

      await context.message.reply(
        `🏓 Pong! **${latency}ms**`
      );
    }
  },
};
