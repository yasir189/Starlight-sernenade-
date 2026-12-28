import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export interface SavedEmbed {
name: string;
title?: string;
description?: string;
color?: string;
authorName?: string;
authorIconURL?: string;
footerText?: string;
footerIconURL?: string;
thumbnailURL?: string;
imageURL?: string;
fields?: Array<{ name: string; value: string; inline?: boolean }>;
timestamp?: boolean;
}

type GuildEmbeds = Record<string, Record<string, SavedEmbed>>;
const file = join(process.cwd(), "data", "embeds.json");

function readAll(): GuildEmbeds {
try {
return JSON.parse(readFileSync(file, "utf8")) as GuildEmbeds;
} catch {
return {};
}
}

function writeAll(data: GuildEmbeds): void {
mkdirSync(join(process.cwd(), "data"), { recursive: true });
writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function validName(name: string): string {
const key = name.trim().toLowerCase();
if (!/^[a-z0-9_-]{1,16}$/.test(key)) {
throw new Error("Embed names must be 1-16 characters: letters, numbers, _ or -.");
}
return key;
}

export const EmbedStore = {
list(guildId: string): SavedEmbed[] {
return Object.values(readAll()[guildId] ?? {});
},

get(guildId: string, name: string): SavedEmbed | undefined {
return readAll()[guildId]?.[validName(name)];
},

create(guildId: string, name: string): SavedEmbed {
const key = validName(name);
const data = readAll();
data[guildId] ??= {};
if (data[guildId][key]) throw new Error("An embed with that name already exists.");
const embed: SavedEmbed = { name: key, color: "#7C3AED", fields: [] };
data[guildId][key] = embed;
writeAll(data);
return embed;
},

update(guildId: string, name: string, patch: Partial<SavedEmbed>): SavedEmbed {
const key = validName(name);
const data = readAll();
const current = data[guildId]?.[key];
if (!current) throw new Error("Embed not found. Create it first.");
const updated = { ...current, ...patch, name: key };
data[guildId][key] = updated;
writeAll(data);
return updated;
},

delete(guildId: string, name: string): boolean {
const key = validName(name);
const data = readAll();
if (!data[guildId]?.[key]) return false;
delete data[guildId][key];
writeAll(data);
return true;
},
};
