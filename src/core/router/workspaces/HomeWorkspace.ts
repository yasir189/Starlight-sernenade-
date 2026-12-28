import {
  ButtonInteraction,
  InteractionEditReplyOptions,
} from "discord.js";

import type { Workspace } from "../../interfaces/Workspace.js";
import { createControlCenter } from "../../../modules/core/dashboard/controlCenter.js";

export class HomeWorkspace implements Workspace {
  id = "home";

  async render(
    interaction: ButtonInteraction
  ): Promise<InteractionEditReplyOptions> {
    return createControlCenter(interaction.guild);
  }
}
