import { fetchWithoutRedirect } from "./fetch-without-redirect.js";

// Only messages authored here are safe to persist and show in the owner portal.
export class BookingEmailError extends Error {}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function base64UrlEncode(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64Encode(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function wrapBase64(value) {
  return value.match(/.{1,76}/g)?.join("\r\n") || "";
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function createConfirmationHtml(booking) {
  const name = escapeHtml(booking.clientName);
  const title = escapeHtml(booking.packageType || booking.projectType || "Creative commission");
  const date = escapeHtml(booking.eventDate || "To be confirmed");
  const location = escapeHtml(booking.location || "To be confirmed");
  const amount = escapeHtml(formatCurrency(booking.quotedFee));
  const reference = escapeHtml(booking.id || "Assigned by studio");
  const description = escapeHtml(booking.message || "Your booking is confirmed. We look forward to working with you.");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f1eb;font-family:Arial,sans-serif;color:#24231f">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f4f1eb">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e5dfd4">
        <tr><td style="padding:32px 36px;background:#20201d;color:#fff">
          <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d4bd91">D'Third Bautista · Studio</div>
          <h1 style="margin:18px 0 0;font-family:Georgia,serif;font-size:30px;font-weight:400">Booking confirmed</h1>
        </td></tr>
        <tr><td style="padding:30px 36px 12px;font-size:15px;line-height:1.7">
          <p style="margin:0 0 12px">Hello ${name},</p>
          <p style="margin:0">${description}</p>
        </td></tr>
        <tr><td style="padding:18px 36px 30px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-top:1px solid #e9e4dc">
            <tr><td style="padding:14px 0;border-bottom:1px solid #e9e4dc;color:#777;font-size:12px;text-transform:uppercase;letter-spacing:1px">Reference</td><td align="right" style="padding:14px 0;border-bottom:1px solid #e9e4dc;font-size:14px">${reference}</td></tr>
            <tr><td style="padding:14px 0;border-bottom:1px solid #e9e4dc;color:#777;font-size:12px;text-transform:uppercase;letter-spacing:1px">Project</td><td align="right" style="padding:14px 0;border-bottom:1px solid #e9e4dc;font-size:14px">${title}</td></tr>
            <tr><td style="padding:14px 0;border-bottom:1px solid #e9e4dc;color:#777;font-size:12px;text-transform:uppercase;letter-spacing:1px">Date</td><td align="right" style="padding:14px 0;border-bottom:1px solid #e9e4dc;font-size:14px">${date}</td></tr>
            <tr><td style="padding:14px 0;border-bottom:1px solid #e9e4dc;color:#777;font-size:12px;text-transform:uppercase;letter-spacing:1px">Location</td><td align="right" style="padding:14px 0;border-bottom:1px solid #e9e4dc;font-size:14px">${location}</td></tr>
            <tr><td style="padding:14px 0;color:#777;font-size:12px;text-transform:uppercase;letter-spacing:1px">Quoted budget</td><td align="right" style="padding:14px 0;font-size:18px;font-weight:700">${amount}</td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:0 36px 32px;font-size:13px;line-height:1.6;color:#6b6962">
          This email confirms your booking details; it is not a payment receipt. Payment terms will be confirmed separately.
          <br><br>Thank you for choosing D'Third. Reply to this email if any booking details need to be updated.
          <br><br><span style="font-family:Georgia,serif;font-style:italic;color:#24231f">Every frame carries its own narrative.</span>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

async function getAccessToken() {
  const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env;
  if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
    throw new BookingEmailError("Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN on the Worker.");
  }

  const response = await fetchWithoutRedirect("https://oauth2.googleapis.com/token", {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GMAIL_CLIENT_ID,
      client_secret: GMAIL_CLIENT_SECRET,
      refresh_token: GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    if (failure?.error === "invalid_grant") {
      throw new BookingEmailError("Google rejected the refresh token. Reauthorize the studio Gmail account and update GMAIL_REFRESH_TOKEN on the Worker.");
    }
    if (failure?.error === "invalid_client") {
      throw new BookingEmailError("Google rejected the OAuth client. Check GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET on the Worker.");
    }
    throw new BookingEmailError(`Google's token exchange failed (HTTP ${response.status}).`);
  }
  const result = await response.json();
  if (typeof result.access_token !== "string") throw new Error("Gmail did not return an access token.");
  return result.access_token;
}

export async function sendBookingConfirmation(booking) {
  const sender = process.env.GMAIL_SENDER;
  if (!sender || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw new BookingEmailError("Check GMAIL_SENDER on the Worker.");
  if (!booking.email) throw new BookingEmailError("Add a client email address to this booking.");

  const message = [
    `From: D'Third Bautista <${sender}>`,
    `To: ${booking.email}`,
    "Subject: Booking confirmed - D'Third Bautista",
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(base64Encode(createConfirmationHtml(booking))),
  ].join("\r\n");

  const response = await fetchWithoutRedirect("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    signal: AbortSignal.timeout(15000),
    method: "POST",
    headers: {
      Authorization: `Bearer ${await getAccessToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: base64UrlEncode(message) }),
  });
  if (!response.ok) {
    console.error(`Gmail send failed (${response.status}) (request ${response.headers.get("x-request-id") || "unknown"})`);
    throw new BookingEmailError(`Gmail rejected the send request (HTTP ${response.status}).`);
  }
}
