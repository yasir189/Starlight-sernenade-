import type {
  ChatInputCommandInteraction,
  Message,
  SlashCommandBuilder,
  SlashCommandSubcommandsOnlyBuilder,
  PermissionResolvable,
} from "discord.js";

export type CommandCategory = "Core" | "Moderation" | "Community" | "Utility" | "Fun" | "Other";

export interface CommandContext {
  message?: Message;
  interaction?: ChatInputCommandInteraction;
  args: string[];
}

export interface Command {
  name: string;
  description: string;
  category?: CommandCategory;

  aliases?: string[];

  slash?: boolean;
  prefix?: boolean;
  text?: boolean;

  cooldown?: number;

  permissions?: PermissionResolvable[];

  buildSlashCommand?: () =>
    | SlashCommandBuilder
    | SlashCommandSubcommandsOnlyBuilder
    | ReturnType<SlashCommandBuilder["addStringOption"]>;

  execute(context: CommandContext): Promise<void>;
}
