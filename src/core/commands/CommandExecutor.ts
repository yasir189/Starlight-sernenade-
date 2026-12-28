import type { Command, CommandContext } from "../../types/Command.js";

export class CommandExecutor {
  private cooldowns = new Map<string, number>();

  private async reply(context: CommandContext, content: string) {
    if (context.interaction) {
      if (context.interaction.deferred || context.interaction.replied) {
        await context.interaction.editReply(content);
      } else {
        await context.interaction.reply({ content, ephemeral: true });
      }
    } else if (context.message) {
      await context.message.reply(content);
    }
  }

  async execute(command: Command, context: CommandContext): Promise<void> {
    const userId = context.interaction?.user.id ?? context.message?.author.id;
    if (!userId) return;

    // Fail closed: commands requiring permissions must have verifiable permissions.
    if (command.permissions?.length) {
      const permissions = context.interaction
        ? context.interaction.memberPermissions
        : context.message?.member?.permissions;

      if (
        !permissions ||
        !command.permissions.every(permission => permissions.has(permission))
      ) {
        await this.reply(context, "❌ You don't have permission to use this command.");
        return;
      }
    }

    if (command.cooldown && command.cooldown > 0) {
      const key = `${command.name}:${userId}`;
      const now = Date.now();
      const expires = this.cooldowns.get(key) ?? 0;

      if (expires > now) {
        const seconds = Math.ceil((expires - now) / 1000);
        await this.reply(context, `⏳ Please wait **${seconds}s** before using this command again.`);
        return;
      }

      this.cooldowns.set(key, now + command.cooldown * 1000);
    }

    try {
      await command.execute(context);
    } catch (error) {
      console.error(`❌ Command "${command.name}" failed:`, error);
      await this.reply(context, "❌ Something went wrong while executing this command.");
    }
  }
}

export const commandExecutor = new CommandExecutor();
