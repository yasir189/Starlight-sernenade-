import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import type { Command, CommandContext } from "../../../types/Command.js";
import {
  buildChannelsExport,
  buildRolesExport,
  buildServerExport,
  type ExportFormat,
} from "../exporter.js";

export const exportCommand: Command = {
  name: "export",
  description: "Export server structure as portable JSON or CSV files.",
  slash: true,
  prefix: false,
  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("export")
      .setDescription("Export server structure as portable JSON or CSV files.")
      .addSubcommand((sub) =>
        sub
          .setName("server")
          .setDescription("Export the whole server (channels + roles).")
          .addStringOption((opt) =>
            opt
              .setName("format")
              .setDescription("File format")
              .setRequired(false)
              .addChoices(
                { name: "JSON (lossless, recommended)", value: "json" },
                { name: "CSV (spreadsheet)", value: "csv" },
              ),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName("channels")
          .setDescription("Export categories and channels as a Channel Palette.")
          .addStringOption((opt) =>
            opt
              .setName("format")
              .setDescription("File format")
              .setRequired(false)
              .addChoices(
                { name: "JSON (lossless, recommended)", value: "json" },
                { name: "CSV (spreadsheet)", value: "csv" },
              ),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName("roles")
          .setDescription("Export roles as a Role Palette.")
          .addStringOption((opt) =>
            opt
              .setName("format")
              .setDescription("File format")
              .setRequired(false)
              .addChoices(
                { name: "JSON (lossless, recommended)", value: "json" },
                { name: "CSV (spreadsheet)", value: "csv" },
              ),
          ),
      ),

  async execute(context: CommandContext): Promise<void> {
    const interaction: ChatInputCommandInteraction | undefined = context.interaction;
    if (!interaction) return;

    if (!interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a Discord server.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    const sub = interaction.options.getSubcommand();
    const format = (interaction.options.getString("format") ?? "json") as ExportFormat;
    const authorId = interaction.user.id;

    let file;
    let label = "";
    if (sub === "server") {
      file = buildServerExport(interaction.guild, authorId, format);
      label = "Full Server";
    } else if (sub === "channels") {
      file = buildChannelsExport(interaction.guild, authorId, format);
      label = "Channel Palette";
    } else {
      file = buildRolesExport(interaction.guild, authorId, format);
      label = "Role Palette";
    }

    await interaction.editReply({
      content: `Exported **${label}** from **${interaction.guild.name}** as \`${format.toUpperCase()}\`.`,
      files: [file],
    });
  },
};
