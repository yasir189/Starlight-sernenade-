import { EmbedBuilder } from "discord.js";
import type { Command, CommandCategory, CommandContext } from "../../../types/Command.js";
import { registry } from "../../../core/commands/registerCommands.js";
import { Theme } from "../../../core/ui/theme.js";

const CATEGORY_ORDER: CommandCategory[] = [
  "Core", "Moderation", "Community", "Utility", "Fun", "Other",
];

export const helpCommand: Command = {
  name: "help",
  description: "Browse commands",
  aliases: ["h", "commands"],
  category: "Core",
  slash: true,
  prefix: true,
  text: true,
  cooldown: 3,

  async execute(context: CommandContext) {
    const commands = [...registry.getAll()].sort((a, b) => a.name.localeCompare(b.name));
    const groups = new Map<CommandCategory, Command[]>();

    for (const command of commands) {
      const category = command.category ?? "Other";
      const group = groups.get(category) ?? [];
      group.push(command);
      groups.set(category, group);
    }

    const fields = CATEGORY_ORDER
      .filter(category => groups.has(category))
      .map(category => {
        const entries = groups.get(category)!;
        const lines = entries.map(command => {
          const aliases = command.aliases?.length
            ? ` · ${command.aliases.map(alias => `\`${alias}\``).join(", ")}`
            : "";
          return `**/${command.name}**${aliases}\n${command.description}`;
        });

        // Discord embed fields have a 1,024-character value limit.
        // Keep whole command entries rather than cutting one mid-line.
        let value = "";
        for (const line of lines) {
          const next = value ? `${value}\n\n${line}` : line;
          if (next.length > 1024) break;
          value = next;
        }

        return {
          name: `${category} · ${entries.length}`,
          value: value || "No commands available.",
          inline: false,
        };
      });

    const embed = new EmbedBuilder()
      .setColor(Theme.colors.primary)
      .setTitle(`${Theme.emojis.logo} Starlight Serenade`)
      .setDescription(
        `**${commands.length} commands**\n` +
        "Use `/command` or your server prefix.\n" +
        "Some commands require server permissions."
      )
      .addFields(fields)
      .setFooter({ text: Theme.footer });

    if (context.interaction) {
      if (context.interaction.deferred || context.interaction.replied) {
        await context.interaction.editReply({ embeds: [embed] });
      } else {
        await context.interaction.reply({ embeds: [embed], ephemeral: true });
      }
      return;
    }

    if (context.message) await context.message.reply({ embeds: [embed] });
  },
};
