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
      return Response.json({ user: { id: email === "owner" ? "owner" : "other", factors: [
        { id: "totp", factor_type: "totp", status: "verified" }] }, access_token: "pending-token" });
    }
    if (path.endsWith("/challenge")) return Response.json({ id: "challenge" });
    if (path.endsWith("/verify")) return JSON.parse(options.body).code === "123456"
      ? Response.json({ access_token: "x." + btoa(JSON.stringify({ sub: "owner", aal: "aal2" })) + ".x" })
      : Response.json({}, { status: 403 });
    if (options.method !== "GET") writes++;
    return Response.json([]);
  };
  const privateHandlers = [[bookings.GET, "GET"], [media.GET, "GET"], [bookings.POST, "POST"],
    [media.POST, "POST"], [bookings.DELETE, "DELETE"], [media.DELETE, "DELETE"]];
  for (const [handle, method] of privateHandlers) assert.equal((await handle(req("/api", method))).status, 401);
  const password = email => login(req("/api/portal/session", "POST", { email, password: "test" }));
  assert.equal((await password("other")).status, 403);
  const pending = (await password("owner")).headers.get("set-cookie").split(";")[0];
  for (const [handle, method] of privateHandlers) assert.equal((await handle(req("/api", method, null, pending))).status, 403);
  const verify = code => login(req("/api/portal/session?step=verify", "POST", { code }, pending));
  assert.equal((await verify("000000")).status, 403);
  const owner = (await verify("123456")).headers.get("set-cookie").split(";")[0];
  assert.equal((await verify("123456")).status, 401);

  await t.test("native password and authenticator forms use POST bodies and clean redirects", async () => {
    function form(path, fields, cookie = "") {
      return login(new Request(origin + path, { method: "POST",
        headers: { origin, cookie, "cf-connecting-ip": "native-form" },
        body: new URLSearchParams(fields) }));
    }
    const start = await form("/api/portal/session", { email: "owner", password: "form & + test" });
    assert.equal(start.status, 303);
    assert.equal(start.headers.get("location"), "/portal/login");
    const cookie = start.headers.get("set-cookie").split(";")[0];
    const path = "/api/portal/session?step=verify";
    const retry = await form(path, { code: "000000" }, cookie);
    assert.equal(retry.status, 403);
    assert.match(retry.headers.get("content-type"), /text\/html/);
    const html = await retry.text();
    assert.match(html, /Code verification failed/);
    assert.doesNotMatch(html, /000000/);
    const finish = await form(path, { code: "123456" }, cookie);
    assert.equal(finish.status, 303);
    assert.equal(finish.headers.get("location"), "/portal");
    const signedIn = finish.headers.get("set-cookie").split(";")[0];
    assert.equal((await bookings.GET(req("/api", "GET", null, signedIn))).status, 200);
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

  const policies = { password: 5, mfa: 5, inquiry: 5, read: 120, write: 30, upload: 10, email: 10 };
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
