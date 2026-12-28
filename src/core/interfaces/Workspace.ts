import {
  ButtonInteraction,
  InteractionEditReplyOptions,
} from "discord.js";

export interface Workspace {
  id: string;

  render(
    interaction: ButtonInteraction
  ): Promise<InteractionEditReplyOptions>;
}
