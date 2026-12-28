import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";

export function controlCenterButtons() {
  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("home")
        .setEmoji("🏠")
        .setLabel("Home")
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId("security")
        .setEmoji("🛡")
        .setLabel("Security")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("community")
        .setEmoji("👥")
        .setLabel("Community")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("analytics")
        .setEmoji("📊")
        .setLabel("Analytics")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("modules")
        .setEmoji("📦")
        .setLabel("Modules")
        .setStyle(ButtonStyle.Success)
    ),
  ];
}
