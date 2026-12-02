import { BookingEmailError, sendBookingConfirmation } from "../../../../lib/booking-email.js";
import { guard } from "../../../../lib/portal-auth.js";
import { supabaseRequest } from "../../../../lib/supabase-rest.js";

const allowedStatuses = new Set([
  "New Inquiry",
  "In Discussion",
  "Confirmed",
  "For Rescheduling",
  "On-Going",
  "Success",
  "Completed",
  "Archived",
]);

import { reply as jsonResponse, boundedBody, throttle } from "../../../../lib/request-security.js";

function toClientBooking(row) {
  return {
    id: row.id,
    clientName: row.client_name,
    email: row.client_email || "",
    phone: row.phone || "",
    projectType: row.project_type,
    eventDate: row.event_date || "",
    location: row.location || "",
    packageType: row.package_type || "",
    quotedFee: Number(row.quoted_fee) || 0,
    status: row.status,
    source: row.source || "",
    message: row.message || "",
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmationEmailStatus: row.confirmation_email_status || "not_sent",
    confirmationEmailError: row.confirmation_email_error || "",
  };
}

function normalizeBooking(input) {
  if (!input || typeof input !== "object") throw new Error("Booking details are required.");
  const clientName = typeof input.clientName === "string" ? input.clientName.trim() : "";
  const projectType = typeof input.projectType === "string" ? input.projectType.trim() : "";
  const status = typeof input.status === "string" ? input.status : "";
  const quotedFee = Number(input.quotedFee);

  if (!clientName || clientName.length > 120) throw new Error("Enter a client name of 120 characters or fewer.");
  if (!projectType || projectType.length > 100) throw new Error("Choose a valid project type.");
  if (!allowedStatuses.has(status)) throw new Error("Choose a valid booking status.");
  if (!Number.isFinite(quotedFee) || quotedFee < 0) throw new Error("Enter a valid non-negative budget.");

  const fields = {
    client_name: clientName,
    client_email: typeof input.email === "string" ? input.email.trim().slice(0, 254) : "",
    phone: typeof input.phone === "string" ? input.phone.trim().slice(0, 50) : "",
    project_type: projectType,
    event_date: typeof input.eventDate === "string" ? input.eventDate.trim().slice(0, 140) : "",
    location: typeof input.location === "string" ? input.location.trim().slice(0, 180) : "",
    package_type: typeof input.packageType === "string" ? input.packageType.trim().slice(0, 160) : "",
    quoted_fee: quotedFee,
    status,
    source: typeof input.source === "string" ? input.source.trim().slice(0, 100) : "",
    message: typeof input.message === "string" ? input.message.trim().slice(0, 2000) : "",
    notes: typeof input.notes === "string" ? input.notes.trim().slice(0, 3000) : "",
  };

  if (fields.client_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.client_email)) {
    throw new Error("Enter a valid client email address.");
  }
  return fields;
}

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const rows = await supabaseRequest("bookings?select=*&order=updated_at.desc");
    return jsonResponse(rows.map(toClientBooking));
  } catch (error) {
    console.error("Could not load studio bookings:", error);
    return jsonResponse({ error: "Could not load bookings." }, 503);
  }
}

export async function POST(request) {
  const denied = await guard(request);
  if (denied) return denied;

  const bounded = await boundedBody(request, 32768);
  if (bounded instanceof Response) return bounded;
  let input;
  try {
    input = await bounded.json();
  } catch {
    return jsonResponse({ error: "Booking details must be valid JSON." }, 400);
  }

  let fields;
  try {
    fields = normalizeBooking(input);
  } catch (error) {
    return jsonResponse({ error: error.message }, 400);
  }

  const id = typeof input.id === "string" && input.id.trim() ? input.id.trim() : crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const existingRows = await supabaseRequest(
      `bookings?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
    );
    const previous = existingRows[0] || null;
    const row = {
      id,
      ...fields,
      created_at: previous?.created_at || now,
      updated_at: now,
      confirmation_email_status: previous?.confirmation_email_status || "not_sent",
      confirmation_email_error: previous?.confirmation_email_error || "",
    };

    const becameConfirmed = fields.status === "Confirmed" &&
      ((previous && previous.status !== "Confirmed") || (!previous && input.notifyClient === true));
    if (becameConfirmed) {
      const denied = await throttle(request, "email", process.env.PORTAL_OWNER_ID);
      if (denied) return denied;
    }
    const savedRows = previous
      ? await supabaseRequest(
          `bookings?id=eq.${encodeURIComponent(id)}&updated_at=eq.${encodeURIComponent(previous.updated_at)}`,
          {
            method: "PATCH",
            body: row,
            headers: { Prefer: "return=representation" },
          },
        )
      : await supabaseRequest("bookings", {
          method: "POST",
          body: row,
          headers: { Prefer: "return=representation" },
        });
    if (!savedRows.length) {
      return jsonResponse({ error: "This booking changed in another session. Refresh the dashboard and try again." }, 409);
    }
    let saved = savedRows[0];
    let notification = null;

    if (becameConfirmed) {
      try {
        await sendBookingConfirmation(toClientBooking(saved));
        notification = { status: "sent" };
      } catch (error) {
        console.error(`Confirmation email failed for booking ${id}:`, error);
        const message = error instanceof BookingEmailError
          ? "Booking saved. " + error.message
          : "Booking saved. Email delivery could not be confirmed. Check the studio Gmail Sent folder.";
        try {
          const failedRows = await supabaseRequest(`bookings?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: { confirmation_email_status: "failed", confirmation_email_error: message },
            headers: { Prefer: "return=representation" },
          });
          saved = failedRows[0] || saved;
        } catch (saveError) {
          console.error(`Could not record email failure for booking ${id}:`, saveError);
        }
        notification = { status: "failed", message };
      }

      if (notification.status === "sent") {
        try {
          const notifiedRows = await supabaseRequest(`bookings?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: {
              confirmation_email_status: "sent",
              confirmation_email_error: "",
              confirmation_email_sent_at: new Date().toISOString(),
            },
            headers: { Prefer: "return=representation" },
          });
          saved = notifiedRows[0] || saved;
        } catch (saveError) {
          console.error(`Email was sent, but its result could not be recorded for booking ${id}:`, saveError);
          notification = {
            status: "sent",
            message: "Confirmation email was sent, but the dashboard could not record the delivery status.",
          };
        }
      }
    }

    return jsonResponse({
      booking: toClientBooking(saved),
      notification,
    });
  } catch (error) {
    console.error(`Could not save booking ${id}:`, error);
    return jsonResponse({ error: "Could not save booking." }, 503);
  }
}

export async function DELETE(request) {
  const denied = await guard(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "A booking id is required." }, 400);

  try {
    await supabaseRequest(`bookings?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    return jsonResponse({ deleted: true });
  } catch (error) {
    console.error(`Could not delete booking ${id}:`, error);
    return jsonResponse({ error: "Could not delete booking." }, 503);
  }
}
