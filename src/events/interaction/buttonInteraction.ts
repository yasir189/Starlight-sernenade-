import { EmbedBuilder, Interaction } from "discord.js";
import { createControlCenter } from "../../modules/core/dashboard/controlCenter.js";
import { controlCenterButtons } from "../../modules/core/interactions/controlCenterButtons.js";
import { registry } from "../../core/commands/registerCommands.js";
import { handleEmbedButton } from "../../modules/embeds/EmbedInteractions.js";
import { handleServerManagerButton } from "../../modules/servermanager/builder.js";

export default {
  name: "buttonInteraction",

  async execute(interaction: Interaction) {
    if (!interaction.isButton()) return;

    if (interaction.customId.startsWith("sm:")) {
      await handleServerManagerButton(interaction);
      return;
    }
    if (interaction.customId.startsWith("embed:")) {
      await handleEmbedButton(interaction);
      return;
    }

    const button = interaction;

    try {
      if (!button.guild) {
        await button.reply({
          content: "Use this dashboard inside a server.",
          ephemeral: true,
        });
        return;
      }

      if (button.customId === "home") {
        await button.update(createControlCenter(button.guild));
        return;
      }

      const guild = button.guild;
      const channels = guild.channels.cache;
      const roles = guild.roles.cache;

      let title = "";
      let description = "";

      switch (button.customId) {
        case "security":
          title = "🛡 Security Workspace";
          description = [
            "**Available now**",
            "• Timeout moderation command",
            "• Permission checks on protected commands",
            "• Server prefix configuration permissions",
            "",
            "**Still to build**",
            "• Warning history and moderation logs",
            "• Automated anti-spam protections",
            "• Configurable security rules",
          ].join("\n");
          break;

        case "community":
          title = "👥 Community Workspace";
          description = [
            "**Current foundation**",
            "• Interactive server control center",
            "• Help and server information commands",
            "• Configurable command prefix",
            "",
            "**Planned integrations**",
            "• Welcome and farewell messages",
            "• Reaction and self-assignable roles",
            "• Tickets, leveling and giveaways",
            "",
            "Planned features are not active yet.",
          ].join("\n");
          break;

        case "analytics":
          title = "📊 Server Analytics";
          description = [
            `**Members:** ${guild.memberCount.toLocaleString()}`,
            `**Roles:** ${roles.size.toLocaleString()}`,
            `**Channels:** ${channels.size.toLocaleString()}`,
            `**Categories:** ${channels.filter(c => c.type === 4).size}`,
            `**Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>`,
            "",
            "These are current Discord server statistics.",
          ].join("\n");
          break;

        case "modules": {
          title = "📦 Command & Module Registry";
          const commands = registry.getAll();
          description = commands.length
            ? `**Registered commands: ${commands.length}**\n${commands
                .map(command => `• \`${command.name}\` — ${command.description}`)
                .join("\n")
                .slice(0, 3500)}`
            : "No commands are registered yet.";
          break;
        }

        default:
          await button.reply({
            content: "Unknown dashboard button.",
            ephemeral: true,
          });
          return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x7c3aed)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: "Starlight Sernenade • Control Center" })
        .setTimestamp();

      await button.update({
        embeds: [embed],
        components: controlCenterButtons(),
      });
    } catch (error) {
      console.error("Dashboard button error:", error);

      if (!button.replied && !button.deferred) {
        await button.reply({
          content: "Dashboard error. Check the Termux logs.",
          ephemeral: true,
        }).catch(() => {});
      }
    }
  },
};
