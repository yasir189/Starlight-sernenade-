export const CHANNEL_TYPES = ["text", "voice", "announcement", "stage", "forum"] as const;
export type StudioChannelType = (typeof CHANNEL_TYPES)[number];
export type DesignKind = "server" | "channels" | "roles";

export interface OverwriteDef { role: string; allow: string[]; deny: string[] }
export interface ChannelDef {
  name: string; type: StudioChannelType; topic?: string; nsfw?: boolean;
  slowmode?: number; userLimit?: number; overwrites?: OverwriteDef[];
}
/** name === null means channels that sit outside any category. */
export interface CategoryDef { name: string | null; overwrites?: OverwriteDef[]; channels: ChannelDef[] }
export interface RoleDef { name: string; color: string; hoist: boolean; mentionable: boolean; permissions: string[] }

export interface StudioDesign {
  schema: 1; kind: DesignKind; id: string; name: string; vibe: string; accent: string;
  categories: CategoryDef[];
  /** Ordered highest to lowest. */
  roles: RoleDef[];
}
