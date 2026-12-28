import type { Command } from "../../types/Command.js";

export class CommandRegistry {
  private commands = new Map<string, Command>();

  register(command: Command): void {
    const name = command.name.trim().toLowerCase();

    if (!name) {
      throw new Error("Cannot register a command without a name.");
    }

    const keys = [name];

    for (const rawAlias of command.aliases ?? []) {
      const alias = rawAlias.trim().toLowerCase();
      if (alias) keys.push(alias);
    }

    // Validate the entire registration before mutating the registry.
    const seen = new Set<string>();

    for (const key of keys) {
      if (seen.has(key)) {
        throw new Error(
          `Command "${command.name}" contains duplicate key "${key}".`
        );
      }

      seen.add(key);

      if (this.commands.has(key)) {
        throw new Error(
          key === name
            ? `Command "${key}" is already registered.`
            : `Command alias "${key}" is already registered.`
        );
      }
    }

    for (const key of keys) {
      this.commands.set(key, command);
    }
  }

  get(name: string): Command | undefined {
    return this.commands.get(name.trim().toLowerCase());
  }

  has(name: string): boolean {
    return this.commands.has(name.trim().toLowerCase());
  }

  getAll(): Command[] {
    return [...new Set(this.commands.values())];
  }

  clear(): void {
    this.commands.clear();
  }
}
