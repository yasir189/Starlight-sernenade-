import { promises as fs } from "node:fs";
import path from "node:path";

interface ServerSettings {
  prefix: string;
}

interface ConfigStore {
  servers: Record<string, ServerSettings>;
}

const DATA_DIR = path.resolve("data");
const CONFIG_FILE = path.join(DATA_DIR, "servers.json");

const DEFAULT_SETTINGS: ServerSettings = {
  prefix: "s!",
};

export class ServerConfig {
  private static store: ConfigStore = {
    servers: {},
  };

  private static loaded = false;

  private static async ensureLoaded() {
    if (this.loaded) return;

    await fs.mkdir(DATA_DIR, { recursive: true });

    try {
      const raw = await fs.readFile(CONFIG_FILE, "utf8");
      this.store = JSON.parse(raw) as ConfigStore;
    } catch {
      await this.save();
    }

    this.loaded = true;
  }

  private static async save() {
    await fs.writeFile(
      CONFIG_FILE,
      JSON.stringify(this.store, null, 2),
      "utf8"
    );
  }

  static async get(guildId: string): Promise<ServerSettings> {
    await this.ensureLoaded();

    if (!this.store.servers[guildId]) {
      this.store.servers[guildId] = { ...DEFAULT_SETTINGS };
      await this.save();
    }

    return this.store.servers[guildId];
  }

  static async getPrefix(guildId: string): Promise<string> {
    const settings = await this.get(guildId);
    return settings.prefix;
  }

  static async setPrefix(
    guildId: string,
    prefix: string
  ): Promise<void> {
    await this.ensureLoaded();

    this.store.servers[guildId] = {
      ...(this.store.servers[guildId] ?? DEFAULT_SETTINGS),
      prefix,
    };

    await this.save();
  }
}
