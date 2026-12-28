import {
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { Command } from "../../../types/Command.js";
import { EmbedStore } from "../EmbedStore.js";
import {
  buildEditorComponents,
  renderSavedEmbed,
} from "../EmbedInteractions.js";

export const embedCommand: Command = {
  name: "embed",
  description: "Create and manage reusable server embeds",
  aliases: ["embeds"],
  slash: true,
  prefix: true,
  cooldown: 2,
  permissions: [PermissionFlagsBits.ManageGuild],

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("embed")
      .setDescription("Create and manage reusable server embeds")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand(sub =>
        sub.setName("create").setDescription("Create a saved embed")
          .addStringOption(option =>
            option.setName("name").setDescription("Embed name")
              .setRequired(true).setMaxLength(16),
          ),
      )
      .addSubcommand(sub =>
        sub.setName("edit").setDescription("Open the embed editor")
          .addStringOption(option =>
            option.setName("name").setDescription("Embed name")
              .setRequired(true).setMaxLength(16),
          ),
      )
      .addSubcommand(sub =>
        sub.setName("show").setDescription("Show a saved embed")
          .addStringOption(option =>
            option.setName("name").setDescription("Embed name")
              .setRequired(true).setMaxLength(16),
          ),
      )
      .addSubcommand(sub =>
        sub.setName("delete").setDescription("Delete a saved embed")
          .addStringOption(option =>
            option.setName("name").setDescription("Embed name")
              .setRequired(true).setMaxLength(16),
          ),
      )
      .addSubcommand(sub =>
        sub.setName("list").setDescription("List saved embeds"),
      ),

  async execute(context) {
    const interaction = context.interaction;
    const message = context.message;
    const guild = interaction?.guild ?? message?.guild;

    if (!guild) {
      if (interaction) {
        await interaction.reply({
          content: "Use this command inside a server.",
          ephemeral: true,
        });
      } else if (message) {
        await message.reply("Use this command inside a server.");
      }
      return;
    }

    const canManage = interaction
      ? interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
      : message?.member?.permissions.has(PermissionFlagsBits.ManageGuild);

    if (!canManage) {
      const content = "You need Manage Server permission to manage embeds.";
      if (interaction) await interaction.reply({ content, ephemeral: true });
      else await message?.reply(content);
      return;
    }

    const subcommand = interaction
      ? interaction.options.getSubcommand()
      : (context.args[0] ?? "help").toLowerCase();

    const name = interaction
      ? interaction.options.getString("name")
      : context.args[1];

    const reply = async (content: string) => {
      if (interaction) await interaction.reply({ content, ephemeral: true });
      else await message?.reply(content);
    };

    try {
      if (subcommand === "create" || subcommand === "edit") {
        if (!name) {
          await reply("Usage: `s!embed create <name>` or `s!embed edit <name>`");
          return;
        }

        let saved = EmbedStore.get(guild.id, name);

        if (subcommand === "create") {
          if (saved) {
            await reply(`Embed \`${name}\` already exists. Use \`s!embed edit ${name}\`.`);
            return;
          }
          saved = EmbedStore.create(guild.id, name);
        } else if (!saved) {
          await reply(`Embed \`${name}\` wasn't found. Create it first.`);
          return;
        }

        const user = interaction?.user ?? message!.author;
        const channel = interaction?.channel ?? message!.channel;
        const preview = renderSavedEmbed(
          saved,
          user,
          guild,
          channel as { id?: string; name?: string } | null,
        );

        if (interaction) {
          await interaction.reply({
            content: `**Embed Editor:** \`${saved.name}\`\nChoose a section below. Changes save automatically.`,
            embeds: [preview],
            components: buildEditorComponents(saved.name),
            ephemeral: true,
          });
        } else {
          await message!.reply({
            content: `**Embed Editor:** \`${saved.name}\`\nChoose a section below. Changes save automatically.`,
            embeds: [preview],
            components: buildEditorComponents(saved.name),
          });
        }
        return;
      }

      if (subcommand === "list") {
        const embeds = EmbedStore.list(guild.id);
        await reply(
          embeds.length
            ? `**Saved embeds (${embeds.length}):** ${embeds.map(item => `\`${item.name}\``).join(", ")}`
            : "No saved embeds yet. Use `s!embed create <name>`.",
        );
        return;
      }

      if (!name) {
        await reply("Provide an embed name. Example: `s!embed show welcome`");
        return;
      }

      const saved = EmbedStore.get(guild.id, name);

      if (subcommand === "show") {
        if (!saved) {
          await reply(`Embed \`${name}\` wasn't found.`);
          return;
        }

        const user = interaction?.user ?? message!.author;
        const channel = interaction?.channel ?? message!.channel;
        const embed = renderSavedEmbed(
          saved,
          user,
          guild,
          channel as { id?: string; name?: string } | null,
        );

        if (interaction) {
          await interaction.reply({ embeds: [embed], ephemeral: true });
        } else {
          await message!.reply({ embeds: [embed] });
        }
        return;
      }

      if (subcommand === "delete") {
        if (!EmbedStore.delete(guild.id, name)) {
          await reply(`Embed \`${name}\` wasn't found.`);
          return;
        }
        await reply(`Deleted saved embed \`${name}\`.`);
        return;
      }

      await reply(
        "Commands: `create <name>`, `edit <name>`, `show <name>`, `list`, `delete <name>`.",
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown error";
      await reply(`Embed command failed: ${reason}`);
    }
  },
};
