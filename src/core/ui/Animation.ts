import { Message, EmbedBuilder } from "discord.js";

export class Animation {
  static async play(
    message: Message,
    frames: EmbedBuilder[],
    delay = 1000
  ) {
    for (const frame of frames) {
      await message.edit({ embeds: [frame] });

      await new Promise((resolve) =>
        setTimeout(resolve, delay)
      );
    }
  }
}

