import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { validateBlueprint } from "./blueprint.js";
import type { ServerBlueprint } from "./blueprint.js";

const DATA_DIR = path.join(process.cwd(), "data", "servermanager");
const MAX_FILE_BYTES = 2_000_000;
const MAX_CUSTOM_TEMPLATES = 50;
const MAX_DRAFTS = 100;

export interface SavedDraft {
  guildId: string;
  userId: string;
  key: string;
  updatedAt: string;
  blueprint: ServerBlueprint;
}

async function readArray(filename: string): Promise<unknown[]> {
  const filePath = path.join(DATA_DIR, filename);

  try {
    const details = await stat(filePath);
    if (details.size > MAX_FILE_BYTES) {
      throw new Error(`${filename} exceeds the local storage size limit.`);
    }

    const content = await readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(content);

    if (!Array.isArray(parsed)) {
      throw new Error(`${filename} has an invalid format.`);
    }

    return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeArray(filename: string, value: unknown[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });

  const destination = path.join(DATA_DIR, filename);
  const temporary = `${destination}.${randomUUID()}.tmp`;
  const content = JSON.stringify(value, null, 2);

  if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) {
    throw new Error(`${filename} would exceed the local storage size limit.`);
  }

  try {
    await writeFile(temporary, content, { encoding: "utf8", flag: "wx" });
    await rename(temporary, destination);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

export async function listCustomTemplates(): Promise<ServerBlueprint[]> {
  const entries = await readArray("templates.json");
  const templates = entries.map(entry => validateBlueprint(entry));

  if (templates.some(item => item.source !== "custom")) {
    throw new Error("Custom template storage contains a non-custom blueprint.");
  }

  return templates;
}

export async function saveCustomTemplate(input: unknown): Promise<ServerBlueprint> {
  let candidate = input;

  if (input && typeof input === "object" && !Array.isArray(input)) {
    candidate = {
      ...(input as Record<string, unknown>),
      source: "custom",
    };
  }

  const blueprint = validateBlueprint(candidate);
  const current = await listCustomTemplates();
  const index = current.findIndex(item => item.id === blueprint.id);

  if (index === -1 && current.length >= MAX_CUSTOM_TEMPLATES) {
    throw new Error(`You can save up to ${MAX_CUSTOM_TEMPLATES} custom templates.`);
  }

  if (index === -1) current.push(blueprint);
  else current[index] = blueprint;

  await writeArray("templates.json", current);
  return blueprint;
}

export async function deleteCustomTemplate(id: string): Promise<boolean> {
  const current = await listCustomTemplates();
  const next = current.filter(item => item.id !== id);

  if (next.length === current.length) return false;

  await writeArray("templates.json", next);
  return true;
}

function validateSnowflake(value: string, label: string): void {
  if (!/^\d{5,25}$/.test(value)) {
    throw new Error(`${label} is not a valid Discord ID.`);
  }
}

function validateDraftKey(value: string): void {
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(value)) {
    throw new Error("Draft key must use lowercase letters, numbers, and hyphens.");
  }
}

async function readDrafts(): Promise<SavedDraft[]> {
  const entries = await readArray("drafts.json");

  return entries.map(entry => {
    if (!entry || typeof entry !== "object") {
      throw new Error("Draft storage contains an invalid entry.");
    }

    const raw = entry as Record<string, unknown>;
    const guildId = String(raw.guildId ?? "");
    const userId = String(raw.userId ?? "");
    const key = String(raw.key ?? "");

    validateSnowflake(guildId, "Guild ID");
    validateSnowflake(userId, "User ID");
    validateDraftKey(key);

    return {
      guildId,
      userId,
      key,
      updatedAt: String(raw.updatedAt ?? ""),
      blueprint: validateBlueprint(raw.blueprint),
    };
  });
}

export async function saveDraft(
  guildId: string,
  userId: string,
  key: string,
  input: unknown,
): Promise<SavedDraft> {
  validateSnowflake(guildId, "Guild ID");
  validateSnowflake(userId, "User ID");
  validateDraftKey(key);

  const draft: SavedDraft = {
    guildId,
    userId,
    key,
    updatedAt: new Date().toISOString(),
    blueprint: validateBlueprint(input),
  };

  const drafts = await readDrafts();
  const index = drafts.findIndex(item =>
    item.guildId === guildId &&
    item.userId === userId &&
    item.key === key
  );

  if (index === -1 && drafts.length >= MAX_DRAFTS) {
    throw new Error(`Local draft storage is limited to ${MAX_DRAFTS} drafts.`);
  }

  if (index === -1) drafts.push(draft);
  else drafts[index] = draft;

  await writeArray("drafts.json", drafts);
  return draft;
}

export async function getDraft(
  guildId: string,
  userId: string,
  key: string,
): Promise<SavedDraft | undefined> {
  validateSnowflake(guildId, "Guild ID");
  validateSnowflake(userId, "User ID");
  validateDraftKey(key);

  const drafts = await readDrafts();
  return drafts.find(item =>
    item.guildId === guildId &&
    item.userId === userId &&
    item.key === key
  );
}

export async function deleteDraft(
  guildId: string,
  userId: string,
  key: string,
): Promise<boolean> {
  validateSnowflake(guildId, "Guild ID");
  validateSnowflake(userId, "User ID");
  validateDraftKey(key);

  const drafts = await readDrafts();
  const next = drafts.filter(item =>
    !(item.guildId === guildId &&
      item.userId === userId &&
      item.key === key)
  );

  if (next.length === drafts.length) return false;

  await writeArray("drafts.json", next);
  return true;
}
