import { randomBytes } from "node:crypto";
import { MessageFlags, PermissionFlagsBits, type ChatInputCommandInteraction, type Interaction } from "discord.js";
import { deploy, preflight, type DeployInput } from "./deploy.js";
import { getPalette, listPalettes } from "./storage.js";
import { combined, picker, receiptView, status, welcome, type Session } from "./ui.js";

const TTL = 15 * 60_000;
const sessions = new Map<string, Session>();
const deploying = new Set<string>();

export async function openBuilder(i: ChatInputCommandInteraction) {
  if (!i.inCachedGuild() || !i.memberPermissions.has(PermissionFlagsBits.Administrator)) {
    await i.reply({ content: "You need Administrator in a server to use the Studio.", flags: MessageFlags.Ephemeral });
    return;
  }
  for (const [id, s] of sessions) if (s.expires < Date.now() && !s.busy) sessions.delete(id);
  const s: Session = { id: randomBytes(8).toString("hex"), userId: i.user.id, guildId: i.guildId, expires: Date.now() + TTL, perms: false, page: 0, busy: false };
  sessions.set(s.id, s);
  await i.reply({ ...welcome(s), flags: MessageFlags.Ephemeral });
}

/** Call from interactionCreate. Returns true when the interaction belonged to the Studio. */
export async function handleStudioInteraction(i: Interaction): Promise<boolean> {
  if (!(i.isButton() || i.isStringSelectMenu()) || !i.customId.startsWith("ss:builder:")) return false;
  const [, , action, id] = i.customId.split(":");
  const s = sessions.get(id ?? "");
  if (!s || s.expires < Date.now() || !i.inCachedGuild() || s.userId !== i.user.id || s.guildId !== i.guildId || !i.memberPermissions.has(PermissionFlagsBits.Administrator)) {
    await i.reply({ content: "This Studio session expired or is not yours. Run /server-builder again.", flags: MessageFlags.Ephemeral });
    return true;
  }
  await i.deferUpdate();
  if (s.busy) return true;
  s.busy = true;
  s.expires = Date.now() + TTL;
  try {
    const input = (): DeployInput => ({ guild: i.guild, channels: s.channels!, roles: s.roles!, perms: s.perms, invoker: i.memberPermissions, reason: `Starlight Studio by ${i.user.tag}` });
    const show = async (lib: "channels" | "roles") => { await i.editReply(picker(s, lib, await listPalettes(lib))); };

    if (action === "start") { s.page = 0; await show("channels"); }
    else if (action === "cancel") { sessions.delete(s.id); await i.editReply(status("Cancelled", "Nothing was changed.")); }
    else if ((action === "pick-channels" || action === "pick-roles") && i.isStringSelectMenu()) {
      const lib = action === "pick-channels" ? "channels" : "roles";
      s[lib] = await getPalette(lib, i.values[0]!);
      await show(lib);
    }
    else if (action === "prev-channels" || action === "next-channels") { s.page += action.startsWith("next") ? 1 : -1; await show("channels"); }
    else if (action === "prev-roles" || action === "next-roles") { s.page += action.startsWith("next") ? 1 : -1; await show("roles"); }
    else if (action === "confirm-channels" && s.channels) { s.page = 0; await show("roles"); }
    else if (action === "back-roles") await show("roles");
    else if (action === "perms") { s.perms = !s.perms; await show("roles"); }
    else if (action === "combined" && s.channels && s.roles) await i.editReply(combined(s, await preflight(input())));
    else if (action === "deploy" && s.channels && s.roles) {
      if (deploying.has(s.guildId)) { await i.followUp({ content: "A deploy is already running in this server.", flags: MessageFlags.Ephemeral }); return true; }
      deploying.add(s.guildId);
      try {
        await i.editReply(status("Deploying…", "Creating roles first."));
        // The reply token dies after 15 minutes, so progress edits must never abort the deploy.
        const receipt = await deploy(input(), async (text) => { await i.editReply(status("Deploying…", text)).catch(() => undefined); });
        sessions.delete(s.id);
        await i.editReply(receiptView(receipt)).catch(async () => { await i.user.send(receiptView(receipt)); });
      } finally { deploying.delete(s.guildId); }
    }
  } catch (e) {
    console.error("[studio]", e);
    await i.followUp({ content: "Studio hit an error. Anything already created stays; running deploy again skips it.", flags: MessageFlags.Ephemeral }).catch(() => undefined);
  } finally { s.busy = false; }
  return true;
}
