import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

function formatDuration(totalSeconds: number): string {
  const seconds = Math.floor(totalSeconds);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;

  return [
    days ? `${days}d` : "",
    hours ? `${hours}h` : "",
    minutes ? `${minutes}m` : "",
    `${remaining}s`,
  ]
    .filter(Boolean)
    .join(" ");
}

export const uptimeCommand: Command = {
  name: "uptime",
  description: "Check how long Starlight has been online",
  aliases: ["up"],
  slash: true,
  prefix: true,
  cooldown: 3,

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("uptime")
      .setDescription("Check how long Starlight has been online"),

  async execute(context) {
    const client = context.interaction?.client ?? context.message?.client;
    if (!client) return;

    const embed = new EmbedBuilder()
      .setColor(0x7c3aed)
      .setTitle("⏱️ Starlight Status")
      .setDescription("The bot process is running.")
      .addFields(
        {
          name: "🟢 Process Uptime",
          value: formatDuration(process.uptime()),
          inline: true,
        },
        {
          name: "🏓 Gateway Latency",
          value: `${Math.max(0, client.ws.ping)} ms`,
          inline: true,
        },
        {
          name: "🧠 Node.js",
          value: process.version,
          inline: true,
        },
      )
      .setFooter({ text: "Starlight Sernenade • System Status" })
      .setTimestamp();

    if (context.interaction) {
      await context.interaction.reply({ embeds: [embed], ephemeral: true });
    } else if (context.message) {
      await context.message.reply({ embeds: [embed] });
    }
  },
};
