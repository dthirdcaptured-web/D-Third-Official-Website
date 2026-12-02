import { supabaseRequest } from "../../../lib/supabase-rest.js";

import { boundedBody, checkOrigin, reply as jsonResponse, throttle } from "../../../lib/request-security.js";

const projectTypeMap = new Map([
  ["Wedding Story", "Wedding Story"],
  ["Tourism Film", "Tourism Production"],
  ["Commercial", "Commercial Cinema"],
  ["Destination Study", "Documentary / Other"],
]);

export async function POST(request) {
  const denied = checkOrigin(request) || await throttle(request, "inquiry");
  if (denied) return denied;
  const bounded = await boundedBody(request, 16384);
  if (bounded instanceof Response) return bounded;
  let input;
  try {
    input = await bounded.json();
  } catch {
    return jsonResponse({ error: "Inquiry details must be valid JSON." }, 400);
  }

  const clientName = typeof input?.clientName === "string" ? input.clientName.trim() : "";
  const clientEmail = typeof input?.email === "string" ? input.email.trim() : "";
  const projectType = typeof input?.projectType === "string" ? input.projectType.trim() : "";
  const message = typeof input?.message === "string" ? input.message.trim() : "";
  if (typeof input?.website === "string" && input.website.trim()) {
    return jsonResponse({ error: "Inquiry could not be accepted." }, 400);
  }
  const eventDate = typeof input?.eventDate === "string"
    ? input.eventDate.trim()
    : typeof input?.timeline === "string" ? input.timeline.trim() : "";
  const location = typeof input?.location === "string"
    ? input.location.trim()
    : typeof input?.timeline === "string" ? input.timeline.trim() : "";

  if (!clientName || clientName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) ||
      clientEmail.length > 254 || !projectTypeMap.has(projectType) || eventDate.length > 140 ||
      location.length > 180 || !message || message.length > 1000) {
    return jsonResponse({ error: "Enter a valid name, email, project type, and message." }, 400);
  }

  try {
    const now = new Date().toISOString();
    const rows = await supabaseRequest("bookings", {
      method: "POST",
      body: {
        id: `inq_${crypto.randomUUID()}`,
        client_name: clientName,
        client_email: clientEmail,
        phone: "",
        project_type: projectTypeMap.get(projectType),
        event_date: eventDate,
        location,
        package_type: "Standard Commission Inquiry",
        quoted_fee: 0,
        status: "New Inquiry",
        source: "Website Form",
        message,
        notes: "Auto-logged from website inquiry form.",
        created_at: now,
        updated_at: now,
      },
      headers: { Prefer: "return=representation" },
    });
    if (!rows[0]?.id) return jsonResponse({ error: "Could not confirm receipt of the inquiry." }, 503);
    return jsonResponse({ recorded: true, id: rows[0].id }, 201);
  } catch (error) {
    console.error("Could not save website inquiry to Supabase:", error);
    return jsonResponse({ error: "Could not record this inquiry." }, 503);
  }
}
