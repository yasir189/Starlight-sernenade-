import type { Interaction } from "discord.js";
import { handleStudioInteraction } from "../../modules/studio/index.js";

export interface InteractionHandler {
  execute(interaction: Interaction): Promise<void>;
}

export class InteractionRouter {
  private static instance: InteractionRouter;
  private handlers = new Map<string, InteractionHandler>();
  private constructor() {}

  static getInstance() {
    if (!InteractionRouter.instance) {
      InteractionRouter.instance = new InteractionRouter();
    }
    return InteractionRouter.instance;
  }

  register(type: string, handler: InteractionHandler) {
    this.handlers.set(type, handler);
  }

  get(type: string) {
    return this.handlers.get(type);
  }

  has(type: string) {
    return this.handlers.has(type);
  }

  async route(interaction: Interaction) {
    if (await handleStudioInteraction(interaction)) {
      return;
    }

    let type = "unknown";

    if (interaction.isButton()) {
      type = "button";
    } else if (interaction.isStringSelectMenu()) {
      type = "select";
    } else if (interaction.isModalSubmit()) {
      type = "modal";
    } else if (interaction.isChatInputCommand()) {
      type = "slash";
    }

    const handler = this.handlers.get(type);
    if (!handler) return;
    await handler.execute(interaction);
  }

  getAll() {
    return [...this.handlers.entries()];
  }
}
