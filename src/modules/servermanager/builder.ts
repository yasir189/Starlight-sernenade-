import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  type ButtonInteraction,
  type Guild,
  type PermissionResolvable,
} from "discord.js";

import type { CommandContext } from "../../types/Command.js";
import { builtInTemplates, getBuiltInTemplate } from "./catalog.js";
import type { ServerBlueprint } from "./blueprint.js";
import { saveDraft } from "./store.js";

function button(label: string, customId: string, style = ButtonStyle.Secondary) {
  return new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style);
}

function pickerRows() {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];

  for (let i = 0; i < builtInTemplates.length; i += 4) {
    const row = new ActionRowBuilder<ButtonBuilder>();
    row.addComponents(
      ...builtInTemplates.slice(i, i + 4).map(item =>
        button(item.name, `sm:pick:${item.id}`),
      ),
    );
    rows.push(row);
  }

  return rows;
}

function pickerEmbed() {
  return new EmbedBuilder()
    .setColor(0x7c3aed)
    .setTitle("🌌 ST★ Server Creator")
    .setDescription(
      "Choose a starting blueprint for your server.\n\n" +
      "You can preview it, save it as a draft, or start building after confirmation.",
    )
    .setFooter({ text: "Starlight Serenade · Server Manager" });
}

export async function startServerBuilder(ctx: CommandContext): Promise<void> {
  const payload = {
    embeds: [pickerEmbed()],
    components: pickerRows(),
    flags: MessageFlags.Ephemeral as const,
  };

  if (ctx.interaction) {
    await ctx.interaction.reply(payload);
  } else if (ctx.message) {
    await ctx.message.reply({
      embeds: payload.embeds,
      components: payload.components,
    });
  }
}

function previewEmbed(blueprint: ServerBlueprint) {
  const channelCount = blueprint.categories.reduce(
    (sum, category) => sum + category.channels.length,
    0,
  );

  const roleText = blueprint.roles
    .map(role => `• ${role.name}`)
    .join("\n");

  const layout = blueprint.categories.map(category => {
    const channels = category.channels
      .map(channel => {
        const icon =
          channel.type === "voice" || channel.type === "stage" ? "🔊" : "#";
        const visibility =
          channel.visibility === "public" ? "" : ` · ${channel.visibility}`;
        return `${icon} ${channel.name}${visibility}`;
      })
      .join("\n");

    return `**${category.name}**\n${channels}`;
  }).join("\n\n");

  return new EmbedBuilder()
    .setColor(blueprint.accentColor)
    .setTitle(`🌌 ${blueprint.name}`)
    .setDescription(
      `${blueprint.description}\n\n` +
      `**${blueprint.roles.length} roles · ${blueprint.categories.length} categories · ${channelCount} channels**`,
    )
    .addFields(
      { name: "Roles", value: roleText.slice(0, 1024) || "None" },
      { name: "Server layout", value: layout.slice(0, 1024) || "Empty" },
      {
        name: "Modules",
        value: blueprint.features.join(", ") || "No optional modules",
      },
    )
    .setFooter({
      text: "Preview only · Nothing has been created yet",
    });
}

function previewRows(id: string) {
  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      button("Save draft", `sm:save:${id}`, ButtonStyle.Secondary),
      button("Build server", `sm:build:${id}`, ButtonStyle.Success),
      button("Back to templates", "sm:back", ButtonStyle.Secondary),
    ),
  ];
}

function confirmationRows(id: string) {
  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      button("Confirm build", `sm:confirm:${id}`, ButtonStyle.Success),
      button("Cancel", "sm:back", ButtonStyle.Danger),
    ),
  ];
}

async function buildBlueprint(
  guild: Guild,
  blueprint: ServerBlueprint,
  interaction: ButtonInteraction,
): Promise<void> {
  const botMember = guild.members.me ?? await guild.members.fetchMe();

  if (
    !botMember.permissions.has(PermissionFlagsBits.ManageChannels) ||
    !botMember.permissions.has(PermissionFlagsBits.ManageRoles)
  ) {
    await interaction.editReply(
      "❌ I need **Manage Channels** and **Manage Roles** permissions to build this layout.",
    );
    return;
  }

  let createdRoles = 0;
  let createdCategories = 0;
  let createdChannels = 0;
  let skipped = 0;
  const errors: string[] = [];

  const roleMap = new Map<string, string>();

  // Create or reuse roles. Permissions come only from the validated blueprint.
  for (const roleData of blueprint.roles) {
    try {
      let role = guild.roles.cache.find(item => item.name === roleData.name);

      if (!role) {
        const permissions = roleData.permissions as PermissionResolvable[];

        role = await guild.roles.create({
          name: roleData.name,
          color: roleData.color ?? 0x7c3aed,
          hoist: roleData.hoist ?? false,
          mentionable: roleData.mentionable ?? false,
          permissions,
          reason: "Starlight Server Manager template build",
        });

        createdRoles++;
      } else {
        skipped++;
      }

      roleMap.set(roleData.key, role.id);
    } catch (error) {
      errors.push(`Role ${roleData.name}: ${String(error).slice(0, 120)}`);
    }
  }

  // Private/staff channels need a staff role. Create a safe one if absent.
  let staffRoleId = [...roleMap.entries()].find(([key]) =>
    /staff|moderator|mod-team|team/.test(key),
  )?.[1];

  if (!staffRoleId) {
    try {
      let staffRole = guild.roles.cache.find(role => role.name === "Staff");

      if (!staffRole) {
        staffRole = await guild.roles.create({
          name: "Staff",
          color: 0x7c3aed,
          permissions: [],
          reason: "Starlight Server Manager private channel access",
        });
        createdRoles++;
      }

      staffRoleId = staffRole.id;
    } catch (error) {
      errors.push(`Staff access role: ${String(error).slice(0, 120)}`);
    }
  }

  const channelTypes: Record<string, ChannelType> = {
    text: ChannelType.GuildText,
    announcement: ChannelType.GuildAnnouncement,
    voice: ChannelType.GuildVoice,
    stage: ChannelType.GuildStageVoice,
    forum: ChannelType.GuildForum,
  };

  let processed = 0;

  for (const categoryData of blueprint.categories) {
    let categoryId: string | undefined;

    try {
      const existingCategory = guild.channels.cache.find(channel =>
        channel.type === ChannelType.GuildCategory &&
        channel.name === categoryData.name,
      );

      if (existingCategory) {
        categoryId = existingCategory.id;
        skipped++;
      } else {
        const category = await guild.channels.create({
          name: categoryData.name,
          type: ChannelType.GuildCategory,
          reason: "Starlight Server Manager template build",
        });

        categoryId = category.id;
        createdCategories++;
      }
    } catch (error) {
      errors.push(`Category ${categoryData.name}: ${String(error).slice(0, 120)}`);
      continue;
    }

    for (const channelData of categoryData.channels) {
      processed++;

      try {
        const existing = guild.channels.cache.find(channel =>
          channel.name === channelData.name &&
          channel.parentId === categoryId,
        );

        if (existing) {
          skipped++;
          continue;
        }

        const overwrites: Array<Record<string, unknown>> = [];

        if (channelData.visibility === "public") {
          overwrites.push({
            id: guild.id,
            allow: [PermissionFlagsBits.ViewChannel],
          });
        } else {
          overwrites.push({
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          });

          if (staffRoleId) {
            overwrites.push({
              id: staffRoleId,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.Connect,
                PermissionFlagsBits.Speak,
              ],
            });
          }
        }

        const options: any = {
          name: channelData.name,
          type: channelTypes[channelData.type],
          parent: categoryId,
          permissionOverwrites: overwrites,
          reason: "Starlight Server Manager template build",
        };

        if (
          channelData.topic &&
          ["text", "announcement", "forum"].includes(channelData.type)
        ) {
          options.topic = channelData.topic;
        }

        if (
          channelData.slowmodeSeconds !== undefined &&
          ["text", "announcement"].includes(channelData.type)
        ) {
          options.rateLimitPerUser = channelData.slowmodeSeconds;
        }

        await guild.channels.create(options);
        createdChannels++;
      } catch (error) {
        errors.push(
          `#${channelData.name}: ${String(error).slice(0, 120)}`,
        );
      }

      // Keep Discord updates bounded instead of editing after every channel.
      if (processed % 5 === 0) {
        await interaction.editReply(
          `🌌 **Building ${blueprint.name}**\n` +
          `Roles: ${createdRoles} · Categories: ${createdCategories}\n` +
          `Channels: ${createdChannels} · Skipped: ${skipped}\n` +
          `Progress: ${processed} channels processed`,
        ).catch(() => {});
      }
    }
  }

  const report = new EmbedBuilder()
    .setColor(errors.length ? 0xf59e0b : 0x22c55e)
    .setTitle(errors.length ? "🌌 Build finished with warnings" : "🌌 Server layout created")
    .setDescription(
      `**${blueprint.name}**\n\n` +
      `Roles created: **${createdRoles}**\n` +
      `Categories created: **${createdCategories}**\n` +
      `Channels created: **${createdChannels}**\n` +
      `Existing items skipped: **${skipped}**`,
    )
    .setFooter({
      text: "Existing server content was not deleted or overwritten.",
    });

  if (errors.length) {
    report.addFields({
      name: `Items needing attention (${errors.length})`,
      value: errors.slice(0, 8).join("\n").slice(0, 1024),
    });
  }

  await interaction.editReply({ embeds: [report], components: [] });
}

export async function handleServerManagerButton(
  interaction: ButtonInteraction,
): Promise<void> {
  if (!interaction.customId.startsWith("sm:")) return;

  if (!interaction.guild) {
    await interaction.reply({
      content: "Use the Server Manager inside a server.",
      flags: MessageFlags.Ephemeral as const,
    });
    return;
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: "❌ You need **Manage Server** permission to use this builder.",
      flags: MessageFlags.Ephemeral as const,
    });
    return;
  }

  const guild = interaction.guild;
  const [action, id] = interaction.customId.slice(3).split(":");

  if (action === "back") {
    await interaction.update({
      embeds: [pickerEmbed()],
      components: pickerRows(),
    });
    return;
  }

  if (!id) {
    await interaction.reply({
      content: "Invalid builder selection.",
      flags: MessageFlags.Ephemeral as const,
    });
    return;
  }

  const blueprint = getBuiltInTemplate(id);

  if (!blueprint) {
    await interaction.reply({
      content: "That template could not be found. Start the builder again.",
      flags: MessageFlags.Ephemeral as const,
    });
    return;
  }

  if (action === "pick") {
    await interaction.update({
      embeds: [previewEmbed(blueprint)],
      components: previewRows(id),
    });
    return;
  }

  if (action === "save") {
    try {
      await saveDraft(guild.id, interaction.user.id, id, blueprint);

      await interaction.reply({
        content: `✅ **${blueprint.name}** has been saved as a local draft.`,
        flags: MessageFlags.Ephemeral as const,
      });
    } catch (error) {
      await interaction.reply({
        content: `❌ Could not save draft: ${String(error).slice(0, 300)}`,
        flags: MessageFlags.Ephemeral as const,
      });
    }
    return;
  }

  if (action === "build") {
    await interaction.update({
      embeds: [
        new EmbedBuilder()
          .setColor(0xf59e0b)
          .setTitle("⚠️ Confirm server build")
          .setDescription(
            `You're about to create the **${blueprint.name}** layout in **${guild.name}**.\n\n` +
            "• Existing channels and roles will not be deleted.\n" +
            "• Matching existing items will be skipped.\n" +
            "• No Administrator permission will be granted.\n" +
            "• Some Discord channel types may require extra server settings.",
          ),
      ],
      components: confirmationRows(id),
    });
    return;
  }

  if (action === "confirm") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply(`🌌 Preparing **${blueprint.name}**...`);
    await buildBlueprint(guild, blueprint, interaction);
  }
}
