// oscarlogs Worker
//
// Static files in ./public are served directly by Workers static assets.
// This Worker only runs for requests that don't match a file, which lets it
// add small API routes alongside the static site.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // GET /api/edge — show what Cloudflare's edge knows about this request.
    if (url.pathname === "/api/edge") {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed" }, 405, { allow: "GET" });
      }

      // request.cf is populated by Cloudflare's network on every request.
      const cf = request.cf || {};
      return json({
        colo: cf.colo ?? null,                     // data center (IATA code) that served you
        country: cf.country ?? null,
        city: cf.city ?? null,
        asn: cf.asn ?? null,                       // your network's autonomous system number
        asOrganization: cf.asOrganization ?? null, // e.g. your ISP
        httpProtocol: cf.httpProtocol ?? null,     // e.g. HTTP/2, HTTP/3
        tlsVersion: cf.tlsVersion ?? null,
        clientTcpRttMs: cf.clientTcpRtt ?? null,   // round-trip time between you and the edge
        rayId: request.headers.get("cf-ray"),
        servedAt: new Date().toISOString(),
      });
    }

    // Unknown API route.
    if (url.pathname.startsWith("/api/")) {
      return json({ error: "Not found" }, 404);
    }

    // Everything else: fall back to static assets (returns their 404 if no match).
    return env.ASSETS.fetch(request);
  },
};

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      // Per-request data: never cache it.
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}
