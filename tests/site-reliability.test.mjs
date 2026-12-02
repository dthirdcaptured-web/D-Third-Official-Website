import test from "node:test";
import assert from "node:assert/strict";
import { exportBookingsToCSV } from "../lib/booking-store.js";
import { supabaseBaseUrl } from "../lib/supabase-url.js";
import { getPublishedMedia } from "../lib/portfolio-media.js";
import nextConfig from "../next.config.mjs";

test("production CSP allows the Cloudflare Web Analytics beacon", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const headers = await nextConfig.headers();
    const policy = headers.find(header => header.source === "/:path*").headers
      .find(header => header.key === "Content-Security-Policy").value;
    assert.match(policy, /script-src[^;]*https:\/\/static\.cloudflareinsights\.com/);
    assert.match(policy, /connect-src[^;]*https:\/\/cloudflareinsights\.com/);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("Supabase credentials require HTTPS except for explicit local development", () => {
  assert.equal(supabaseBaseUrl("https://studio.example/"), "https://studio.example");
  assert.throws(() => supabaseBaseUrl("http://studio.example", true));
  assert.throws(() => supabaseBaseUrl("http://127.0.0.1:54321"));
  assert.equal(supabaseBaseUrl("http://127.0.0.1:54321", true), "http://127.0.0.1:54321");
});

test("CSV keeps client text literal and preserves embedded quotes", () => {
  const csv = exportBookingsToCSV([{ clientName: 'Anne "Annie" Lee', phone: "+63 123", notes: " =1+1" }]);
  assert.ok(csv.includes('"Anne ""Annie"" Lee"'));
  assert.ok(csv.includes(`"'+63 123"`));
  assert.ok(csv.includes(`"' =1+1"`));
});

test("public portfolio recovers on the first successful read after a timeout", async t => {
  const oldUrl = process.env.SUPABASE_URL;
  const oldKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = "https://project.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test";
  t.after(() => {
    if (oldUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = oldUrl;
    if (oldKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = oldKey;
  });
  const request = t.mock.method(globalThis, "fetch", async () => {
    throw new DOMException("Simulated timeout", "TimeoutError");
  });
  assert.deepEqual(await getPublishedMedia(), []);
  request.mock.mockImplementation(async () => Response.json([{ id: "restored", title: "Studio" }]));
  assert.equal((await getPublishedMedia())[0].id, "restored");
});
