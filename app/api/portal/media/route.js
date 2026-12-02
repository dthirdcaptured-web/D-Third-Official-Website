import { guard } from "../../../../lib/portal-auth.js";
import { fetchWithoutRedirect } from "../../../../lib/fetch-without-redirect.js";
import { getSupabaseStorageConfig, supabaseRequest } from "../../../../lib/supabase-rest.js";

const allowedSections = new Set(["work", "destination", "archive"]);
const allowedKinds = new Set(["photo", "video"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const BUCKET = "portfolio-media";

import { reply as jsonResponse, boundedBody } from "../../../../lib/request-security.js";

function toClientMedia(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    section: row.section,
    kind: row.kind,
    category: row.category,
    image: row.image_url,
    videoUrl: row.video_url || "",
    alt: row.alt_text || row.title,
    createdAt: row.created_at,
  };
}

function isAllowedDriveUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.hostname !== "drive.google.com") return false;
    const fileId = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get("id");
    return Boolean(fileId && /^[a-zA-Z0-9_-]+$/.test(fileId));
  } catch {
    return false;
  }
}

async function uploadToStorage(path, file, serviceRoleKey, url) {
  const response = await fetchWithoutRedirect(`${url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      "Content-Type": "image/webp",
      "x-upsert": "false",
    },
    body: file,
  });
  if (!response.ok) {
    console.error(`Supabase media upload failed (${response.status})`);
    throw new Error(`Could not upload the WebP image (${response.status}).`);
  }
}

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const rows = await supabaseRequest("portfolio_media?select=*&order=created_at.desc");
    return jsonResponse(rows.map(toClientMedia));
  } catch (error) {
    console.error("Could not load portfolio media:", error);
    return jsonResponse({ error: "Could not load portfolio media." }, 503);
  }
}

export async function POST(request) {
  const denied = await guard(request, "upload");
  if (denied) return denied;
  const bounded = await boundedBody(request, MAX_FILE_SIZE + 128 * 1024);
  if (bounded instanceof Response) return bounded;
  let form;
  try {
    form = await bounded.formData();
  } catch {
    return jsonResponse({ error: "Media details must be submitted as a form." }, 400);
  }

  const kind = form.get("kind");
  const section = form.get("section");
  const title = String(form.get("title") || "").trim();
  const description = String(form.get("description") || "").trim();
  const category = String(form.get("category") || "").trim();
  const videoUrl = String(form.get("videoUrl") || "").trim();
  const file = form.get("file");

  if (!allowedKinds.has(kind) || !allowedSections.has(section)) {
    return jsonResponse({ error: "Choose a valid media type and site section." }, 400);
  }
  if (!title || title.length > 120 || description.length > 1000 || category.length > 100) {
    return jsonResponse({ error: "Enter a title and keep the description and category within their limits." }, 400);
  }
  if (kind === "video" && !isAllowedDriveUrl(videoUrl)) {
    return jsonResponse({ error: "Enter a secure Google Drive file link with a valid file id." }, 400);
  }
  if (!(file instanceof File) || file.type !== "image/webp" || file.size === 0 || file.size > MAX_FILE_SIZE) {
    return jsonResponse({ error: "Upload a WebP thumbnail no larger than 5 MB." }, 400);
  }

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const isWebp = fileBytes.length >= 12 &&
    String.fromCharCode(...fileBytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...fileBytes.slice(8, 12)) === "WEBP";
  if (!isWebp) return jsonResponse({ error: "The uploaded file is not a valid WebP image." }, 400);

  const id = crypto.randomUUID();
  const path = `${section}/${id}.webp`;
  let storage;
  try {
    storage = getSupabaseStorageConfig();
    await uploadToStorage(path, new Blob([fileBytes], { type: "image/webp" }), storage.serviceRoleKey, storage.url);
    const imageUrl = `${storage.url}/storage/v1/object/public/${BUCKET}/${path}`;
    const rows = await supabaseRequest("portfolio_media", {
      method: "POST",
      body: {
        id,
        title,
        description,
        section,
        kind,
        category: section === "destination" ? "Destination Study" : category || "Film",
        image_url: imageUrl,
        video_url: kind === "video" ? videoUrl : null,
        alt_text: title,
        published: true,
      },
      headers: { Prefer: "return=representation" },
    });
    return jsonResponse(toClientMedia(rows[0]), 201);
  } catch (error) {
    if (storage) {
      try {
        const cleanupResponse = await fetchWithoutRedirect(`${storage.url}/storage/v1/object/${BUCKET}/${path}`, {
          method: "DELETE",
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: `Bearer ${storage.serviceRoleKey}`,
            apikey: storage.serviceRoleKey,
          },
        });
        if (!cleanupResponse.ok) {
          console.error(`Could not clean up failed media upload ${path} (${cleanupResponse.status})`);
        }
      } catch (cleanupError) {
        console.error(`Could not clean up failed media upload ${path}:`, cleanupError);
      }
    }
    console.error("Could not publish portfolio media:", error);
    return jsonResponse({ error: "Could not publish media." }, 503);
  }
}

export async function DELETE(request) {
  const denied = await guard(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "A media id is required." }, 400);

  try {
    const rows = await supabaseRequest(`portfolio_media?select=id,section&id=eq.${encodeURIComponent(id)}&limit=1`);
    const media = rows[0];
    if (!media) return jsonResponse({ error: "Media item was not found." }, 404);
    const recordPath = `portfolio_media?id=eq.${encodeURIComponent(id)}`;
    // Keep the record available to the owner for retry until storage confirms removal.
    await supabaseRequest(recordPath, {
      method: "PATCH",
      body: { published: false },
      headers: { Prefer: "return=representation" },
    });
    const { url, serviceRoleKey } = getSupabaseStorageConfig();
    const storageResponse = await fetchWithoutRedirect(`${url}/storage/v1/object/${BUCKET}/${media.section}/${id}.webp`, {
      method: "DELETE",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey },
    });
    const storageError = storageResponse.ok ? null : await storageResponse.json().catch(() => null);
    if (!storageResponse.ok && storageResponse.status !== 404 && storageError?.code !== "NoSuchKey" &&
        String(storageError?.statusCode) !== "404") {
      console.error(`Could not remove portfolio object ${id} (${storageResponse.status})`);
      return jsonResponse({ error: "The item is unpublished. Retry removal to delete its stored image." }, 503);
    }
    await supabaseRequest(recordPath, { method: "DELETE" });
    return jsonResponse({ deleted: true });
  } catch (error) {
    console.error(`Could not delete portfolio media ${id}:`, error);
    return jsonResponse({ error: "Could not delete media." }, 503);
  }
}
