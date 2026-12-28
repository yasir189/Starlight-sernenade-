import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export interface WarningRecord {
  guildId: string;
  userId: string;
  moderatorId: string;
  reason: string;
  createdAt: string;
}

const file = resolve(process.cwd(), "data", "warnings.json");

function readAll(): WarningRecord[] {
  if (!existsSync(file)) return [];
  try {
    const data: unknown = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(data) ? data as WarningRecord[] : [];
  } catch {
    throw new Error("Warning storage is unreadable; existing data was preserved.");
  }
}

export class WarningStore {
  static add(warning: WarningRecord): void {
    mkdirSync(resolve(process.cwd(), "data"), { recursive: true });
    const records = readAll();
    records.push(warning);
    writeFileSync(file, JSON.stringify(records, null, 2));
  }

  static list(guildId: string, userId: string): WarningRecord[] {
    return readAll().filter(
      item => item.guildId === guildId && item.userId === userId
    );
  }
}
