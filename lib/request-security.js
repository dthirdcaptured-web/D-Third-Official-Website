import { getCloudflareContext } from "@opennextjs/cloudflare";

const rules = {
  password: [5, 900], mfa: [5, 600], inquiry: [5, 3600],
  read: [120, 60], write: [30, 60], upload: [10, 600], email: [10, 600],
};
export const reply = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...headers } });

export function checkOrigin(request) {
  if (request.method === "GET") return;
  const target = new URL(request.url);
  // NextURL rewrites loopback IPs to localhost. Restore the HTTP host for an
  // exact same-origin comparison when Wrangler serves a local preview.
  if (target.hostname === "localhost") {
    const port = target.port ? ":" + target.port : "";
    for (const ip of ["127.0.0.1", "[::1]"]) {
      if (request.headers.get("host") === ip + port) target.hostname = ip;
    }
  }
  if (request.headers.get("origin") !== target.origin)
    return reply({ error: "Submit this request from the website." }, 403);
}

export async function state(key, command) {
  const { env } = await getCloudflareContext({ async: true });
  const secret = process.env.PORTAL_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Security configuration unavailable");
  const encoder = new TextEncoder();
  const signingKey = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", signingKey, encoder.encode(key));
  const subject = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const binding = env.PORTAL_SECURITY;
  const response = await binding.get(binding.idFromName(subject)).fetch("https://internal/", {
    method: "POST", body: JSON.stringify(command),
  });
  if (!response.ok) throw new Error("Security storage unavailable");
  return { result: await response.json(), subject };
}

export async function throttle(request, policy, identity) {
  const requestId = request.headers.get("cf-ray") || crypto.randomUUID();
  try {
    // CF-Connecting-IP is supplied by the Cloudflare ingress. Local preview shares a bucket.
    const key = identity || request.headers.get("cf-connecting-ip") || "unknown-client";
    const [limit, ttl] = rules[policy];
    const { result: seconds, subject } = await state(policy + "/" + key, { action: "limit", limit, ttl });
    if (!seconds) return;
    console.warn(JSON.stringify({ event: "rate_limit", timestamp: new Date().toISOString(), policy,
      method: request.method, route: new URL(request.url).pathname, requestId, subject, retryAfter: seconds }));
    return reply({ error: "Too many requests. Try again in " + seconds + " seconds." }, 429, { "Retry-After": String(seconds) });
  } catch {
    console.error(JSON.stringify({ event: "limiter_unavailable", policy, requestId }));
    return reply({ error: "Service temporarily unavailable." }, 503);
  }
}

// Enforce the cap while reading, including requests without Content-Length.
export async function boundedBody(request, max) {
  const tooLarge = () => reply({ error: "Request is too large." }, 413);
  if (Number(request.headers.get("content-length")) > max) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return reply({ error: "Request body required." }, 400);
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) { await reader.cancel(); return tooLarge(); }
      chunks.push(value);
    }
    return new Request(request.url, { method: request.method, headers: request.headers, body: new Blob(chunks) });
  } catch { return reply({ error: "Incomplete request." }, 400); }
}
