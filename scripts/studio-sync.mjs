import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { REST, Routes } from "discord.js";
import { registerCommands, registry } from "../dist/core/commands/registerCommands.js";

const token = process.env.DISCORD_TOKEN || process.env.BOT_TOKEN || process.env.TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID || process.env.CLIENT_ID || process.env.APPLICATION_ID;
const guildId = process.env.DISCORD_GUILD_ID || process.env.GUILD_ID || process.env.TEST_GUILD_ID;

for (const dir of ["data/studio/channels", "data/studio/roles"]) {
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  console.log(`${dir}: ${files.join(", ") || "(empty)"}`);
}

if (!token || !clientId || !guildId) {
  console.error("Set token, client ID, and guild ID in .env (checked DISCORD_TOKEN/BOT_TOKEN, DISCORD_CLIENT_ID/CLIENT_ID, DISCORD_GUILD_ID/GUILD_ID).");
  process.exit(1);
}

registerCommands();
const body = registry
  .getAll()
  .filter((cmd) => cmd.slash !== false && typeof cmd.buildSlashCommand === "function")
  .map((cmd) => cmd.buildSlashCommand().toJSON());

const rest = new REST({ version: "10" }).setToken(token);
await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body });
console.log(`Synced ${body.length} guild commands to ${guildId}.`);
