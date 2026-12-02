import { isSupabaseConfigured, supabaseRequest } from "./supabase-rest.js";

export async function getPublishedMedia(section) {
  if (!isSupabaseConfigured()) return [];

  const filter = section ? `&section=eq.${encodeURIComponent(section)}` : "";
  try {
    const rows = await supabaseRequest(
      `portfolio_media?select=id,title,description,section,kind,category,image_url,video_url,alt_text&published=eq.true${filter}&order=created_at.desc`,
    );
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      summary: row.description,
      section: row.section,
      category: row.category,
      image: row.image_url,
      videoUrl: row.video_url || "",
      alt: row.alt_text || row.title,
      format: row.kind === "video" ? "Google Drive Video" : "",
    }));
  } catch (error) {
    console.warn("Serving the built-in portfolio because uploaded media is unavailable.", error.message);
    return [];
  }
}
