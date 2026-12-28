import {
  Client,
  GatewayIntentBits,
  Events,
  ActivityType,
  SlashCommandBuilder,
} from "discord.js";

import { config } from "../../config/env.js";
import { registerCommands, registry } from "../commands/registerCommands.js";
import { EventLoader } from "../loader/EventLoader.js";
import { commandExecutor } from "../commands/CommandExecutor.js";
import { ServerConfig } from "../config/ServerConfig.js";
import { ShieldService } from "../../modules/security/ShieldService.js";

export class StarlightClient extends Client {
  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
      ],
    });
  }

  async start() {
    console.log("[BOOT] start() entered");
    registerCommands();

    const eventLoader = new EventLoader(this);
    await eventLoader.load();

    this.once(Events.ClientReady, async client => {
      console.log(`🌌 ${client.user.tag} is online!`);

      const slashCommands = registry
        .getAll()
        .filter(command => command.slash)
        .map(command =>
          command.buildSlashCommand?.().toJSON() ??
          new SlashCommandBuilder()
            .setName(command.name)
            .setDescription(command.description)
            .toJSON()
        );

      await client.application.commands.set(slashCommands);
      console.log(`✅ Registered ${slashCommands.length} slash commands.`);

      client.user.setPresence({
        activities: [{ name: "Genesis v0.2.0", type: ActivityType.Playing }],
        status: "online",
      });
    });

    this.on(Events.GuildMemberAdd, member => {
      void ShieldService.handleJoin(member).catch(error => console.error("[Shield] join handler failed:", error));
    });

    this.on(Events.MessageCreate, async message => {
      if (message.author.bot) return;
      await ShieldService.handleMessage(message).catch(error => console.error('[Shield] message handler failed:', error));

      const content = message.content.trim();
      const botId = this.user?.id;
      const mentionPattern = botId
        ? new RegExp(`^<@!?${botId}>\\s*`)
        : null;
      const mentionMatch = mentionPattern ? content.match(mentionPattern) : null;

      let prefix = "s!";
      if (message.guild) {
        prefix = await ServerConfig.getPrefix(message.guild.id);
      }

      if (!mentionMatch && !content.startsWith(prefix)) return;

      const commandText = mentionMatch
        ? content.slice(mentionMatch[0].length).trim()
        : content.slice(prefix.length).trim();

      if (!commandText) return;

      const args = commandText.split(/\s+/);
      const commandName = args.shift()?.toLowerCase();
      if (!commandName) return;

      const command = registry.get(commandName);
      if (!command || !command.prefix) return;

      await commandExecutor.execute(command, { message, args });
    });

    console.log("[BOOT] calling Discord login");
    await this.login(config.token);
    console.log("[BOOT] login promise resolved");
  }
}
