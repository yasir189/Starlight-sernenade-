import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { PRESETS } from "./presets.js";
import type { StudioDesign } from "./types.js";
import { parseDesign } from "./validate.js";

export type Library = "channels" | "roles";
const root = (lib: Library) => path.join(process.env.DATA_DIR ?? "./data", "studio", lib);

/** Built-ins first, then saved files. A saved file with the same id replaces the built-in. */
export async function listPalettes(lib: Library): Promise<StudioDesign[]> {
  const found = new Map(PRESETS.filter((p) => p.kind === lib).map((p) => [p.id, p]));
  const files = await readdir(root(lib)).catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return [] as string[];
    throw e;
  });
  for (const file of files.filter((f) => f.endsWith(".json")).sort()) {
    try {
      const d = parseDesign(JSON.parse(await readFile(path.join(root(lib), file), "utf8")));
      found.set(d.id, d);
    } catch (e) {
      console.warn(`[studio] skipped ${file}:`, e instanceof Error ? e.message : e);
    }
  }
  return [...found.values()];
}

export async function getPalette(lib: Library, id: string): Promise<StudioDesign | undefined> {
  return (await listPalettes(lib)).find((p) => p.id === id);
}

/** Atomic write. A "server" design is split into both libraries. */
export async function saveDesign(design: StudioDesign): Promise<Library[]> {
  const saved: Library[] = [];
  for (const lib of ["channels", "roles"] as const) {
    const has = lib === "channels" ? design.categories.length : design.roles.length;
    if (!has) continue;
    const part: StudioDesign = { ...design, kind: lib, categories: lib === "channels" ? design.categories : [], roles: lib === "roles" ? design.roles : [] };
    await mkdir(root(lib), { recursive: true });
    const target = path.join(root(lib), `${design.id}.json`);
    const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temp, JSON.stringify(part, null, 2), "utf8");
    await rename(temp, target);
    saved.push(lib);
  }
  return saved;
}
