import type { Workspace } from "../interfaces/Workspace.js";

export class WorkspaceRouter {
  private static instance: WorkspaceRouter;
  private workspaces = new Map<string, Workspace>();

  private constructor() {}

  static getInstance() {
    if (!WorkspaceRouter.instance) {
      WorkspaceRouter.instance = new WorkspaceRouter();
    }

    return WorkspaceRouter.instance;
  }

  register(workspace: Workspace) {
    this.workspaces.set(workspace.id, workspace);
  }

  get(id: string) {
    return this.workspaces.get(id);
  }

  has(id: string) {
    return this.workspaces.has(id);
  }

  getAll() {
    return [...this.workspaces.values()];
  }
}
