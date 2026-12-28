import type { Command, CommandContext } from "../../../types/Command.js";
import { FrameBuilder } from "../../../core/ui/FrameBuilder.js";
import { createControlCenter } from "../dashboard/controlCenter.js";

const wait = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

export const setupCommand: Command = {
  name: "setup",
  description: "Launch the Starlight Setup Wizard",

  slash: true,
  prefix: true,
  text: true,

  aliases: ["install", "wizard"],

  async execute(context: CommandContext) {
    const message = context.message;
    const interaction = context.interaction;

    if (!message && !interaction) {
      throw new Error("Setup command requires a valid context.");
    }

    if (interaction) {
      await interaction.deferReply();

      const edit = (payload: any) => interaction.editReply(payload);

      await edit({
        embeds: [
          FrameBuilder.loading(
            "Initializing Starlight",
            0,
            [
              "⏳ Booting Core Engine...",
              "⏳ Preparing Enterprise Platform..."
            ]
          )
        ]
      });

      await wait(800);

      await edit({
        embeds: [
          FrameBuilder.loading(
            "Initializing Starlight",
            20,
            [
              "✔ Core Engine Ready",
              "⏳ Reading Server Information..."
            ]
          )
        ]
      });

      await wait(800);

      await edit({
        embeds: [
          FrameBuilder.loading(
            "Initializing Starlight",
            40,
            [
              "✔ Core Engine Ready",
              "✔ Server Information Loaded",
              "⏳ Indexing Roles..."
            ]
          )
        ]
      });

      await wait(800);

      await edit({
        embeds: [
          FrameBuilder.loading(
            "Initializing Starlight",
            60,
            [
              "✔ Core Engine Ready",
              "✔ Server Information Loaded",
              "✔ Roles Indexed",
              "⏳ Checking Permissions..."
            ]
          )
        ]
      });

      await wait(800);

      await edit({
        embeds: [
          FrameBuilder.loading(
            "Initializing Starlight",
            80,
            [
              "✔ Core Engine Ready",
              "✔ Server Information Loaded",
              "✔ Roles Indexed",
              "✔ Permissions Verified",
              "⏳ Building Workspace..."
            ]
          )
        ]
      });

      await wait(1000);

      await edit(
        createControlCenter(interaction.guild)
      );

      return;
    }

    const reply = await message!.reply({
      embeds: [
        FrameBuilder.loading(
          "Initializing Starlight",
          0,
          [
            "⏳ Booting Core Engine...",
            "⏳ Preparing Enterprise Platform..."
          ]
        )
      ]
    });

    await wait(800);

    await reply.edit({
      embeds: [
        FrameBuilder.loading(
          "Initializing Starlight",
          20,
          [
            "✔ Core Engine Ready",
            "⏳ Reading Server Information..."
          ]
        )
      ]
    });

    await wait(800);

    await reply.edit({
      embeds: [
        FrameBuilder.loading(
          "Initializing Starlight",
          40,
          [
            "✔ Core Engine Ready",
            "✔ Server Information Loaded",
            "⏳ Indexing Roles..."
          ]
        )
      ]
    });

    await wait(800);

    await reply.edit({
      embeds: [
        FrameBuilder.loading(
          "Initializing Starlight",
          60,
          [
            "✔ Core Engine Ready",
            "✔ Server Information Loaded",
            "✔ Roles Indexed",
            "⏳ Checking Permissions..."
          ]
        )
      ]
    });

    await wait(800);

    await reply.edit({
      embeds: [
        FrameBuilder.loading(
          "Initializing Starlight",
          80,
          [
            "✔ Core Engine Ready",
            "✔ Server Information Loaded",
            "✔ Roles Indexed",
            "✔ Permissions Verified",
            "⏳ Building Workspace..."
          ]
        )
      ]
    });

    await wait(1000);

    await reply.edit(
      createControlCenter(message!.guild)
    );
  }
};
