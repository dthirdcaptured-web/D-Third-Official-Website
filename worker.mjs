import app from "./.open-next/worker.js";
import { fetchWithoutRedirect } from "./lib/fetch-without-redirect.js";
import { supabaseBaseUrl } from "./lib/supabase-url.js";
export * from "./.open-next/worker.js";

export default {
  ...app,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if ((request.method === "GET" || request.method === "HEAD") &&
        /^\/portal\/login\/?$/.test(url.pathname) &&
        ["email", "password", "code"].some(name => url.searchParams.has(name))) {
      return new Response(null, { status: 303, headers: {
        Location: "/portal/login", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
      } });
    }
    return app.fetch(request, env, ctx);
  },
  async scheduled(_event, env) {
    const url = new URL("/rest/v1/portfolio_media", supabaseBaseUrl(env.SUPABASE_URL));
    url.search = "select=id&published=eq.true&limit=1";
    const response = await fetchWithoutRedirect(url, {
      method: "HEAD",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Portfolio health check failed (HTTP ${response.status})`);
  },
};
export { PortalSecurity } from "./lib/portal-security-object.mjs";
