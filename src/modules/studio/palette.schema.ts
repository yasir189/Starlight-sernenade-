export interface PaletteChannel {
  name: string;
  type: 'text' | 'voice' | 'announcement' | 'forum';
  topic?: string;
}

export interface PaletteCategory {
  name: string;
  channels: PaletteChannel[];
}

export interface ChannelPalette {
  schemaVersion: 1;
  id: string;
  name: string;
  vibe?: string;
  accentHex?: string;
  status: 'draft' | 'live';
  authorId: string;
  categories: PaletteCategory[];
}

export interface PaletteRole {
  name: string;
  colorHex?: string;
  hoist?: boolean;
  mentionable?: boolean;
  permissionBitfields?: string[];
}

export interface RolePalette {
  schemaVersion: 1;
  id: string;
  name: string;
  vibe?: string;
  accentHex?: string;
  status: 'draft' | 'live';
  authorId: string;
  roles: PaletteRole[];
}

export interface BuilderSession {
  userId: string;
  guildId: string;
  step: 'welcome' | 'channels' | 'roles' | 'preview' | 'deploying' | 'done';
  channelPaletteId?: string;
  rolePaletteId?: string;
  keepDesignPermissions: boolean;
  updatedAt: number;
}
