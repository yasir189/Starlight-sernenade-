import { CommandRegistry } from "../registry/CommandRegistry.js";
import type { Command, CommandCategory } from "../../types/Command.js";
import { shieldCommand } from "../../modules/security/commands/shield.js";
import { moderationExtras } from "../../modules/security/commands/moderationExtras.js";
import { moderationCommands } from "../../modules/security/commands/moderation.js";
import { setupCommand } from "../../modules/core/commands/setup.js";
import { pingCommand } from "../../modules/core/commands/ping.js";
import { helpCommand } from "../../modules/core/commands/help.js";
import { prefixCommand } from "../../modules/core/commands/prefix.js";
import { timeoutCommand } from "../../modules/security/commands/timeout.js";
import { calculateCommand } from "../../modules/utility/commands/calculate.js";
import { avatarCommand } from "../../modules/utility/commands/avatar.js";
import { serverInfoCommand } from "../../modules/utility/commands/serverinfo.js";
import { uptimeCommand } from "../../modules/utility/commands/uptime.js";
import { channelInfoCommand } from "../../modules/utility/commands/channelinfo.js";
import { channelBackupCommand } from "../../modules/utility/commands/channelbackup.js";
import { chooseCommand } from "../../modules/utility/commands/choose.js";
import { coinflipCommand } from "../../modules/utility/commands/coinflip.js";
import { eightBallCommand } from "../../modules/utility/commands/eightball.js";
import { pollCommand } from "../../modules/utility/commands/poll.js";
import { roleInfoCommand } from "../../modules/utility/commands/roleinfo.js";
import { serverIconCommand } from "../../modules/utility/commands/servericon.js";
import { userInfoCommand } from "../../modules/utility/commands/userinfo.js";
import { roleListCommand } from "../../modules/utility/commands/rolelist.js";
import { channelCountCommand } from "../../modules/utility/commands/channelcount.js";
import { memberCountCommand } from "../../modules/utility/commands/membercount.js";
import { embedCommand } from "../../modules/embeds/commands/embed.js";
import { rollCommand } from "../../modules/utility/commands/roll.js";
import { rpsCommand } from "../../modules/utility/commands/rps.js";
import { reverseCommand } from "../../modules/utility/commands/reverse.js";
import { serverBuilder, studioLibrary } from "../../modules/studio/index.js";
import { exportCommand } from "../../modules/studio/commands/export.js";

export const registry = new CommandRegistry();

function add(command: Command, category: CommandCategory): void {
  command.category = category;
  registry.register(command);
}

export function registerCommands(): void {
  // Prevent duplicate registration when startup is invoked more than once.
  if (registry.getAll().length > 0) return;

  add(setupCommand, "Core");
  add(pingCommand, "Core");
  add(helpCommand, "Core");
  add(prefixCommand, "Core");

  add(timeoutCommand, "Moderation");
  for (const command of moderationCommands) add(command, "Moderation");
  for (const command of moderationExtras) add(command, "Moderation");
  add(shieldCommand, "Moderation");

  add(pollCommand, "Community");

  add(chooseCommand, "Fun");
  add(coinflipCommand, "Fun");
  add(eightBallCommand, "Fun");
  add(rollCommand, "Fun");
  add(rpsCommand, "Fun");

  add(calculateCommand, "Utility");
  add(avatarCommand, "Utility");
  add(serverInfoCommand, "Utility");
  add(uptimeCommand, "Utility");
  add(userInfoCommand, "Utility");
  add(roleInfoCommand, "Utility");
  add(channelInfoCommand, "Utility");
  add(channelBackupCommand, "Utility");
  add(serverIconCommand, "Utility");
  add(roleListCommand, "Utility");
  add(channelCountCommand, "Utility");
  add(memberCountCommand, "Utility");
  add(embedCommand, "Utility");
  add(reverseCommand, "Utility");
  add(serverBuilder, "Utility");
  add(studioLibrary, "Utility");
  add(exportCommand, "Utility");

  console.log(`🌌 Registered ${registry.getAll().length} commands.`);
}
