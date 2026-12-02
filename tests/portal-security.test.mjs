import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { POST as login, DELETE as logout } from "../app/api/portal/session/route.js";
import * as bookings from "../app/api/portal/bookings/route.js";
import * as media from "../app/api/portal/media/route.js";
import { POST as inquire } from "../app/api/booking-inquiries/route.js";
import { boundedBody, checkOrigin, state, throttle } from "../lib/request-security.js";
import { sessionKey } from "../lib/portal-auth.js";

test("Worker provider requests preserve upstream errors and stop at redirects", async t => {
  const requests = [];
  const provider = "https://provider.invalid/token";
  const helper = await readFile(new URL("../lib/fetch-without-redirect.js", import.meta.url), "utf8");
  const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{
    name: "provider-test", modules: true, compatibilityDate: "2026-11-02",
    script: helper + `
      export default { async fetch() {
        try {
          return await fetchWithoutRedirect("${provider}", { method: "POST", body: "fixture" });
        } catch (error) {
          return new Response(error.message, { status: 503 });
        }
      } };`,
    outboundService(request) {
      requests.push(request.url);
      if (requests.length === 1) return Response.json({ error: "invalid_credentials" }, { status: 400 });
      return Response.redirect("https://other.invalid/", 307);
    },
  }] }));
  t.after(() => mf.dispose());
  const rejected = await mf.dispatchFetch("https://studio.invalid/");
  assert.equal(rejected.status, 400);
  assert.equal((await rejected.json()).error, "invalid_credentials");
  const redirected = await mf.dispatchFetch("https://studio.invalid/");
  assert.equal(redirected.status, 503);
  assert.match(await redirected.text(), /Unexpected upstream redirect \(HTTP 307\)/);
  assert.deepEqual(requests, [provider, provider]);
});

test("preview origin checks preserve the browser's exact loopback host and port", () => {
  const request = origin => new Request("http://localhost:8794/api/portal/session", {
    method: "POST", headers: { host: "127.0.0.1:8794", origin },
  });
  assert.equal(checkOrigin(request("http://127.0.0.1:8794")), undefined);
  for (const other of ["http://localhost:8794", "http://127.0.0.1:8795", "https://127.0.0.1:8794"]) {
    assert.equal(checkOrigin(request(other)).status, 403);
  }
});

test("Worker rate limits and portal access", async t => {
  const mf = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: "studio",
    modules: true, compatibilityDate: "2025-01-01",
    script: await readFile(new URL("../lib/portal-security-object.mjs", import.meta.url), "utf8") +
      "\nexport default { fetch() { return new Response(); } };",
    durableObjects: { PORTAL_SECURITY: { className: "PortalSecurity", useSQLite: true } },
  }] }));
  t.after(() => mf.dispose());
  const env = await mf.getBindings("studio");
  globalThis[Symbol.for("__cloudflare-context__")] = { env };
  Object.assign(process.env, { PORTAL_SESSION_SECRET: "a".repeat(32), PORTAL_OWNER_ID: "owner",
    SUPABASE_PUBLISHABLE_KEY: "test", SUPABASE_SERVICE_ROLE_KEY: "test", SUPABASE_URL: "https://project.invalid" });
  const origin = "https://studio.invalid";
  function req(path, method = "GET", body, cookie = "", ip = "test-client") {
    return new Request(origin + path, { method, headers: { origin, cookie, "cf-connecting-ip": ip,
      "content-type": "application/json" }, body: body && JSON.stringify(body) });
  }
  let writes = 0;
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url, options) => {
    const path = new URL(url).pathname;
    if (path === "/auth/v1/token") {
      assert.equal(options.redirect, "manual");
      const { email } = JSON.parse(options.body);
      if (email === "invalid") return Response.json({}, { status: 400 });
      return Response.json({ user: { id: email === "owner" ? "owner" : "other" }, access_token: "user-token" });
    }
    if (options.method !== "GET") writes++;
    return Response.json([]);
  };
  const privateHandlers = [[bookings.GET, "GET"], [media.GET, "GET"], [bookings.POST, "POST"],
    [media.POST, "POST"], [bookings.DELETE, "DELETE"], [media.DELETE, "DELETE"]];
  for (const [handle, method] of privateHandlers) assert.equal((await handle(req("/api", method))).status, 401);
  const password = email => login(req("/api/portal/session", "POST", { email, password: "test" }));
  assert.equal((await password("other")).status, 403);
  assert.equal((await password("invalid")).status, 401);
  const signedIn = await password("owner");
  assert.equal(signedIn.status, 200);
  assert.equal((await signedIn.json()).authenticated, true);
  const owner = signedIn.headers.get("set-cookie").split(";")[0];
  for (const [handle, method] of privateHandlers) assert.notEqual((await handle(req("/api", method, null, owner))).status, 401);

  await t.test("native password form uses POST bodies and redirects to the portal", async () => {
    function form(path, fields, cookie = "") {
      return login(new Request(origin + path, { method: "POST",
        headers: { origin, cookie, "cf-connecting-ip": "native-form" },
        body: new URLSearchParams(fields) }));
    }
    const response = await form("/api/portal/session", { email: "owner", password: "form & + test" });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "/portal");
    const cookie = response.headers.get("set-cookie").split(";")[0];
    assert.equal((await bookings.GET(req("/api", "GET", null, cookie))).status, 200);
  });

  await t.test("missing sign-in settings report a setup error before contacting Supabase", async t => {
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
    t.after(() => { process.env.SUPABASE_PUBLISHABLE_KEY = key; });
    const response = await password("owner");
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /setup is incomplete/);
  });
  assert.equal((await bookings.GET(req("/api", "GET", null, owner))).status, 200);
  const cross = req("/api", "DELETE", null, owner);
  cross.headers.set("origin", "https://other.invalid");
  assert.equal((await bookings.DELETE(cross)).status, 403);
  const large = new Request(origin, { method: "POST", body: "abc" });
  assert.equal((await boundedBody(large, 2)).status, 413);

  await t.test("a storage outage leaves unpublished media available for removal on retry", async () => {
    const previousFetch = globalThis.fetch;
    let storageAvailable = false;
    let published = true;
    let removed = false;
    globalThis.fetch = async (url, options) => {
      const path = new URL(url).pathname;
      if (path.startsWith("/storage/")) {
        assert.equal(published, false);
        return new Response(null, { status: storageAvailable ? 200 : 503 });
      }
      assert.equal(path, "/rest/v1/portfolio_media");
      if (options.method === "PATCH") published = JSON.parse(options.body).published;
      if (options.method === "DELETE") {
        removed = true;
        return new Response(null, { status: 204 });
      }
      return Response.json([{ id: "example", section: "work", published }]);
    };
    try {
      const remove = () => media.DELETE(req("/api/portal/media?id=example", "DELETE", null, owner));
      assert.equal((await remove()).status, 503);
      assert.equal(removed, false);
      storageAvailable = true;
      assert.equal((await remove()).status, 200);
      assert.equal(removed, true);
    } finally {
      globalThis.fetch = previousFetch;
    }
  });

  await t.test("a rejected Gmail refresh token leaves the booking confirmed and records a safe recovery message", async t => {
    const settings = { GMAIL_CLIENT_ID: "test-id", GMAIL_CLIENT_SECRET: "test-secret", GMAIL_REFRESH_TOKEN: "test-token", GMAIL_SENDER: "studio@example.test" };
    for (const [key, value] of Object.entries(settings)) {
      const original = process.env[key];
      process.env[key] = value;
      t.after(() => { if (original === undefined) delete process.env[key]; else process.env[key] = original; });
    }
    let saved;
    t.mock.method(globalThis, "fetch", async (url, options) => {
      if (new URL(url).hostname === "oauth2.googleapis.com") {
        return Response.json({ error: "invalid_grant", error_description: "private-provider-detail" }, { status: 400 });
      }
      assert.equal(new URL(url).pathname, "/rest/v1/bookings");
      if (options.method === "GET") return Response.json([]);
      saved = { ...saved, ...JSON.parse(options.body) };
      return Response.json([saved]);
    });
    const result = await bookings.POST(req("/api", "POST", {
      clientName: "Test", email: "client@example.test", projectType: "Film", status: "Confirmed", quotedFee: 0, notifyClient: true,
    }, owner));
    assert.equal(result.status, 200);
    const { notification } = await result.json();
    assert.equal(saved.status, "Confirmed");
    assert.equal(saved.confirmation_email_status, "failed");
    assert.equal(saved.confirmation_email_error, notification.message);
    assert.match(notification.message, /update GMAIL_REFRESH_TOKEN/);
    assert.doesNotMatch(notification.message, /private-provider-detail/);
  });

  const policies = { password: 5, inquiry: 5, read: 120, write: 30, upload: 10, email: 10 };
  for (const [policy, limit] of Object.entries(policies)) {
    const responses = await Promise.all(Array.from({ length: limit + 1 }, () => throttle(req("/api"), policy, "parallel")));
    assert.equal(responses.filter(r => !r).length, limit);
    assert.ok(Number(responses.find(Boolean).headers.get("retry-after")) > 0);
  }
  for (let i = 0; i < 5; i++) await throttle(req("/api"), "inquiry");
  assert.equal((await inquire(req("/api", "POST", {}))).status, 429);
  for (let i = 0; i < 10; i++) await throttle(req("/api"), "upload", "owner");
  assert.equal((await media.POST(req("/api", "POST", {}, owner))).status, 429);
  for (let i = 0; i < 10; i++) await throttle(req("/api"), "email", "owner");
  const booking = { quotedFee: 0, clientName: "Test", status: "Confirmed", projectType: "Wedding Story", notifyClient: true };
  assert.equal((await bookings.POST(req("/api", "POST", booking, owner))).status, 429);
  assert.equal(writes, 0);
  assert.equal((await logout(req("/api", "DELETE", null, owner))).status, 200);
  assert.equal((await bookings.GET(req("/api", "GET", null, owner))).status, 401);
  const token = sessionKey(req("/api", "GET", null, owner).headers);
  await state("session/" + token, { action: "put", value: { owner: "owner", phase: "owner" }, ttl: -1 });
  assert.equal((await bookings.GET(req("/api", "GET", null, owner))).status, 401);
  await state("inquiry/test-client", { action: "put", value: 5, ttl: -1 });
  assert.equal(await throttle(req("/api"), "inquiry"), undefined);
});
