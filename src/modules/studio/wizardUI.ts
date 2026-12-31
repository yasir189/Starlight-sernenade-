import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';
import type { BuilderSession, ChannelPalette, RolePalette } from './palette.schema.js';

const STARLIGHT_HEX = 0x5b6cff;

export function buildWelcomeEmbed() {
  return new EmbedBuilder()
    .setColor(STARLIGHT_HEX)
    .setTitle('✦ Starlight Serenade — Server Studio')
    .setDescription(
      [
        'Mix **Channel Palettes** and **Role Palettes**, preview them together, and deploy safely.',
        '• **Additive by default:** existing channels & roles stay untouched; new categories append below.',
        '• **Permission control:** keep design permissions or switch them off before deploy.',
      ].join('\n'),
    )
    .setFooter({ text: 'Future-proof Studio v1 • Verified API operations only' });
}

export function buildWelcomeRow() {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('ss:builder:start')
      .setLabel('Start Building')
      .setStyle(ButtonStyle.Primary),
  );
}

export function buildChannelPickerRow(palettes: ChannelPalette[], selectedId?: string) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('ss:builder:pick_channel')
    .setPlaceholder('Choose a Channel Palette to preview')
    .addOptions(
      palettes.slice(0, 25).map((p) => ({
        label: p.name.slice(0, 100),
        value: p.id,
        description: `${p.categories.length} categories • ${p.vibe ?? 'Custom'}`.slice(0, 100),
        default: p.id === selectedId,
      })),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

export function buildChannelPreviewEmbed(palette: ChannelPalette) {
  const tree = palette.categories
    .map((cat) => {
      const ch = cat.channels.map((c) => `  • ${c.type === 'voice' ? '🔊' : '#'} ${c.name}`).join('\n');
      return `**📁 ${cat.name}**\n${ch || '  • *(empty)*'}`;
    })
    .join('\n\n');

  return new EmbedBuilder()
    .setColor(palette.accentHex ? parseInt(palette.accentHex.replace('#', ''), 16) : STARLIGHT_HEX)
    .setTitle(`Channel Palette • ${palette.name}`)
    .setDescription(tree.slice(0, 3900) || 'No categories in palette.')
    .setFooter({ text: 'Placement: Appends beneath existing server channels' });
}

export function buildRoleStepRows(
  palettes: RolePalette[],
  session: BuilderSession,
  selected?: RolePalette,
) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('ss:builder:pick_role')
    .setPlaceholder('Choose a Role Palette to preview')
    .addOptions(
      palettes.slice(0, 25).map((r) => ({
        label: r.name.slice(0, 100),
        value: r.id,
        description: `${r.roles.length} roles • ${r.vibe ?? 'Custom'}`.slice(0, 100),
        default: r.id === session.rolePaletteId,
      })),
    );

  const controls = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('ss:builder:back_channels')
      .setLabel('Back')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('ss:builder:toggle_perms')
      .setLabel(session.keepDesignPermissions ? 'Design Perms: ON' : 'Design Perms: OFF')
      .setStyle(session.keepDesignPermissions ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('ss:builder:confirm_roles')
      .setLabel('Preview Combined')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(!selected),
  );

  return [
    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
    controls,
  ];
}
