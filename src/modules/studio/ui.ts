import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder, type ColorResolvable } from "discord.js";
import type { preflight, Receipt } from "./deploy.js";
import type { StudioDesign } from "./types.js";

export interface Session {
  id: string; userId: string; guildId: string; expires: number;
  channels?: StudioDesign; roles?: StudioDesign; perms: boolean; page: number; busy: boolean;
}

export const cid = (action: string, s: Session) => `ss:builder:${action}:${s.id}`;
const button = (s: Session, action: string, label: string, style = ButtonStyle.Secondary, disabled = false) =>
  new ButtonBuilder().setCustomId(cid(action, s)).setLabel(label).setStyle(style).setDisabled(disabled);
const row = (...b: ButtonBuilder[]) => new ActionRowBuilder<ButtonBuilder>().addComponents(b);
const embed = (title: string, body: string, accent = "#5B4B8A") =>
  new EmbedBuilder().setTitle(title).setDescription(body.slice(0, 4000) || "—").setColor(accent as ColorResolvable);
const clip = (lines: string[], max = 3500) => {
  let out = "";
  for (const [i, line] of lines.entries()) {
    if (out.length + line.length > max) return `${out}…and ${lines.length - i} more lines`;
    out += `${line}\n`;
  }
  return out;
};

export const welcome = (s: Session) => ({
  embeds: [embed("✦ Starlight Studio", "Mix a channel palette with a role palette, preview it, then deploy.\n\n**Additive only:** nothing is deleted, renamed or moved.")],
  components: [row(button(s, "start", "Start Building", ButtonStyle.Primary))],
});

export function picker(s: Session, lib: "channels" | "roles", all: StudioDesign[]) {
  const pages = Math.max(1, Math.ceil(all.length / 25));
  s.page = Math.min(Math.max(s.page, 0), pages - 1);
  const chosen = lib === "channels" ? s.channels : s.roles;
  const menu = new StringSelectMenuBuilder().setCustomId(cid(`pick-${lib}`, s)).setPlaceholder(`Choose a ${lib === "channels" ? "channel" : "role"} palette`)
    
  const pageItems = all.slice(s.page * 25, s.page * 25 + 25);
  const options = pageItems.length
    ? pageItems.map((p) => ({ label: p.name.slice(0, 100), value: p.id.slice(0, 100), description: (p.vibe || undefined)?.slice(0, 100), default: p.id === chosen?.id }))
    : [{ label: "No palettes available", value: "none", description: "Check data/studio JSONs", default: true }];
  menu.addOptions(options);
  if (!pageItems.length) menu.setDisabled(true);

  let title = lib === "channels" ? "Step 1 · Channel Palette" : "Step 2 · Role Palette";
  let body = "Pick a palette to see its preview.";
  if (chosen && lib === "channels") {
    title += ` · ${chosen.name}`;
    const count = chosen.categories.reduce((n, c) => n + c.channels.length, 0);
    body = clip(chosen.categories.flatMap((c) => [`**${(c.name ?? "No category").replace(/[-—=~]{3,}/g, "").trim()}**${c.overwrites?.length ? " 🔒" : ""}`, ...c.channels.map((x) => `• ${x.name} · ${x.type}${x.overwrites?.length ? " 🔒" : ""}`)]))
      + `\n${chosen.categories.length} groups · ${count} channels · added below what you have`;
  } else if (chosen) {
    title += ` · ${chosen.name}`;
    body = clip(chosen.roles.map((r, i) => `${i + 1}. **${r.name}** \`${r.color}\`${r.hoist ? " · hoisted" : ""}${r.mentionable ? " · mentionable" : ""}${s.perms && r.permissions.length ? `\n• ${r.permissions.join(", ")}` : ""}`))
      + `\n${chosen.roles.length} roles`;
  }

  const nav = lib === "channels"
    ? [button(s, "confirm-channels", "Confirm Channels", ButtonStyle.Success, !s.channels)]
    : [button(s, "start", "Back"), button(s, "perms", `Design Perms: ${s.perms ? "ON" : "OFF"}`, s.perms ? ButtonStyle.Primary : ButtonStyle.Secondary), button(s, "combined", "Preview Combined", ButtonStyle.Success, !s.roles)];
  if (pages > 1) nav.push(button(s, `prev-${lib}`, "◀", ButtonStyle.Secondary, s.page === 0), button(s, `next-${lib}`, "▶", ButtonStyle.Secondary, s.page === pages - 1));

  return {
    embeds: [embed(title, body, chosen?.accent)],
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu), row(...nav)],
  };
}

export function combined(s: Session, p: Awaited<ReturnType<typeof preflight>>) {
  const body = [
    `**Channels:** ${s.channels!.name}`, `**Roles:** ${s.roles!.name}`, `**Design Perms:** ${s.perms ? "ON" : "OFF"}`, "",
    `Will create ${p.newRoles} roles, ${p.newCategories} categories, ${p.newChannels} channels`, `Will skip ${p.skips} duplicates`, "",
    ...p.warnings.map((w) => `⚠️ ${w}`), ...p.blockers.map((b) => `⛔ ${b}`),
  ].join("\n");
  return {
    embeds: [embed("Step 3 · Review", body, s.channels!.accent)],
    components: [row(button(s, "deploy", "Deploy Safely", ButtonStyle.Success, p.blockers.length > 0), button(s, "back-roles", "Back"), button(s, "cancel", "Cancel", ButtonStyle.Danger))],
  };
}

export const status = (title: string, body: string) => ({ embeds: [embed(title, body)], components: [] });

export function receiptView(r: Receipt) {
  const section = (name: string, items: string[]) => [`**${name} (${items.length})**`, clip(items, 900)];
  return status(r.failed.length ? "Receipt · finished with problems" : "Receipt · complete",
    [...section("Created", r.created), ...section("Skipped", r.skipped), ...section("Failed", r.failed), ...(r.notes.length ? section("Notes", r.notes) : [])].join("\n"));
}
