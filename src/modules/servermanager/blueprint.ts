export const BLUEPRINT_FORMAT = "starlight-server-blueprint";
export const BLUEPRINT_VERSION = 1 as const;

export const SAFE_ROLE_PERMISSIONS = [
  "ViewChannel",
  "SendMessages",
  "ReadMessageHistory",
  "ManageMessages",
  "ModerateMembers",
  "Connect",
  "Speak",
  "MoveMembers",
  "MuteMembers",
  "DeafenMembers",
  "CreateEvents",
  "ManageEvents",
  "AttachFiles",
  "EmbedLinks",
  "UseApplicationCommands",
] as const;

export type SafeRolePermission = typeof SAFE_ROLE_PERMISSIONS[number];
export type BlueprintSource = "builtin" | "custom";
export type ChannelKind = "text" | "announcement" | "voice" | "stage" | "forum";
export type ChannelVisibility = "public" | "staff" | "private";

export type TemplateFeature =
  | "announcements"
  | "events"
  | "suggestions"
  | "voice_rooms"
  | "support_layout";

export interface RoleBlueprint {
  key: string;
  name: string;
  color?: number;
  hoist?: boolean;
  mentionable?: boolean;
  permissions: SafeRolePermission[];
}

export interface ChannelBlueprint {
  key: string;
  name: string;
  type: ChannelKind;
  visibility: ChannelVisibility;
  topic?: string;
  slowmodeSeconds?: number;
}

export interface CategoryBlueprint {
  key: string;
  name: string;
  channels: ChannelBlueprint[];
}

export interface ServerBlueprint {
  format: typeof BLUEPRINT_FORMAT;
  version: typeof BLUEPRINT_VERSION;
  id: string;
  name: string;
  description: string;
  source: BlueprintSource;
  accentColor: number;
  roles: RoleBlueprint[];
  categories: CategoryBlueprint[];
  features: TemplateFeature[];
}

const permissionSet = new Set<string>(SAFE_ROLE_PERMISSIONS);
const featureSet = new Set<string>([
  "announcements",
  "events",
  "suggestions",
  "voice_rooms",
  "support_layout",
]);

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function stringValue(
  value: unknown,
  label: string,
  max: number,
  min = 1,
): string {
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const result = value.trim();
  if (result.length < min || result.length > max) {
    throw new Error(`${label} must be ${min}-${max} characters.`);
  }
  return result;
}

function keyValue(value: unknown, label: string): string {
  const key = stringValue(value, label, 48);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(key)) {
    throw new Error(`${label} must use lowercase letters, numbers, and hyphens.`);
  }
  return key;
}

export function validateBlueprint(value: unknown): ServerBlueprint {
  const root = object(value, "Blueprint");

  if (root.format !== BLUEPRINT_FORMAT || root.version !== BLUEPRINT_VERSION) {
    throw new Error("Unsupported server blueprint format or version.");
  }

  const source = root.source;
  if (source !== "builtin" && source !== "custom") {
    throw new Error("Blueprint source must be builtin or custom.");
  }

  const id = keyValue(root.id, "Blueprint ID");
  const name = stringValue(root.name, "Blueprint name", 80);
  const description = stringValue(root.description, "Description", 300);
  const accentColor = root.accentColor;

  if (
    typeof accentColor !== "number" ||
    !Number.isInteger(accentColor) ||
    accentColor < 0 ||
    accentColor > 0xffffff
  ) {
    throw new Error("Accent color must be a valid hexadecimal color number.");
  }

  if (!Array.isArray(root.roles) || root.roles.length < 1 || root.roles.length > 50) {
    throw new Error("Blueprint must contain between 1 and 50 roles.");
  }

  if (
    !Array.isArray(root.categories) ||
    root.categories.length < 1 ||
    root.categories.length > 25
  ) {
    throw new Error("Blueprint must contain between 1 and 25 categories.");
  }

  const roleKeys = new Set<string>();
  const roles: RoleBlueprint[] = root.roles.map((entry, index) => {
    const raw = object(entry, `Role ${index + 1}`);
    const key = keyValue(raw.key, `Role ${index + 1} key`);
    if (roleKeys.has(key)) throw new Error(`Duplicate role key: ${key}`);
    roleKeys.add(key);

    const roleName = stringValue(raw.name, `Role ${key} name`, 100);
    const rawPermissions = raw.permissions ?? [];
    if (!Array.isArray(rawPermissions)) {
      throw new Error(`Permissions for role ${key} must be an array.`);
    }

    const permissions: SafeRolePermission[] = [];
    for (const permission of rawPermissions) {
      if (typeof permission !== "string" || !permissionSet.has(permission)) {
        throw new Error(`Unsafe or unsupported permission in role ${key}.`);
      }
      if (!permissions.includes(permission as SafeRolePermission)) {
        permissions.push(permission as SafeRolePermission);
      }
    }

    let color: number | undefined;
    if (raw.color !== undefined) {
      if (
        typeof raw.color !== "number" ||
        !Number.isInteger(raw.color) ||
        raw.color < 0 ||
        raw.color > 0xffffff
      ) {
        throw new Error(`Invalid color for role ${key}.`);
      }
      color = raw.color;
    }

    return {
      key,
      name: roleName,
      ...(color === undefined ? {} : { color }),
      ...(typeof raw.hoist === "boolean" ? { hoist: raw.hoist } : {}),
      ...(typeof raw.mentionable === "boolean" ? { mentionable: raw.mentionable } : {}),
      permissions,
    };
  });

  const categoryKeys = new Set<string>();
  const categories: CategoryBlueprint[] = [];
  let totalChannels = 0;

  for (let index = 0; index < root.categories.length; index++) {
    const rawCategory = object(root.categories[index], `Category ${index + 1}`);
    const key = keyValue(rawCategory.key, `Category ${index + 1} key`);
    if (categoryKeys.has(key)) throw new Error(`Duplicate category key: ${key}`);
    categoryKeys.add(key);

    const categoryName = stringValue(rawCategory.name, `Category ${key} name`, 100);
    if (!Array.isArray(rawCategory.channels)) {
      throw new Error(`Channels for category ${key} must be an array.`);
    }

    const channelKeys = new Set<string>();
    const channels: ChannelBlueprint[] = rawCategory.channels.map((entry, channelIndex) => {
      const raw = object(entry, `Channel ${channelIndex + 1} in ${key}`);
      const channelKey = keyValue(raw.key, "Channel key");
      if (channelKeys.has(channelKey)) {
        throw new Error(`Duplicate channel key in ${key}: ${channelKey}`);
      }
      channelKeys.add(channelKey);

      const type = raw.type;
      if (!["text", "announcement", "voice", "stage", "forum"].includes(String(type))) {
        throw new Error(`Unsupported channel type in ${key}.`);
      }

      const visibility = raw.visibility;
      if (!["public", "staff", "private"].includes(String(visibility))) {
        throw new Error(`Invalid channel visibility for ${channelKey}.`);
      }

      let topic: string | undefined;
      if (raw.topic !== undefined) {
        topic = stringValue(raw.topic, `Topic for ${channelKey}`, 1024, 0);
      }

      let slowmodeSeconds: number | undefined;
      if (raw.slowmodeSeconds !== undefined) {
        if (
          typeof raw.slowmodeSeconds !== "number" ||
          !Number.isInteger(raw.slowmodeSeconds) ||
          raw.slowmodeSeconds < 0 ||
          raw.slowmodeSeconds > 21600
        ) {
          throw new Error(`Invalid slowmode for ${channelKey}.`);
        }
        slowmodeSeconds = raw.slowmodeSeconds;
      }

      totalChannels++;
      return {
        key: channelKey,
        name: stringValue(raw.name, `Channel ${channelKey} name`, 100),
        type: type as ChannelKind,
        visibility: visibility as ChannelVisibility,
        ...(topic === undefined ? {} : { topic }),
        ...(slowmodeSeconds === undefined ? {} : { slowmodeSeconds }),
      };
    });

    categories.push({ key, name: categoryName, channels });
  }

  if (totalChannels < 1 || totalChannels > 120) {
    throw new Error("Blueprint must contain between 1 and 120 channels.");
  }

  if (!Array.isArray(root.features) || root.features.length > 5) {
    throw new Error("Blueprint features must be an array of supported features.");
  }

  const features: TemplateFeature[] = [];
  for (const feature of root.features) {
    if (typeof feature !== "string" || !featureSet.has(feature)) {
      throw new Error(`Unsupported template feature: ${String(feature)}`);
    }
    if (!features.includes(feature as TemplateFeature)) {
      features.push(feature as TemplateFeature);
    }
  }

  return {
    format: BLUEPRINT_FORMAT,
    version: BLUEPRINT_VERSION,
    id,
    name,
    description,
    source,
    accentColor,
    roles,
    categories,
    features,
  };
}
