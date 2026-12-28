import { WorkspaceRouter } from "./WorkspaceRouter.js";
import { HomeWorkspace } from "./workspaces/HomeWorkspace.js";

export function registerWorkspaces() {
  const router = WorkspaceRouter.getInstance();

  router.register(new HomeWorkspace());

  console.log(`✅ Registered ${router.getAll().length} workspaces.`);
}
