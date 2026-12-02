// Workers supports manual redirects. Reject them before a caller can treat
// the response as a provider result or forward credentials to another URL.
export async function fetchWithoutRedirect(url, options) {
  const response = await fetch(url, { ...options, redirect: "manual" });
  if (response.status >= 300 && response.status < 400) {
    throw new Error("Unexpected upstream redirect (HTTP " + response.status + ").");
  }
  return response;
}
