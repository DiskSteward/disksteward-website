import type { APIRoute } from "astro";
import { APPSTORE_CACHE_CONTROL, loadAppStoreCatalog } from "../../lib/apps";

export const prerender = false;

export const GET: APIRoute = async () => {
  const catalog = await loadAppStoreCatalog();
  return new Response(
    JSON.stringify(
      {
        store: catalog.store,
        count: catalog.apps.length,
        apps: catalog.apps,
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": APPSTORE_CACHE_CONTROL,
      },
    }
  );
};
