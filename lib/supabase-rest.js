import { supabaseBaseUrl } from "./supabase-url.js";
import { fetchWithoutRedirect } from "./fetch-without-redirect.js";

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  }
  return { url: supabaseBaseUrl(url, process.env.NODE_ENV !== "production"), serviceRoleKey };
}

export function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function supabaseRequest(path, { method = "GET", body, headers = {} } = {}) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const response = await fetchWithoutRedirect(`${url}/rest/v1/${path}`, {
    method,
    ...(method === "GET" ? { signal: AbortSignal.timeout(5000) } : {}),
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error(`Supabase request failed (${response.status}) (request ${response.headers.get("x-request-id") || "unknown"})`);
    throw new Error(`Supabase request failed (${response.status}).`);
  }

  if (response.status === 204) return [];
  return response.json();
}

export function getSupabaseStorageConfig() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  return { url, serviceRoleKey };
}
