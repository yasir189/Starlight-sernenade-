import { EmbedBuilder } from "discord.js";
import { Theme } from "./theme.js";
import { ProgressBar } from "./ProgressBar.js";

export class FrameBuilder {
  static loading(title: string, percent: number, tasks: string[]) {
    const progress = Math.max(0, Math.min(100, Math.round(percent)));
    const cleanTasks = tasks.slice(-4).map(task => `• ${task}`);

    return new EmbedBuilder()
      .setColor(Theme.colors.primary)
      .setTitle(`${Theme.emojis.logo} ${title}`)
      .setDescription([
        `**Setup progress · ${progress}%**`,
        ProgressBar.generate(progress),
        "",
        ...cleanTasks,
      ].join("\n").slice(0, 4000))
      .setFooter({ text: Theme.footer });
  }
}
