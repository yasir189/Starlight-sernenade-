import { AttachmentBuilder, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../types/Command.js";
import { captureGuild } from "./capture.js";
import { fromCsv, toCsv } from "./csv.js";
import { openBuilder } from "./router.js";
import { saveDesign } from "./storage.js";
import type { DesignKind } from "./types.js";
import { DesignError, parseDesign } from "./validate.js";

const MAX_BYTES = 256 * 1024;

export const serverBuilder: Command = {
  name: "server-builder", description: "Open the Starlight server Studio", category: "Utility", slash: true,
  buildSlashCommand: () => new SlashCommandBuilder().setName("server-builder").setDescription("Open the Starlight server Studio")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute({ interaction }) { if (interaction) await openBuilder(interaction); },
};

export const studioLibrary: Command = {
  name: "studio", description: "Export or import Studio designs", category: "Utility", slash: true,
  buildSlashCommand: () => new SlashCommandBuilder().setName("studio").setDescription("Export or import Studio designs")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) => s.setName("export").setDescription("Export this server's design")
      .addStringOption((o) => o.setName("scope").setDescription("What to export").setRequired(true)
        .addChoices({ name: "Whole server", value: "server" }, { name: "Channels only", value: "channels" }, { name: "Roles only", value: "roles" }))
      .addStringOption((o) => o.setName("format").setDescription("File format").setRequired(true)
        .addChoices({ name: "JSON", value: "json" }, { name: "CSV", value: "csv" })))
    .addSubcommand((s) => s.setName("import").setDescription("Add a design to the library (bot owner)")
      .addAttachmentOption((o) => o.setName("file").setDescription(".json or .csv").setRequired(true))
      .addStringOption((o) => o.setName("name").setDescription("Palette name (CSV only)").setMaxLength(80))),
  async execute({ interaction: i }) {
    if (!i) return;
    if (!i.inCachedGuild() || !i.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      await i.reply({ content: "Administrator required.", flags: MessageFlags.Ephemeral });
      return;
    }
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      if (i.options.getSubcommand() === "export") {
        const scope = i.options.getString("scope", true) as DesignKind;
        const format = i.options.getString("format", true);
        const design = await captureGuild(i.guild, scope, `export-${i.guildId}`);
        const body = format === "csv" ? toCsv(design) : JSON.stringify(design, null, 2);
        await i.editReply({ content: "Exported. Change the id and name before importing.", files: [new AttachmentBuilder(Buffer.from(body), { name: `${design.id}-${scope}.${format}` })] });
        return;
      }
      // The library is shared by every server, so only the bot owner can change it.
      if (i.user.id !== process.env.BOT_OWNER_ID) { await i.editReply("Only the bot owner can import."); return; }
      const file = i.options.getAttachment("file", true);
      if (file.size > MAX_BYTES) throw new DesignError("file is larger than 256 KB");
      const ext = file.name.toLowerCase().split(".").pop();
      if (ext !== "json" && ext !== "csv") throw new DesignError("upload a .json or .csv file");
      const response = await fetch(file.url, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new DesignError(`download failed (${response.status})`);
      const text = await response.text();
      let design;
      if (ext === "csv") {
        const name = i.options.getString("name") ?? file.name.replace(/\.csv$/i, "");
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
        design = fromCsv(text, { id, name });
      } else {
        let raw: unknown;
        try { raw = JSON.parse(text); } catch { throw new DesignError("not valid JSON"); }
        design = parseDesign(raw);
      }
      const saved = await saveDesign(design);
      await i.editReply(`Saved **${design.name}** to: ${saved.join(" and ")}. The same id replaces an older copy.`);
    } catch (e) {
      console.error("[studio]", e);
      await i.editReply(e instanceof DesignError ? `Rejected: ${e.message}`.slice(0, 1900) : "That failed. Check the bot logs.");
    }
  },
};
