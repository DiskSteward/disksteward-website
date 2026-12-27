import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import YAML from "yaml";

export interface AppBinding {
  var: string;
  kind: "data" | "library" | string;
  optional?: boolean;
  read_only?: boolean;
  suggest?: string;
  label: string;
  description?: string;
}

export interface AppEnvVar {
  name: string;
  type: string;
  label: string;
  default?: string | number | boolean;
  hint?: string;
  length?: number;
}

export interface AppCatalogEntry {
  id: string;
  name: string;
  version: string;
  category: string;
  categoryLabel: string;
  featured: boolean;
  tagline: string;
  description: string;
  notes?: string;
  architectures: string[];
  main?: string;
  port?: number;
  scheme?: string;
  source?: string;
  license?: string;
  bindings: AppBinding[];
  env: AppEnvVar[];
  ports: number[];
  capabilities: string[];
  services: string[];
  volumes: string[];
  iconSvg: string;
  composePreview: string;
  repoUrl: string;
}

export interface StoreMeta {
  id: string;
  name: string;
  description: string;
  url: string;
}

export const CATEGORY_LABELS: Record<string, string> = {
  media: "Media",
  "photos-docs": "Photos & Docs",
  "sync-backup": "Sync & Backup",
  sync: "Sync & Backup",
  backup: "Sync & Backup",
  downloads: "Downloads",
  "files-sharing": "Files & Sharing",
  files: "Files & Sharing",
  utilities: "Utilities",
  security: "Security",
};

export function formatCategory(category: string): string {
  return (
    CATEGORY_LABELS[category] ??
    category
      .split(/[-_]/g)
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
      .join(" ")
  );
}

function findLocalStoreDir(): string | null {
  const candidates = [
    resolve(process.cwd(), "vendor/disksteward-apps"),
    resolve(process.cwd(), "../disksteward-apps"),
  ];
  for (const dir of candidates) {
    if (existsSync(join(dir, "apps"))) {
      return dir;
    }
  }
  return null;
}

function parseAppEntry(
  id: string,
  composeRaw: string,
  iconSvg: string,
  storeUrl: string
): AppCatalogEntry {
  const doc = YAML.parse(composeRaw) as Record<string, unknown>;
  const meta = (doc?.["x-disksteward"] ?? {}) as Record<string, unknown>;
  const servicesObj = (doc?.services ?? {}) as Record<string, unknown>;
  const volumesObj = (doc?.volumes ?? {}) as Record<string, unknown>;

  const cleanComposeObj: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc ?? {})) {
    if (key !== "x-disksteward") {
      cleanComposeObj[key] = value;
    }
  }

  const requires = (meta.requires ?? {}) as {
    ports?: number[];
    capabilities?: string[];
  };
  const category = String(meta.category ?? "utilities");

  return {
    id,
    name: String(meta.name ?? id),
    version: String(meta.version ?? "latest"),
    category,
    categoryLabel: formatCategory(category),
    featured: Boolean(meta.featured),
    tagline: String(meta.tagline ?? ""),
    description: String(meta.description ?? ""),
    notes: meta.notes ? String(meta.notes) : undefined,
    architectures: Array.isArray(meta.architectures)
      ? meta.architectures.map(String)
      : ["amd64"],
    main: meta.main ? String(meta.main) : undefined,
    port: typeof meta.port === "number" ? meta.port : undefined,
    scheme: meta.scheme ? String(meta.scheme) : undefined,
    source: meta.source ? String(meta.source) : undefined,
    license: meta.license ? String(meta.license) : undefined,
    bindings: Array.isArray(meta.bindings) ? (meta.bindings as AppBinding[]) : [],
    env: Array.isArray(meta.env) ? (meta.env as AppEnvVar[]) : [],
    ports: Array.isArray(requires.ports) ? requires.ports.map(Number) : [],
    capabilities: Array.isArray(requires.capabilities)
      ? requires.capabilities.map(String)
      : [],
    services: Object.keys(servicesObj),
    volumes: Object.keys(volumesObj),
    iconSvg,
    composePreview: YAML.stringify(cleanComposeObj, { lineWidth: 100 }).trim(),
    repoUrl: `${storeUrl.replace(/\/$/, "")}/tree/main/apps/${id}`,
  };
}

let cachedCatalog: { store: StoreMeta; apps: AppCatalogEntry[] } | null = null;

export async function loadAppStoreCatalog(): Promise<{
  store: StoreMeta;
  apps: AppCatalogEntry[];
}> {
  if (cachedCatalog) return cachedCatalog;

  const defaultStore: StoreMeta = {
    id: "disksteward",
    name: "DiskSteward Official Apps",
    description:
      "Curated Docker Compose apps tailored for DiskSteward cold-data home servers.",
    url: "https://github.com/DiskSteward/disksteward-apps",
  };

  const localDir = findLocalStoreDir();
  if (localDir) {
    let store = defaultStore;
    const storeYamlPath = join(localDir, "store.yaml");
    if (existsSync(storeYamlPath)) {
      const parsed = YAML.parse(readFileSync(storeYamlPath, "utf-8")) as Partial<StoreMeta>;
      store = {
        id: parsed.id ?? defaultStore.id,
        name: parsed.name ?? defaultStore.name,
        description: parsed.description ?? defaultStore.description,
        url: parsed.url ?? defaultStore.url,
      };
    }

    const appsDir = join(localDir, "apps");
    const entries = readdirSync(appsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    const apps: AppCatalogEntry[] = [];
    for (const id of entries) {
      const composePath = join(appsDir, id, "docker-compose.yml");
      if (!existsSync(composePath)) continue;
      const composeRaw = readFileSync(composePath, "utf-8");
      const iconPath = join(appsDir, id, "icon.svg");
      const iconSvg = existsSync(iconPath) ? readFileSync(iconPath, "utf-8") : "";
      apps.push(parseAppEntry(id, composeRaw, iconSvg, store.url));
    }

    apps.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    cachedCatalog = { store, apps };
    return cachedCatalog;
  }

  // Fallback: fetch directly from the public GitHub repository
  const res = await fetch(
    "https://api.github.com/repos/DiskSteward/disksteward-apps/contents/apps",
    {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "disksteward-website-build",
      },
    }
  );
  if (!res.ok) {
    cachedCatalog = { store: defaultStore, apps: [] };
    return cachedCatalog;
  }
  const items = (await res.json()) as Array<{ name: string; type: string }>;
  const dirs = items.filter((i) => i.type === "dir").map((i) => i.name);

  const apps = await Promise.all(
    dirs.map(async (id) => {
      const base = `https://raw.githubusercontent.com/DiskSteward/disksteward-apps/main/apps/${id}`;
      const [composeRes, iconRes] = await Promise.all([
        fetch(`${base}/docker-compose.yml`),
        fetch(`${base}/icon.svg`),
      ]);
      if (!composeRes.ok) return null;
      const composeRaw = await composeRes.text();
      const iconSvg = iconRes.ok ? await iconRes.text() : "";
      return parseAppEntry(id, composeRaw, iconSvg, defaultStore.url);
    })
  );

  const validApps = apps
    .filter((a): a is AppCatalogEntry => a !== null)
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  cachedCatalog = { store: defaultStore, apps: validApps };
  return cachedCatalog;
}
