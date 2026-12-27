# DiskSteward Website

Official website, documentation, and App Store directory for [DiskSteward](https://github.com/DiskSteward/steward-core), hosted on Cloudflare Workers at [disksteward.randomutils.top](https://disksteward.randomutils.top).

## Stack

- **Astro 7** (`output: "static"` with opt-in per-route SSR)
- **Starlight** for documentation (`/docs/*`) with built-in Pagefind search
- **Tailwind CSS v4** & **React 19** islands
- **Cloudflare Workers with Static Assets** (`@astrojs/cloudflare` + `cloudflare.config.ts`)

## Development

```sh
pnpm install
pnpm dev
```

## Verification & Deploy

```sh
pnpm check      # Astro + TypeScript checks
pnpm build      # Build static pages, Pagefind index, and Cloudflare Worker bundle
pnpm cf:dry-run # Validate Cloudflare Workers bundle locally
pnpm cf:deploy  # Deploy directly to Cloudflare Workers
```

## CI/CD Setup

Pushes to `main` automatically run `pnpm check`, `pnpm build`, and `cf deploy --prebuilt` via `.github/workflows/deploy.yml`. Pull requests run checks and upload a preview Worker version.

Required GitHub repository secrets:

- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with **Workers Scripts: Edit**, **Workers Routes: Edit**, and **Zone: DNS: Edit** (on `randomutils.top`, required for Workers Custom Domains).
- `CLOUDFLARE_ACCOUNT_ID` — Your Cloudflare Account ID.

## License

Licensed under the [Apache License 2.0](./LICENSE).
