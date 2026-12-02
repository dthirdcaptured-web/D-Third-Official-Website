export function supabaseBaseUrl(value, allowLocalHttp = false) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== "https:" && !(allowLocalHttp && local && url.protocol === "http:"))) {
    throw new Error("Configure a secure Supabase project URL.");
  }
  return url.href.replace(/\/+$/, "");
}
