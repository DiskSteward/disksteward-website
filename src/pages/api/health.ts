import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const cf = (request as Request & { cf?: { colo?: string; country?: string } }).cf;

  return new Response(
    JSON.stringify(
      {
        status: "ok",
        service: "disksteward-website",
        runtime: "cloudflare-workers",
        edge: {
          colo: cf?.colo ?? "local",
          country: cf?.country ?? null,
        },
        timestamp: new Date().toISOString(),
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    }
  );
};
