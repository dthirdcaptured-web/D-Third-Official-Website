import { cookie, issue, session } from "../../../../lib/portal-auth.js";
import { fetchWithoutRedirect } from "../../../../lib/fetch-without-redirect.js";
import { supabaseBaseUrl } from "../../../../lib/supabase-url.js";
import { boundedBody, checkOrigin, reply, throttle } from "../../../../lib/request-security.js";

async function auth(path, body, token) {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const base = supabaseBaseUrl(process.env.SUPABASE_URL, process.env.NODE_ENV !== "production");
  const response = await fetchWithoutRedirect(new URL("/auth/v1/" + path, base), {
    method: "POST", headers: { apikey: key, "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }) },
    body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (response.status === 429) throw reply({ error: "Authentication is busy. Try again in a minute." }, 429, { "Retry-After": "60" });
  if (response.status >= 500) {
    console.error("Supabase Auth unavailable (HTTP %d).", response.status);
    throw new Error("Authentication unavailable");
  }
  return response.ok ? response.json() : null;
}
export async function GET(request) {
  try {
    const current = await session(request.headers);
    if (current?.phase === "owner") {
      const limited = await throttle(request, "read", current.owner);
      if (limited) return limited;
    }
    return reply({ authenticated: current?.phase === "owner", expires: current?.expires });
  } catch { return reply({ error: "Studio temporarily unavailable." }, 503); }
}
export async function POST(request) {
  const origin = checkOrigin(request);
  if (origin) return origin;
  const isForm = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "application/x-www-form-urlencoded";
  const response = await signIn(request, isForm);
  if (!isForm) return response;

  // A native submission must work even before the React handler is ready.
  const data = await response.json();
  const headers = new Headers(response.headers);
  if (response.ok) {
    headers.delete("Content-Type");
    headers.set("Location", data.authenticated ? "/portal" : "/portal/login");
    return new Response(null, { status: 303, headers });
  }
  headers.set("Content-Type", "text/html; charset=utf-8");
  const message = data.error.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio sign-in</title><main><h1>Studio sign-in</h1><p>${message}</p><a href="/portal/login">Return to sign-in</a></main></html>`, { status: response.status, headers });
}

async function signIn(request, isForm) {
  const limited = await throttle(request, "password");
  if (limited) return limited;
  const bounded = await boundedBody(request, 4096);
  if (bounded instanceof Response) return bounded;
  const input = isForm
    ? Object.fromEntries(new URLSearchParams(await bounded.text()))
    : await bounded.json().catch(() => null);
  if (!input) return reply({ error: "Enter your sign-in details." }, 400);
  try {
    const owner = process.env.PORTAL_OWNER_ID;
    const missing = ["PORTAL_OWNER_ID", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_URL"].filter(name => !process.env[name]?.trim());
    if (missing.length) {
      console.error("Portal sign-in configuration missing: %s", missing.join(", "));
      return reply({ error: "Studio sign-in setup is incomplete. Contact the studio administrator." }, 503);
    }
    if (typeof input.email !== "string" || typeof input.password !== "string") return reply({ error: "Enter email and password." }, 400);
    const data = await auth("token?grant_type=password", { email: input.email, password: input.password });
    if (!data) return reply({ error: "Sign-in failed." }, 401);
    if (data.user?.id !== owner) return reply({ error: "Studio access required." }, 403);
    const expires = Date.now() + 8 * 3600000;
    return reply({ authenticated: true }, 200, { "Set-Cookie": await issue({ phase: "owner", owner, expires }, 8 * 3600) });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("Portal authentication unavailable during password sign-in.");
    return reply({ error: "Authentication temporarily unavailable." }, 503);
  }
}
export async function DELETE(request) {
  const origin = checkOrigin(request);
  if (origin) return origin;
  try {
    await session(request.headers, "delete");
    return reply({ authenticated: false }, 200, { "Set-Cookie": cookie("", 0) });
  } catch { return reply({ error: "Sign-out failed. Please retry." }, 503); }
}
