import app from "./.open-next/worker.js";
import { supabaseBaseUrl } from "./lib/supabase-url.js";
export * from "./.open-next/worker.js";

export default {
  ...app,
  async scheduled(_event, env) {
    const url = new URL("/rest/v1/portfolio_media", supabaseBaseUrl(env.SUPABASE_URL));
    url.search = "select=id&published=eq.true&limit=1";
    const response = await fetch(url, {
      method: "HEAD",
      redirect: "error",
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
