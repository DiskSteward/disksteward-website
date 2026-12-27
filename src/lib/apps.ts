import YAML from "yaml";

export const APPSTORE_SITE_URL = "https://disksteward.github.io/disksteward-apps";
export const APPSTORE_INDEX_URL = `${APPSTORE_SITE_URL}/index.json`;
export const APPSTORE_CACHE_CONTROL =
  "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

const CACHE_TTL_MS = 5 * 60 * 1000;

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
  required?: boolean;
  secret?: boolean;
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
  iconUrl: string;
  composeUrl: string;
  composeSha256: string;
  repoUrl: string;
}

export interface AppDetailEntry extends AppCatalogEntry {
  services: string[];
  volumes: string[];
  composePreview: string;
}

export interface StoreMeta {
  id: string;
  name: string;
  description: string;
  url: string;
  siteUrl: string;
  indexUrl: string;
}

interface RemoteIndexEntry {
  id: string;
  name: string;
  version: string;
  category?: string;
  compose: string;
  compose_sha256?: string;
  tagline?: string;
  description?: string;
  featured?: boolean;
  notes?: string;
  icon?: string;
  architectures?: string[];
  main?: string;
  port?: number;
  scheme?: string;
  bindings?: AppBinding[];
  env?: AppEnvVar[];
  requires?: {
    ports?: number[];
    capabilities?: string[];
  };
  source?: string;
  license?: string;
}

interface RemoteIndex {
  schema?: number;
  store?: {
    id?: string;
    name?: string;
    description?: string;
    url?: string;
  };
  apps?: RemoteIndexEntry[];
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

function resolveStoreAsset(baseUrl: string, ref: string | undefined): string {
  const trimmed = (ref ?? "").trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(trimmed.replace(/^\/+/, ""), normalizedBase).toString();
}

function mapRemoteEntry(
  raw: RemoteIndexEntry,
  storeRepoUrl: string,
  siteUrl: string
): AppCatalogEntry {
  const category = String(raw.category ?? "utilities");
  const ports = Array.isArray(raw.requires?.ports)
    ? raw.requires.ports.map(Number)
    : typeof raw.port === "number"
      ? [raw.port]
      : [];
  const capabilities = Array.isArray(raw.requires?.capabilities)
    ? raw.requires.capabilities.map(String)
    : [];

  return {
    id: raw.id,
    name: String(raw.name ?? raw.id),
    version: String(raw.version ?? "latest"),
    category,
    categoryLabel: formatCategory(category),
    featured: Boolean(raw.featured),
    tagline: String(raw.tagline ?? ""),
    description: String(raw.description ?? ""),
    notes: raw.notes ? String(raw.notes) : undefined,
    architectures: Array.isArray(raw.architectures)
      ? raw.architectures.map(String)
      : ["amd64"],
    main: raw.main ? String(raw.main) : undefined,
    port: typeof raw.port === "number" ? raw.port : undefined,
    scheme: raw.scheme ? String(raw.scheme) : undefined,
    source: raw.source ? String(raw.source) : undefined,
    license: raw.license ? String(raw.license) : undefined,
    bindings: Array.isArray(raw.bindings) ? raw.bindings : [],
    env: Array.isArray(raw.env) ? raw.env : [],
    ports,
    capabilities,
    iconUrl: resolveStoreAsset(siteUrl, raw.icon),
    composeUrl: resolveStoreAsset(siteUrl, raw.compose),
    composeSha256: String(raw.compose_sha256 ?? ""),
    repoUrl: `${storeRepoUrl.replace(/\/$/, "")}/tree/main/apps/${raw.id}`,
  };
}

function edgeFetch(url: string): Promise<Response> {
  // `cf` cache options are honored by Cloudflare Workers and ignored by Node fetch.
  return fetch(url, {
    headers: {
      Accept: "application/json, text/plain, */*",
      "User-Agent": "disksteward-website",
    },
    cf: {
      cacheTtl: 300,
      cacheEverything: true,
    },
  } as RequestInit);
}

interface CachedCatalog {
  fetchedAt: number;
  store: StoreMeta;
  apps: AppCatalogEntry[];
}

interface CachedCompose {
  fetchedAt: number;
  composePreview: string;
  services: string[];
  volumes: string[];
}

let catalogCache: CachedCatalog | null = null;
const composeCache = new Map<string, CachedCompose>();

export async function loadAppStoreCatalog(): Promise<{
  store: StoreMeta;
  apps: AppCatalogEntry[];
}> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.fetchedAt < CACHE_TTL_MS) {
    return { store: catalogCache.store, apps: catalogCache.apps };
  }

  const defaultStore: StoreMeta = {
    id: "disksteward",
    name: "DiskSteward Official Apps",
    description:
      "Curated Docker Compose apps tailored for DiskSteward cold-data home servers.",
    url: "https://github.com/DiskSteward/disksteward-apps",
    siteUrl: APPSTORE_SITE_URL,
    indexUrl: APPSTORE_INDEX_URL,
  };

  try {
    const res = await edgeFetch(APPSTORE_INDEX_URL);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${APPSTORE_INDEX_URL}`);
    }
    const payload = (await res.json()) as RemoteIndex;
    const store: StoreMeta = {
      id: payload.store?.id || defaultStore.id,
      name: payload.store?.name || defaultStore.name,
      description: payload.store?.description || defaultStore.description,
      url: payload.store?.url || defaultStore.url,
      siteUrl: APPSTORE_SITE_URL,
      indexUrl: APPSTORE_INDEX_URL,
    };

    const rawApps = Array.isArray(payload.apps) ? payload.apps : [];
    const apps = rawApps
      .map((entry) => mapRemoteEntry(entry, store.url, store.siteUrl))
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    catalogCache = { fetchedAt: now, store, apps };
    return { store, apps };
  } catch (err) {
    if (catalogCache) {
      return { store: catalogCache.store, apps: catalogCache.apps };
    }
    console.error("Failed to fetch App Store catalog:", err);
    return { store: defaultStore, apps: [] };
  }
}

export async function loadAppDetail(id: string): Promise<{
  store: StoreMeta;
  app: AppDetailEntry | null;
}> {
  const { store, apps } = await loadAppStoreCatalog();
  const base = apps.find((entry) => entry.id === id);
  if (!base) {
    return { store, app: null };
  }

  const cacheKey = `${base.id}:${base.composeSha256 || base.version}`;
  const now = Date.now();
  const cached = composeCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return {
      store,
      app: {
        ...base,
        composePreview: cached.composePreview,
        services: cached.services,
        volumes: cached.volumes,
      },
    };
  }

  let composePreview = "";
  let services: string[] = base.main ? [base.main] : [];
  let volumes: string[] = [];

  if (base.composeUrl) {
    try {
      const res = await edgeFetch(base.composeUrl);
      if (res.ok) {
        const raw = await res.text();
        composePreview = raw.trim();
        const doc = YAML.parse(raw) as Record<string, unknown> | null;
        if (doc && typeof doc === "object") {
          const servicesObj = doc.services;
          if (servicesObj && typeof servicesObj === "object") {
            services = Object.keys(servicesObj as Record<string, unknown>);
          }
          const volumesObj = doc.volumes;
          if (volumesObj && typeof volumesObj === "object") {
            volumes = Object.keys(volumesObj as Record<string, unknown>);
          }
        }
        composeCache.set(cacheKey, {
          fetchedAt: now,
          composePreview,
          services,
          volumes,
        });
      }
    } catch (err) {
      if (cached) {
        composePreview = cached.composePreview;
        services = cached.services;
        volumes = cached.volumes;
      } else {
        console.error(`Failed to fetch compose for ${base.id}:`, err);
      }
    }
  }

  return {
    store,
    app: {
      ...base,
      composePreview,
      services,
      volumes,
    },
  };
}
