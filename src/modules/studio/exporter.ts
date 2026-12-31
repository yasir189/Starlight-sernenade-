import {
  AttachmentBuilder,
  ChannelType,
  type Guild,
} from 'discord.js';
import type {
  ChannelPalette,
  PaletteCategory,
  PaletteChannel,
  PaletteRole,
  RolePalette,
} from './palette.schema.js';

export type ExportFormat = 'json' | 'csv';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function mapChannelType(type: ChannelType): PaletteChannel['type'] | null {
  switch (type) {
    case ChannelType.GuildText:
      return 'text';
    case ChannelType.GuildVoice:
    case ChannelType.GuildStageVoice:
      return 'voice';
    case ChannelType.GuildAnnouncement:
      return 'announcement';
    case ChannelType.GuildForum:
      return 'forum';
    default:
      return null;
  }
}

export function extractChannelPalette(guild: Guild, authorId: string): ChannelPalette {
  const categories = [...guild.channels.cache.values()]
    .filter((c) => c.type === ChannelType.GuildCategory)
    .sort((a, b) => ("position" in a ? a.position : 0) - ("position" in b ? b.position : 0));

  const builtCategories: PaletteCategory[] = categories.map((cat) => {
    const children = [...guild.channels.cache.values()]
      .filter((c) => c.parentId === cat.id)
      .sort((a, b) => ("position" in a ? a.position : 0) - ("position" in b ? b.position : 0));

    const channels: PaletteChannel[] = [];
    for (const ch of children) {
      const mapped = mapChannelType(ch.type);
      if (!mapped) continue;
      channels.push({
        name: ch.name,
        type: mapped,
        topic: 'topic' in ch && ch.topic ? ch.topic : undefined,
      });
    }

    return { name: cat.name, channels };
  });

  const uncategorized = [...guild.channels.cache.values()]
    .filter((c) => !c.parentId && c.type !== ChannelType.GuildCategory)
    .sort((a, b) => ("position" in a ? a.position : 0) - ("position" in b ? b.position : 0));

  const looseChannels: PaletteChannel[] = [];
  for (const ch of uncategorized) {
    const mapped = mapChannelType(ch.type);
    if (!mapped) continue;
    looseChannels.push({
      name: ch.name,
      type: mapped,
      topic: 'topic' in ch && ch.topic ? ch.topic : undefined,
    });
  }

  if (looseChannels.length > 0) {
    builtCategories.unshift({ name: 'Uncategorized', channels: looseChannels });
  }

  return {
    schemaVersion: 1,
    id: `${slugify(guild.name)}-channels-${Date.now()}`,
    name: `${guild.name} Channels`,
    vibe: 'Exported',
    accentHex: '#5b6cff',
    status: 'draft',
    authorId,
    categories: builtCategories,
  };
}

export function extractRolePalette(guild: Guild, authorId: string): RolePalette {
  const roles: PaletteRole[] = [...guild.roles.cache.values()]
    .filter((r) => r.id !== guild.id && !r.managed)
    .sort((a, b) => b.position - a.position)
    .map((r) => ({
      name: r.name,
      colorHex: r.hexColor === '#000000' ? undefined : r.hexColor,
      hoist: r.hoist,
      mentionable: r.mentionable,
      permissionBitfields: [r.permissions.bitfield.toString()],
    }));

  return {
    schemaVersion: 1,
    id: `${slugify(guild.name)}-roles-${Date.now()}`,
    name: `${guild.name} Roles`,
    vibe: 'Exported',
    accentHex: '#5b6cff',
    status: 'draft',
    authorId,
    roles,
  };
}

export function buildChannelsExport(guild: Guild, authorId: string, format: ExportFormat): AttachmentBuilder {
  const palette = extractChannelPalette(guild, authorId);
  const base = `${slugify(guild.name)}-channels`;

  if (format === 'json') {
    return new AttachmentBuilder(Buffer.from(JSON.stringify(palette, null, 2), 'utf8'), {
      name: `${base}.json`,
    });
  }

  const rows = ['category,channel_name,channel_type,topic'];
  for (const cat of palette.categories) {
    if (cat.channels.length === 0) {
      rows.push([cat.name, '', '', ''].map(csvEscape).join(','));
      continue;
    }
    for (const ch of cat.channels) {
      rows.push([cat.name, ch.name, ch.type, ch.topic ?? ''].map(csvEscape).join(','));
    }
  }
  return new AttachmentBuilder(Buffer.from(rows.join('\n'), 'utf8'), { name: `${base}.csv` });
}

export function buildRolesExport(guild: Guild, authorId: string, format: ExportFormat): AttachmentBuilder {
  const palette = extractRolePalette(guild, authorId);
  const base = `${slugify(guild.name)}-roles`;

  if (format === 'json') {
    return new AttachmentBuilder(Buffer.from(JSON.stringify(palette, null, 2), 'utf8'), {
      name: `${base}.json`,
    });
  }

  const rows = ['role_name,color_hex,hoist,mentionable,permission_bitfield'];
  for (const r of palette.roles) {
    rows.push(
      [r.name, r.colorHex ?? '', r.hoist ?? false, r.mentionable ?? false, r.permissionBitfields?.[0] ?? '0']
        .map(csvEscape)
        .join(','),
    );
  }
  return new AttachmentBuilder(Buffer.from(rows.join('\n'), 'utf8'), { name: `${base}.csv` });
}

export function buildServerExport(guild: Guild, authorId: string, format: ExportFormat): AttachmentBuilder {
  const channels = extractChannelPalette(guild, authorId);
  const roles = extractRolePalette(guild, authorId);
  const base = `${slugify(guild.name)}-server`;

  if (format === 'json') {
    const bundle = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      sourceGuildName: guild.name,
      channels,
      roles,
    };
    return new AttachmentBuilder(Buffer.from(JSON.stringify(bundle, null, 2), 'utf8'), {
      name: `${base}.json`,
    });
  }

  const rows = ['section,group_or_category,name,type_or_color,hoist_or_topic,mentionable,permissions'];
  for (const cat of channels.categories) {
    for (const ch of cat.channels) {
      rows.push(['channel', cat.name, ch.name, ch.type, ch.topic ?? '', '', ''].map(csvEscape).join(','));
    }
  }
  for (const r of roles.roles) {
    rows.push(
      ['role', '', r.name, r.colorHex ?? '', r.hoist ?? false, r.mentionable ?? false, r.permissionBitfields?.[0] ?? '0']
        .map(csvEscape)
        .join(','),
    );
  }
  return new AttachmentBuilder(Buffer.from(rows.join('\n'), 'utf8'), { name: `${base}.csv` });
}
