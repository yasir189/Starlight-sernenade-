import {
  ActionRowBuilder, ButtonBuilder, ButtonInteraction, ButtonStyle, ColorResolvable,
  EmbedBuilder, Guild, ModalBuilder, ModalSubmitInteraction, TextInputBuilder,
  TextInputStyle, User,
} from "discord.js";
import { EmbedStore, SavedEmbed } from "./EmbedStore.js";
import { resolveVariables } from "./VariableResolver.js";

type EditorChannel = { id?: string; name?: string | null; createdTimestamp?: number | null } | null;
function isHttpUrl(value: string | undefined): value is string {
  if (!value || value.includes("{") || value.includes("}")) return false;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; }
  catch { return false; }
}

export function renderSavedEmbed(saved: SavedEmbed, user: User, guild: Guild | null, channel: EditorChannel): EmbedBuilder {
  const context = { user, guild, channel };
  const resolve = (value?: string) => value ? resolveVariables(value, context) : "";
  const embed = new EmbedBuilder().setColor((saved.color || "#7C3AED") as ColorResolvable);
  const title = resolve(saved.title);
  const description = resolve(saved.description) || "\u200b";
  if (title) embed.setTitle(title.slice(0, 256));
  embed.setDescription(description.slice(0, 4096));

  if (saved.authorName) {
    const author: { name: string; iconURL?: string } = { name: resolve(saved.authorName).slice(0, 256) };
    const icon = resolve(saved.authorIconURL);
    if (isHttpUrl(icon)) author.iconURL = icon;
    embed.setAuthor(author);
  }
  if (saved.footerText) {
    const footer: { text: string; iconURL?: string } = { text: resolve(saved.footerText).slice(0, 2048) };
    const icon = resolve(saved.footerIconURL);
    if (isHttpUrl(icon)) footer.iconURL = icon;
    embed.setFooter(footer);
  }
  const thumbnail = resolve(saved.thumbnailURL);
  if (isHttpUrl(thumbnail)) embed.setThumbnail(thumbnail);
  const image = resolve(saved.imageURL);
  if (isHttpUrl(image)) embed.setImage(image);
  for (const field of (saved.fields ?? []).slice(0, 25)) {
    const name = resolve(field.name).slice(0, 256), value = resolve(field.value).slice(0, 1024);
    if (name && value) embed.addFields({ name, value, inline: field.inline ?? false });
  }
  if (saved.timestamp) embed.setTimestamp();
  return embed;
}

export function buildEditorComponents(name: string) {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`embed:section:${name}:basic`).setLabel("edit basic information (color / title / description)").setStyle(ButtonStyle.Secondary),
  );
  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`embed:section:${name}:author`).setLabel("edit author").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`embed:section:${name}:footer`).setLabel("edit footer").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`embed:section:${name}:images`).setLabel("edit images").setStyle(ButtonStyle.Secondary),
  );
  const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`embed:section:${name}:fields`).setLabel("edit fields").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`embed:preview:${name}`).setLabel("preview").setStyle(ButtonStyle.Primary),
  );
  return [row1, row2, row3];
}

function makeInput(id: string, label: string, value: string | undefined, style: TextInputStyle = TextInputStyle.Short, required = false) {
  const input = new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(required)
    .setMaxLength(style === TextInputStyle.Paragraph ? 4000 : 1000);
  if (value) input.setValue(value.slice(0, style === TextInputStyle.Paragraph ? 4000 : 1000));
  return new ActionRowBuilder<TextInputBuilder>().addComponents(input);
}
function makeModal(saved: SavedEmbed, section: string) {
  const modal = new ModalBuilder().setCustomId(`embed:modal:${saved.name}:${section}`).setTitle(`Edit ${section} • ${saved.name}`.slice(0, 45));
  switch (section) {
    case "basic":
      modal.addComponents(makeInput("title", "Title", saved.title), makeInput("description", "Description", saved.description, TextInputStyle.Paragraph), makeInput("color", "Hex color, e.g. #7C3AED", saved.color)); break;
    case "author":
      modal.addComponents(makeInput("authorName", "Author name", saved.authorName), makeInput("authorIconURL", "Author icon URL or {user_avatar}", saved.authorIconURL)); break;
    case "footer":
      modal.addComponents(makeInput("footerText", "Footer text", saved.footerText), makeInput("footerIconURL", "Footer icon URL", saved.footerIconURL)); break;
    case "images":
      modal.addComponents(makeInput("thumbnailURL", "Thumbnail URL or {user_avatar}", saved.thumbnailURL), makeInput("imageURL", "Main image URL", saved.imageURL)); break;
    case "fields": {
      const existing = (saved.fields ?? []).map(f => `${f.name} | ${f.value} | ${f.inline ? "true" : "false"}`).join("\n");
      modal.addComponents(makeInput("fields", "One per line: name | value | true/false", existing, TextInputStyle.Paragraph)); break;
    }
  }
  return modal;
}
function canManage(interaction: ButtonInteraction | ModalSubmitInteraction) {
  return Boolean(interaction.memberPermissions?.has("ManageGuild"));
}

export async function handleEmbedButton(button: ButtonInteraction): Promise<void> {
  if (!button.guild) { await button.reply({ content: "Use the embed editor inside a server.", ephemeral: true }); return; }
  if (!canManage(button)) { await button.reply({ content: "You need Manage Server permission to edit saved embeds.", ephemeral: true }); return; }
  const parts = button.customId.split(":");
  const action = parts[1], name = parts[2];
  const saved = EmbedStore.get(button.guild.id, name);
  if (!saved) { await button.reply({ content: "That saved embed no longer exists.", ephemeral: true }); return; }
  if (action === "section") {
    const section = parts[3];
    if (!["basic", "author", "footer", "images", "fields"].includes(section)) { await button.reply({ content: "Unknown editor section.", ephemeral: true }); return; }
    await button.showModal(makeModal(saved, section)); return;
  }
  if (action === "preview") {
    await button.update({ content: `**Embed:** \`${saved.name}\``, embeds: [renderSavedEmbed(saved, button.user, button.guild, button.channel)], components: buildEditorComponents(name) }); return;
  }
  await button.reply({ content: "Unknown embed editor action.", ephemeral: true });
}

export async function handleEmbedModal(modal: ModalSubmitInteraction): Promise<void> {
  if (!modal.guild) { await modal.reply({ content: "Use the embed editor inside a server.", ephemeral: true }); return; }
  if (!canManage(modal)) { await modal.reply({ content: "You need Manage Server permission to edit saved embeds.", ephemeral: true }); return; }
  const parts = modal.customId.split(":"), name = parts[2], section = parts[3];
  const saved = EmbedStore.get(modal.guild.id, name);
  if (!saved) { await modal.reply({ content: "That saved embed no longer exists.", ephemeral: true }); return; }
  const get = (id: string) => modal.fields.getTextInputValue(id).trim();
  const patch: Partial<SavedEmbed> = {};
  if (section === "basic") {
    patch.title = get("title") || undefined; patch.description = get("description") || undefined;
    const color = get("color");
    if (color) {
      if (!/^#?[0-9a-f]{6}$/i.test(color)) { await modal.reply({ content: "Invalid color. Use a six-digit hex value such as #7C3AED.", ephemeral: true }); return; }
      patch.color = color.startsWith("#") ? color : `#${color}`;
    }
  } else if (section === "author") {
    patch.authorName = get("authorName") || undefined; patch.authorIconURL = get("authorIconURL") || undefined;
  } else if (section === "footer") {
    patch.footerText = get("footerText") || undefined; patch.footerIconURL = get("footerIconURL") || undefined;
  } else if (section === "images") {
    patch.thumbnailURL = get("thumbnailURL") || undefined; patch.imageURL = get("imageURL") || undefined;
  } else if (section === "fields") {
    const fields = get("fields").split("\n").map(line => line.trim()).filter(Boolean).map(line => {
      const [fieldName = "", value = "", inline = "false"] = line.split("|");
      return { name: fieldName.trim().slice(0, 256), value: value.trim().slice(0, 1024), inline: inline.trim().toLowerCase() === "true" };
    }).filter(f => f.name && f.value);
    if (fields.length > 25) { await modal.reply({ content: "An embed can have at most 25 fields.", ephemeral: true }); return; }
    patch.fields = fields;
  } else { await modal.reply({ content: "Unknown embed editor section.", ephemeral: true }); return; }

  try {
    const updated = EmbedStore.update(modal.guild.id, name, patch);
    await modal.reply({
      content: `⭐ successfully created an embed called: \`${name}\`. please select from the buttons below for what you'd like to edit! alternatively, you can edit these individually in slash commands with \`/embed edit\`.`,
      ephemeral: true, embeds: [renderSavedEmbed(updated, modal.user, modal.guild, modal.channel)], components: buildEditorComponents(name),
    });
  } catch (error) {
    console.error("Embed modal error:", error);
    if (!modal.replied && !modal.deferred) await modal.reply({ content: "Couldn't save those changes. Check the Termux logs.", ephemeral: true });
  }
}
