import { Client } from "discord.js";

import { EventRegistry } from "../registry/EventRegistry.js";
import { InteractionLoader } from "../loaders/events/InteractionLoader.js";
import { registerWorkspaces } from "../router/registerWorkspaces.js";

export class EventLoader {
  private registry = new EventRegistry();

  constructor(private client: Client) {}

  async load() {
    console.log("📂 Loading event system...");

    registerWorkspaces();

    new InteractionLoader(this.client).load();

    console.log("✅ Workspaces loaded.");
    console.log("✅ Interaction system loaded.");
    console.log(`✅ Registered ${this.registry.getAll().length} events.`);
  }
}
