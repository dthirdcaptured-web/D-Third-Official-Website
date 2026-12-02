/**
 * Studio Booking Store
 * Local storage persistence, seed data, and utilities for D'Third's Booking Dashboard.
 */

export const STORAGE_KEY = "dthird_studio_bookings";

export const BOOKING_STATUSES = [
  { id: "all", label: "All Bookings" },
  { id: "New Inquiry", label: "New Inquiries", badgeClass: "badge-new" },
  { id: "In Discussion", label: "In Discussion", badgeClass: "badge-discussion" },
  { id: "Confirmed", label: "Confirmed", badgeClass: "badge-confirmed" },
  { id: "For Rescheduling", label: "For Rescheduling", badgeClass: "badge-rescheduling" },
  { id: "On-Going", label: "On-Going", badgeClass: "badge-ongoing" },
  { id: "Success", label: "Success", badgeClass: "badge-success" },
  { id: "Completed", label: "Completed", badgeClass: "badge-completed" },
  { id: "Archived", label: "Archived", badgeClass: "badge-archived" },
];

export const PROJECT_TYPES = [
  "Wedding Story",
  "Tourism Production",
  "Commercial Cinema",
  "Documentary / Other",
];

export const INITIAL_SEED_BOOKINGS = [
  {
    id: "bk_101",
    clientName: "Sofia & Marcus Rivera",
    email: "sofia.rivera@gmail.com",
    phone: "+63 917 555 3829",
    projectType: "Wedding Story",
    eventDate: "2026-12-18",
    location: "Club Paradise, Coron, Palawan",
    packageType: "Heirloom Cinema & Photography",
    quotedFee: 165000,
    status: "Confirmed",
    source: "Website Form",
    message: "Seeking cinematic heirloom wedding film and drone coverage for our 3-day island celebration in Coron. Sunset ceremony on the private beach.",
    notes: "Deposit received. Drone flight permits filed for Dimakya Island. Second camera operator assigned.",
    createdAt: "2026-11-04T08:30:00.000Z",
    updatedAt: "2026-11-06T14:15:00.000Z",
  },
  {
    id: "bk_102",
    clientName: "Maya & Julian Valderrama",
    email: "maya.valderrama@icloud.com",
    phone: "+63 920 882 1904",
    projectType: "Wedding Story",
    eventDate: "2027-02-14",
    location: "Busuanga Bay Lodge, Palawan",
    packageType: "4K Digital Cinema",
    quotedFee: 145000,
    status: "New Inquiry",
    source: "Website Form",
    message: "We love your observational, natural light style. Planning an intimate coastal ceremony overlooking Busuanga's western bays.",
    notes: "Initial inquiry submitted via portfolio form. Follow-up email draft pending review.",
    createdAt: "2026-11-08T09:12:00.000Z",
    updatedAt: "2026-11-08T09:12:00.000Z",
  },
  {
    id: "bk_103",
    clientName: "Palawan Provincial Tourism Council",
    email: "tourism.palawan.heritage@gov.ph",
    phone: "+63 48 433 2981",
    projectType: "Tourism Production",
    eventDate: "2027-01-20",
    location: "San Vicente & El Nido, Palawan",
    packageType: "Official Promotional Film",
    quotedFee: 220000,
    status: "Confirmed",
    source: "Referral",
    message: "Following the Baragatan Festival championship, commission for the 2027 northern maritime eco-tourism promotional documentary.",
    notes: "Contract signed. Script outline submitted. Scuba dive filming scheduled for Taytay marine sanctuary.",
    createdAt: "2026-10-28T11:00:00.000Z",
    updatedAt: "2026-11-05T16:45:00.000Z",
  },
  {
    id: "bk_104",
    clientName: "Camille & David Tan",
    email: "camille.tan@designstudio.sg",
    phone: "+65 9123 4567",
    projectType: "Wedding Story",
    eventDate: "2027-03-27",
    location: "Amanpulo, Pamalican Island",
    packageType: "Complete Archival Coverage",
    quotedFee: 190000,
    status: "In Discussion",
    source: "Instagram DM",
    message: "Destination wedding with 40 guests. Require whisper-quiet recording and redundant wireless audio for outdoor ceremony.",
    notes: "Sent proposal brochure and sample teaser reel. Awaiting date re-confirmation from resort.",
    createdAt: "2026-11-01T15:20:00.000Z",
    updatedAt: "2026-11-07T11:30:00.000Z",
  },
  {
    id: "bk_105",
    clientName: "Calamianes Marine Reserve Project",
    email: "outreach@calamianesconservancy.org",
    phone: "+63 908 776 5432",
    projectType: "Documentary / Other",
    eventDate: "2026-10-15",
    location: "Coron Karst Channels",
    packageType: "Short Documentary Film",
    quotedFee: 95000,
    status: "Completed",
    source: "Referral",
    message: "Short cinematic vignette documenting coral rehabilitation and local Tagbanua sea guardians.",
    notes: "Final 4K master delivered. Color grade approved. Highlighted in competition reel.",
    createdAt: "2026-09-12T09:00:00.000Z",
    updatedAt: "2026-10-22T17:00:00.000Z",
  },
];

/**
 * Read bookings from localStorage or initialize with seed data.
 */
export function getBookings() {
  if (typeof window === "undefined") return INITIAL_SEED_BOOKINGS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_BOOKINGS));
      return INITIAL_SEED_BOOKINGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_SEED_BOOKINGS;
  } catch (err) {
    console.error("Failed to load bookings from storage:", err);
    return INITIAL_SEED_BOOKINGS;
  }
}

/**
 * Persist bookings to localStorage.
 */
export function saveBookings(bookings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    window.dispatchEvent(new Event("bookings_updated"));
  } catch (err) {
    console.error("Failed to save bookings to storage:", err);
  }
}

export function getStoredBookings() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Stored bookings are not a list.");
    return parsed;
  } catch (err) {
    console.error("Failed to read browser-stored bookings:", err);
    return [];
  }
}

/**
 * Export bookings array to CSV string.
 */
export function exportBookingsToCSV(bookings) {
  const headers = ["ID", "Client Name", "Email", "Phone", "Project Type", "Date", "Location", "Quoted Fee (PHP)", "Status", "Source", "Scope / Message", "Internal Notes", "Created At"];

  const escapeCSV = (str) => {
    if (str == null) return '""';
    const value = String(str);
    const text = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value;
    const clean = text.replace(/"/g, '""');
    return `"${clean}"`;
  };

  const rows = bookings.map((b) => [
    escapeCSV(b.id),
    escapeCSV(b.clientName),
    escapeCSV(b.email),
    escapeCSV(b.phone),
    escapeCSV(b.projectType),
    escapeCSV(b.eventDate),
    escapeCSV(b.location),
    escapeCSV(b.quotedFee || 0),
    escapeCSV(b.status),
    escapeCSV(b.source),
    escapeCSV(b.message),
    escapeCSV(b.notes),
    escapeCSV(b.createdAt),
  ].join(","));

  return [headers.join(","), ...rows].join("\r\n");
}
