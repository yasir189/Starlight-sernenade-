import { EmbedBuilder } from "discord.js";
import { Theme } from "./theme.js";

type DashboardSection = {
  title: string;
  icon?: string;
  content: string[];
};

export class DashboardBuilder {
  static create(
    title: string,
    sections: DashboardSection[]
  ) {
    const embed = new EmbedBuilder()
      .setColor(Theme.colors.primary)
      .setTitle(`${Theme.emojis.logo} ${title}`)
      .setTimestamp()
      .setFooter({
        text: Theme.footer,
      });

    for (const section of sections) {
      embed.addFields({
        name: `${section.icon ?? "◆"} ${section.title}`,
        value: section.content.join("\n"),
        inline: false,
      });
    }

    return embed;
  }
}
