import type { Guild, GuildMember, User } from "discord.js";

export interface VariableContext {
  user: User;
  guild: Guild | null;
  channel?: { id?: string; name?: string | null; createdTimestamp?: number | null } | null;
}

function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}
function date(value?: number | null): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString();
}
function pick(value: string): string {
  const options = value.split("|").map(x => x.trim()).filter(Boolean);
  return options.length ? options[Math.floor(Math.random() * options.length)] : "";
}

export function resolveVariables(input: string, context: VariableContext): string {
  const { user, guild, channel } = context;
  const member: GuildMember | undefined = guild?.members.cache.get(user.id);
  const members = guild?.members.cache;
  const humans = members?.filter(m => !m.user.bot);
  const humansCount = humans?.size ?? Math.max(0, (guild?.memberCount ?? 0) - (members?.filter(m => m.user.bot).size ?? 0));
  const botsCount = members?.filter(m => m.user.bot).size ?? 0;
  const boostCount = guild?.premiumSubscriptionCount ?? 0;
  const boostLevel = guild?.premiumTier ?? 0;
  const nextRequired = ([2, 15, 30] as number[])[boostLevel] ?? 0;
  const randomMember = members?.size ? members.at(Math.floor(Math.random() * members.size)) : undefined;
  const randomHuman = humans?.size ? humans.at(Math.floor(Math.random() * humans.size)) : undefined;
  const now = new Date();

  const values: Record<string, string> = {
    "{user}": `<@${user.id}>`, "{user_tag}": user.tag, "{user_name}": user.username,
    "{user_avatar}": user.displayAvatarURL(), "{user_discrim}": user.discriminator === "0" ? "" : user.discriminator,
    "{user_id}": user.id, "{user_nick}": member?.nickname ?? user.globalName ?? user.username,
    "{user_joindate}": date(member?.joinedTimestamp), "{user_createdate}": date(user.createdTimestamp),
    "{user_displaycolor}": member?.displayHexColor ?? "#000000", "{user_boostsince}": date(member?.premiumSinceTimestamp),
    "{user_balance}": "{user_balance}", "{user_balance_locale}": "{user_balance_locale}",
    "{user_item}": "{user_item}", "{user_item_count}": "{user_item_count}", "{user_inventory}": "{user_inventory}",
    "{server_prefix}": "S!", "{server_currency}": "{server_currency}",
    "{server_name}": guild?.name ?? "", "{server_id}": guild?.id ?? "",
    "{server_membercount}": String(guild?.memberCount ?? members?.size ?? 0),
    "{server_membercount_ordinal}": ordinal(guild?.memberCount ?? members?.size ?? 0),
    "{server_membercount_nobots}": String(humansCount), "{server_membercount_nobots_ordinal}": ordinal(humansCount),
    "{server_botcount}": String(botsCount), "{server_botcount_ordinal}": ordinal(botsCount),
    "{server_icon}": guild?.iconURL() ?? "", "{server_rolecount}": String(guild?.roles.cache.size ?? 0),
    "{server_channelcount}": String(guild?.channels.cache.size ?? 0),
    "{server_randommember}": randomMember ? `<@${randomMember.id}>` : "",
    "{server_randommember_tag}": randomMember?.user.tag ?? "",
    "{server_randommember_nobots}": randomHuman ? `<@${randomHuman.id}>` : "",
    "{server_owner}": guild?.ownerId ? `<@${guild.ownerId}>` : "", "{server_owner_id}": guild?.ownerId ?? "",
    "{server_createdate}": date(guild?.createdTimestamp),
    "{server_boostlevel}": String(boostLevel), "{server_boostcount}": String(boostCount),
    "{server_nextboostlevel}": String(Math.min(3, boostLevel + 1)),
    "{server_nextboostlevel_required}": String(nextRequired),
    "{server_nextboostlevel_until_required}": String(Math.max(0, nextRequired - boostCount)),
    "{channel}": channel?.id ? `<#${channel.id}>` : "", "{channel_name}": channel?.name ?? "",
    "{channel_createdate}": date(channel?.createdTimestamp),
    "{message_link}": "{message_link}", "{message_id}": "{message_id}", "{message_content}": "{message_content}",
    "{date}": now.toLocaleDateString(), "{newline}": "\n", "{$n}": "\n",
    "{user.mention}": `<@${user.id}>`, "{user.name}": user.username, "{user.username}": user.username,
    "{user.id}": user.id, "{user.avatar}": user.displayAvatarURL(),
    "{server}": guild?.name ?? "", "{server.name}": guild?.name ?? "", "{server.id}": guild?.id ?? "",
    "{server.membercount}": String(guild?.memberCount ?? members?.size ?? 0),
    "{membercount}": String(guild?.memberCount ?? members?.size ?? 0),
    "{channel.id}": channel?.id ?? "", "{channel.name}": channel?.name ?? "",
    "{timestamp}": `<t:${Math.floor(now.getTime() / 1000)}:F>`, "{time}": now.toLocaleTimeString(),
  };

  let output = input;
  output = output.replace(/\{(choose|choice|lockedchoose|lockedchoice|random):([^{}]+)\}/gi,
    (_m, _fn: string, options: string) => pick(options));
  output = output.replace(/\{range:\s*(-?\d+)\s*(?:-|,|\.\.)\s*(-?\d+)\s*\}/gi,
    (_m, a: string, b: string) => {
      const low = Number(a), high = Number(b);
      if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || high < low || high - low > 1000000) return "";
      return String(Math.floor(Math.random() * (high - low + 1)) + low);
    });
  output = output.replace(/\{upper:([^{}]*)\}/gi, (_m, v: string) => v.toUpperCase());
  output = output.replace(/\{lower:([^{}]*)\}/gi, (_m, v: string) => v.toLowerCase());
  for (const [key, value] of Object.entries(values)) {
    output = output.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), () => value);
  }
  // Economy, permissions and message actions stay literal until their real systems exist.
  return output;
}
