import { useMemo, useState } from "react";
import { ArrowRight, HardDrive, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import type { AppCatalogEntry } from "../lib/apps";

interface Props {
  apps: AppCatalogEntry[];
}

export default function AppStoreBrowser({ apps }: Props) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const counts = new Map<string, { id: string; label: string; count: number }>();
    for (const app of apps) {
      const existing = counts.get(app.category);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(app.category, {
          id: app.category,
          label: app.categoryLabel,
          count: 1,
        });
      }
    }
    return Array.from(counts.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [apps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      if (selectedCategory !== "all" && app.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q) ||
        app.tagline.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q) ||
        (app.license ?? "").toLowerCase().includes(q)
      );
    });
  }, [apps, query, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-ds-border bg-ds-mantle/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ds-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps by name, category, or purpose..."
            aria-label="Search apps"
            className="w-full rounded-lg border border-ds-border bg-ds-crust py-2 pl-9 pr-9 text-sm text-ds-fg placeholder:text-ds-muted focus:border-ds-primary focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ds-muted hover:text-ds-fg"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              selectedCategory === "all"
                ? "bg-ds-primary text-ds-crust"
                : "border border-ds-border bg-ds-bg text-ds-muted hover:text-ds-fg"
            }`}
          >
            All ({apps.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                selectedCategory === cat.id
                  ? "bg-ds-primary text-ds-crust"
                  : "border border-ds-border bg-ds-bg text-ds-muted hover:text-ds-fg"
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-ds-border bg-ds-mantle/80 px-6 py-14 text-center">
          <p className="text-sm font-medium text-ds-fg">No matching apps found.</p>
          <p className="mt-1 text-xs text-ds-muted">
            Try clearing your filter, or point DiskSteward at any CasaOS, Runtipi, or custom Git
            catalog.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedCategory("all");
            }}
            className="mt-4 rounded-md border border-ds-border bg-ds-surface px-3.5 py-1.5 text-xs font-medium text-ds-fg hover:bg-ds-surface-hover"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((app) => {
            const readOnlyCount = app.bindings.filter((b) => b.read_only).length;
            return (
              <a
                key={app.id}
                href={`/apps/${app.id}/`}
                className="group flex flex-col justify-between rounded-xl border border-ds-border/90 bg-ds-mantle/90 p-5 transition hover:border-ds-primary/70 hover:bg-ds-surface/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ds-border bg-ds-bg p-1.5">
                        {app.iconUrl && (
                          <img
                            src={app.iconUrl}
                            alt=""
                            width={44}
                            height={44}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-base font-semibold text-ds-fg group-hover:text-ds-primary">
                            {app.name}
                          </h2>
                          {app.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-ds-primary/15 px-2 py-0.5 text-[10px] font-medium text-ds-primary">
                              <Sparkles className="h-2.5 w-2.5" />
                              Featured
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-ds-muted">
                          <span>{app.categoryLabel}</span>
                          <span>·</span>
                          <span className="font-mono">{app.version}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-ds-muted">{app.tagline}</p>
                </div>

                <div className="mt-5 space-y-3 border-t border-ds-border/60 pt-3.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {app.bindings.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded bg-ds-bg px-2 py-0.5 text-ds-muted">
                        <HardDrive className="h-3 w-3 text-ds-primary" />
                        {app.bindings.length} named dir{app.bindings.length > 1 ? "s" : ""}
                        {readOnlyCount > 0 ? ` (${readOnlyCount} ro)` : ""}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-ds-bg px-2 py-0.5 text-ds-muted">
                        System volume only
                      </span>
                    )}

                    {app.capabilities.length === 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-ds-success/10 px-2 py-0.5 text-ds-success">
                        <ShieldCheck className="h-3 w-3" />
                        Unprivileged
                      </span>
                    )}

                    {app.license && (
                      <span className="rounded bg-ds-bg px-2 py-0.5 font-mono text-ds-muted">
                        {app.license}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-ds-primary">
                    <span>Inspect bindings & Compose</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
