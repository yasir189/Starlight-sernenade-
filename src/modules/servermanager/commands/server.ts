import {
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { Command, CommandContext } from "../../../types/Command.js";
import { builtInTemplates, getBuiltInTemplate } from "../catalog.js";
import { startServerBuilder } from "../builder.js";

const featureLabels: Record<string, string> = {
  announcements: "Announcements layout",
  events: "Events layout",
  suggestions: "Suggestions channel",
  voice_rooms: "Voice rooms",
  support_layout: "Support layout (no ticket automation yet)",
};

async function sendEmbed(ctx: CommandContext, embed: EmbedBuilder): Promise<void> {
  if (ctx.interaction) {
    await ctx.interaction.reply({
      embeds: [embed],
      flags: MessageFlags.Ephemeral,
    });
  } else if (ctx.message) {
    await ctx.message.reply({ embeds: [embed] });
  }
}

function buildTemplateList(): EmbedBuilder {
  const lines = builtInTemplates.map(item => {
    const channelCount = item.categories.reduce(
      (sum, current) => sum + current.channels.length,
      0,
    );

    return [
      `**${item.name}**`,
      `${item.description}`,
      `\`${item.id}\` · ${item.categories.length} categories · ${channelCount} channels`,
    ].join("\n");
  });

  return new EmbedBuilder()
    .setColor(0x7c3aed)
    .setTitle("🌌 Starlight Server Templates")
    .setDescription(lines.join("\n\n"))
    .setFooter({
      text: "Use /server preview or s!server preview <template-id>",
    });
}

function buildTemplatePreview(id: string): EmbedBuilder | undefined {
  const blueprint = getBuiltInTemplate(id);
  if (!blueprint) return undefined;

  const channelCount = blueprint.categories.reduce(
    (sum, current) => sum + current.channels.length,
    0,
  );

  const roles = blueprint.roles
    .map(item => `• ${item.name}`)
    .join("\n");

  const layout = blueprint.categories.map(current => {
    const channels = current.channels
      .map(item => {
        const prefix = item.type === "voice" || item.type === "stage" ? "🔊" : "#";
        const visibility = item.visibility === "public"
          ? ""
          : ` · ${item.visibility}`;
        return `  ${prefix} ${item.name}${visibility}`;
      })
      .join("\n");

    return `**${current.name}**\n${channels}`;
  }).join("\n\n");

  const features = blueprint.features
    .map(item => `• ${featureLabels[item] ?? item}`)
    .join("\n") || "No optional modules selected.";

  return new EmbedBuilder()
    .setColor(blueprint.accentColor)
    .setTitle(`🌌 ${blueprint.name}`)
    .setDescription(blueprint.description)
    .addFields(
      {
        name: `Roles (${blueprint.roles.length})`,
        value: roles.slice(0, 1024) || "None",
        inline: true,
      },
      {
        name: `Structure (${channelCount} channels)`,
        value: layout.slice(0, 1024) || "No channels",
      },
      {
        name: "Included modules",
        value: features.slice(0, 1024),
      },
    )
    .setFooter({
      text: "Preview only · Building and applying templates are not enabled yet",
    });
}

export const serverManagerCommand: Command = {
  name: "server",
  description: "Browse and preview Starlight server templates",
  slash: true,
  prefix: true,
  cooldown: 3,
  permissions: [PermissionFlagsBits.ManageGuild],

  buildSlashCommand: () => new SlashCommandBuilder()
    .setName("server")
    .setDescription("Starlight Server Manager")
    .addSubcommand(subcommand => subcommand
      .setName("templates")
      .setDescription("Browse the built-in server templates"))
    .addSubcommand(subcommand => subcommand
      .setName("preview")
      .setDescription("Preview a built-in server template")
      .addStringOption(option => option
        .setName("template")
        .setDescription("Choose a template")
        .setRequired(true)
        .addChoices(...builtInTemplates.map(item => ({
          name: item.name,
          value: item.id,
        })))))
    .addSubcommand(subcommand => subcommand
      .setName("builder")
      .setDescription("Open the interactive server template builder")),

  async execute(ctx) {
    const guild = ctx.interaction?.guild ?? ctx.message?.guild;

    if (!guild) {
      const embed = new EmbedBuilder()
        .setColor(0xef4444)
        .setTitle("Server Manager")
        .setDescription("Use this command inside a Discord server.");
      await sendEmbed(ctx, embed);
      return;
    }

    const action =
      ctx.interaction?.options.getSubcommand(false) ??
      ctx.args[0]?.toLowerCase() ??
      "templates";

    if (action === "builder") {
      await startServerBuilder(ctx);
      return;
    }

    if (action === "templates") {
      await sendEmbed(ctx, buildTemplateList());
      return;
    }

    if (action === "preview") {
      const id =
        ctx.interaction?.options.getString("template") ??
        ctx.args[1]?.toLowerCase();

      if (!id) {
        const embed = new EmbedBuilder()
          .setColor(0xf59e0b)
          .setTitle("Choose a template")
          .setDescription(
            "Use `/server preview` and select a template, or use `s!server preview gaming-hub`.",
          );
        await sendEmbed(ctx, embed);
        return;
      }

      const preview = buildTemplatePreview(id);

      if (!preview) {
        const embed = new EmbedBuilder()
          .setColor(0xef4444)
          .setTitle("Template not found")
          .setDescription("Use `/server templates` to see the available template IDs.");
        await sendEmbed(ctx, embed);
        return;
      }

      await sendEmbed(ctx, preview);
      return;
    }

    const help = new EmbedBuilder()
      .setColor(0x7c3aed)
      .setTitle("Server Manager")
      .setDescription(
        "**Available now**\n" +
        "• `/server templates` — browse templates\n" +
        "• `/server preview` — preview a template\n\n" +
        "Prefix examples: `s!server templates` and `s!server preview gaming-hub`",
      );

    await sendEmbed(ctx, help);
  },
};
