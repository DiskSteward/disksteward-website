import type { APIRoute } from "astro";
import { loadAppStoreCatalog } from "../../lib/apps";

export const prerender = true;

export const GET: APIRoute = async () => {
  const catalog = await loadAppStoreCatalog();
  return new Response(
    JSON.stringify(
      {
        store: catalog.store,
        count: catalog.apps.length,
        apps: catalog.apps.map(({ iconSvg: _icon, ...rest }) => rest),
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
      },
    }
  );
};
