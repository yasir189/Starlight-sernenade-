import { Client, Events } from "discord.js";

import { InteractionRouter } from "../../router/InteractionRouter.js";
import { registry } from "../../commands/registerCommands.js";
import buttonInteraction from "../../../events/interaction/buttonInteraction.js";
import { commandExecutor } from "../../commands/CommandExecutor.js";
import { handleEmbedModal } from "../../../modules/embeds/EmbedInteractions.js";

export class InteractionLoader {
  constructor(private client: Client) {}

  load() {
    const router = InteractionRouter.getInstance();

    router.register("button", buttonInteraction);
    router.register("modal", {
      async execute(interaction) {
        if (!interaction.isModalSubmit()) return;
        if (!interaction.customId.startsWith("embed:modal:")) return;
        await handleEmbedModal(interaction);
      },
    });

    router.register("slash", {
      async execute(interaction) {
        if (!interaction.isChatInputCommand()) return;

        const command = registry.get(interaction.commandName);
        if (!command || !command.slash) return;

        await commandExecutor.execute(command, {
          interaction,
          args: [],
        });
      },
    });

    this.client.on(Events.InteractionCreate, async interaction => {
      try {
        await router.route(interaction);
      } catch (error) {
        console.error("❌ Interaction Router Error:", error);

        if (
          interaction.isRepliable() &&
          !interaction.replied &&
          !interaction.deferred
        ) {
          await interaction.reply({
            content: "❌ An unexpected error occurred.",
            ephemeral: true,
          });
        }
      }
    });

    console.log("✅ Interaction Loader loaded.");
  }
}
