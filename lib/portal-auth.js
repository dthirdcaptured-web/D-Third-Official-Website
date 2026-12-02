import { state, throttle, checkOrigin, reply } from "./request-security.js";

export const COOKIE = "dthird_owner_v2";
export function sessionKey(headers) {
  const token = headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  return /^[a-f0-9-]{36}$/.test(token || "") ? token : null;
}
export function cookie(token, ttl) {
  return COOKIE + "=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + ttl +
    (process.env.NODE_ENV === "production" ? "; Secure" : "");
}
export async function session(headers, action = "read") {
  const key = sessionKey(headers);
  if (!key) return null;
  const { result } = await state("session/" + key, { action });
  return result && result.owner === process.env.PORTAL_OWNER_ID ? result : null;
}
export async function issue(value, ttl) {
  const token = crypto.randomUUID();
  await state("session/" + token, { action: "put", value, ttl });
  return cookie(token, ttl);
}
export async function guard(request, extra) {
  const origin = checkOrigin(request);
  if (origin) return origin;
  try {
    const current = await session(request.headers);
    if (!current) return reply({ error: "Sign in to the studio." }, 401);
    if (current.phase !== "owner") return reply({ error: "Authenticator verification required." }, 403);
    return await throttle(request, request.method === "GET" ? "read" : "write", current.owner) ||
      (extra && await throttle(request, extra, current.owner));
  } catch { return reply({ error: "Studio temporarily unavailable." }, 503); }
}
