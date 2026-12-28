import { EmbedBuilder as DiscordEmbedBuilder } from "discord.js";
import { Theme } from "./theme.js";

export class StarlightEmbed {
  static primary(title: string, description?: string): DiscordEmbedBuilder {
    return new DiscordEmbedBuilder()
      .setColor(Theme.colors.primary)
      .setTitle(title)
      .setDescription(description ?? "")
      .setFooter({ text: Theme.footer });
  }

  static success(title: string, description?: string): DiscordEmbedBuilder {
    return new DiscordEmbedBuilder()
      .setColor(Theme.colors.success)
      .setTitle(`${Theme.emojis.success} ${title}`)
      .setDescription(description ?? "")
      .setFooter({ text: Theme.footer });
  }

  static warning(title: string, description?: string): DiscordEmbedBuilder {
    return new DiscordEmbedBuilder()
      .setColor(Theme.colors.warning)
      .setTitle(`${Theme.emojis.warning} ${title}`)
      .setDescription(description ?? "")
      .setFooter({ text: Theme.footer });
  }

  static danger(title: string, description?: string): DiscordEmbedBuilder {
    return new DiscordEmbedBuilder()
      .setColor(Theme.colors.danger)
      .setTitle(`${Theme.emojis.error} ${title}`)
      .setDescription(description ?? "")
      .setFooter({ text: Theme.footer });
  }
}
