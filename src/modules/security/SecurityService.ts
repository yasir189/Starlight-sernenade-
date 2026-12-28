import {
  GuildMember,
  PermissionFlagsBits,
  User,
} from "discord.js";

export class SecurityService {
  static canModerate(
    moderator: GuildMember,
    target: GuildMember
  ): boolean {
    if (
      !moderator.permissions.has(PermissionFlagsBits.ModerateMembers)
    ) {
      return false;
    }

    if (target.id === moderator.id) return false;
    if (target.id === target.guild.ownerId) return false;

    return moderator.roles.highest.comparePositionTo(
      target.roles.highest
    ) > 0;
  }

  static async timeout(
    moderator: GuildMember,
    target: GuildMember,
    durationMs: number,
    reason?: string
  ): Promise<boolean> {
    if (!this.canModerate(moderator, target)) {
      return false;
    }

    if (!target.moderatable) {
      return false;
    }

    await target.timeout(durationMs, reason);
    return true;
  }

  static async kick(
    moderator: GuildMember,
    target: GuildMember,
    reason?: string
  ): Promise<boolean> {
    if (!this.canModerate(moderator, target)) {
      return false;
    }

    if (!target.kickable) {
      return false;
    }

    await target.kick(reason);
    return true;
  }

  static async ban(
    moderator: GuildMember,
    target: GuildMember,
    reason?: string
  ): Promise<boolean> {
    if (!this.canModerate(moderator, target)) {
      return false;
    }

    if (!target.bannable) {
      return false;
    }

    await target.ban({ reason });
    return true;
  }

  static async warn(
    user: User,
    reason: string
  ): Promise<void> {
    console.log(
      `[WARN] ${user.tag} (${user.id}): ${reason}`
    );
  }
}
