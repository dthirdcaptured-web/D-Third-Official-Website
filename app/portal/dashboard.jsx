"use client";

import Link from "next/link";
import ProjectHelp from "./project-help.jsx";
import { useEffect, useMemo, useState } from "react";
import {
  BOOKING_STATUSES,
  INITIAL_SEED_BOOKINGS,
  PROJECT_TYPES,
  exportBookingsToCSV,
  getStoredBookings,
} from "../../lib/booking-store.js";

async function readJsonResponse(response) {
  const result = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) window.location.replace("/portal/login");
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

async function convertImageToWebp(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Choose an image file for the photo or video thumbnail.");
  }
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 2600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    image.close();
    throw new Error("This browser cannot prepare the image for upload.");
  }
  context.drawImage(image, 0, 0);
  image.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.84));
  if (!blob) throw new Error("The image could not be converted to WebP.");
  if (blob.size > 5 * 1024 * 1024) {
    throw new Error("The converted WebP image must be 5 MB or smaller.");
  }
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "portfolio-image"}.webp`, {
    type: "image/webp",
  });
}

function formatCurrency(amount) {
  if (!amount || isNaN(amount)) return "₱0";
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr) {
  if (!dateStr) return "TBD";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function getDateInputValue(value) {
  if (typeof value !== "string") return "";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  return match ? match[1] : "";
}

export default function PortalDashboard({ expires }) {
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [portalMessage, setPortalMessage] = useState("");
  const [portalError, setPortalError] = useState("");
  const [loadState, setLoadState] = useState("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // Bookings Data & UI State
  const [bookings, setBookings] = useState([]);
  const [legacyBookings, setLegacyBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // 'create' | 'edit'
  const [mediaItems, setMediaItems] = useState([]);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [isMediaSaving, setIsMediaSaving] = useState(false);
  const [mediaSection, setMediaSection] = useState("work");

  // Modal form state
  const [formData, setFormData] = useState({
    id: "",
    clientName: "",
    email: "",
    phone: "",
    projectType: "Wedding Story",
    eventDate: "",
    location: "",
    packageType: "",
    quotedFee: 0,
    status: "New Inquiry",
    source: "Website Form",
    message: "",
    notes: "",
  });

  useEffect(() => {
    const signIn = () => window.location.replace("/portal/login");
    const timer = window.setTimeout(signIn, Math.max(0, expires - Date.now()));
    const check = event => { if (event.persisted) window.location.reload(); };
    const checkSession = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/portal/session", { cache: "no-store" });
        if (response.ok && !(await response.json()).authenticated) signIn();
      } catch { /* A temporary network failure leaves the expiry timer active. */ }
    };
    document.addEventListener("visibilitychange", checkSession);
    window.addEventListener("pageshow", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", checkSession);
    };
  }, [expires]);

  // Load the bookings and published media from the server.
  useEffect(() => {


    let active = true;
    Promise.all([
      fetch("/api/portal/bookings", { cache: "no-store" }).then(readJsonResponse),
      fetch("/api/portal/media", { cache: "no-store" }).then(readJsonResponse),
    ])
      .then(([bookingData, mediaData]) => {
        if (!active) return;
        setBookings(bookingData);
        setMediaItems(mediaData);
        const serverIds = new Set(bookingData.map((booking) => booking.id));
        const pendingLegacy = getStoredBookings().filter((localBooking) => {
          if (!localBooking?.id || serverIds.has(localBooking.id)) return false;
          const email = String(localBooking.email || "").toLowerCase();
          const message = String(localBooking.message || "").trim();
          return !bookingData.some((serverBooking) =>
            email &&
            serverBooking.email?.toLowerCase() === email &&
            String(serverBooking.message || "").trim() === message &&
            String(serverBooking.eventDate || "") === String(localBooking.eventDate || "")
          );
        });
        setLegacyBookings(pendingLegacy);
        setLoadState("ready");
        setPortalError("");
      })
      .catch((error) => {
        if (active) {
          setPortalError(error.message);
          setLoadState("failed");
        }
      });
    return () => { active = false; };
  }, [loadAttempt]);

  const handleSignOut = async () => {
    try {
      await readJsonResponse(await fetch("/api/portal/session", { method: "DELETE" }));
      window.location.replace("/portal/login");
    } catch (error) { setPortalError(error.message); }
  };

  const handleCopySecretLink = () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/portal`;
    navigator.clipboard.writeText(url).then(() => {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2400);
    }).catch((error) => {
      setPortalError(`Could not copy the portal link: ${error.message}`);
    });
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    const original = bookings.find((booking) => booking.id === bookingId);
    if (!original || original.status === newStatus) return;
    setPortalError("");
    setPortalMessage("");
    try {
      const result = await readJsonResponse(await fetch("/api/portal/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...original, status: newStatus }),
      }));
      setBookings((current) => current.map((booking) =>
        booking.id === bookingId ? result.booking : booking
      ));
      if (result.notification?.status === "sent") {
        setPortalMessage(result.notification.message || `Confirmation email sent to ${original.email}.`);
      } else if (result.notification?.status === "failed") {
        setPortalError(result.notification.message);
      }
    } catch (error) {
      setPortalError(error.message);
    }
  };

  // Delete Booking
  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to delete this booking entry?")) return;
    try {
      await readJsonResponse(await fetch(`/api/portal/bookings?id=${encodeURIComponent(bookingId)}`, {
        method: "DELETE",
      }));
      setBookings((current) => current.filter((booking) => booking.id !== bookingId));
      if (selectedBooking?.id === bookingId) setSelectedBooking(null);
    } catch (error) {
      setPortalError(error.message);
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormData({
      id: "bk_" + Date.now(),
      clientName: "",
      email: "",
      phone: "",
      projectType: "Wedding Story",
      eventDate: "",
      location: "",
      packageType: "Cinema Coverage",
      quotedFee: 0,
      status: "New Inquiry",
      source: "Direct Commission",
      message: "",
      notes: "",
    });
    setModalMode("create");
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (booking) => {
    setFormData({ ...booking });
    setModalMode("edit");
    setIsModalOpen(true);
  };

  // Submit Modal
  const handleSaveModal = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setPortalError("");
    setPortalMessage("");
    try {
      const result = await readJsonResponse(await fetch("/api/portal/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          quotedFee: Number(formData.quotedFee) || 0,
          notifyClient: modalMode === "create" && formData.status === "Confirmed",
        }),
      }));
      setBookings((current) => {
        const exists = current.some((booking) => booking.id === result.booking.id);
        return exists
          ? current.map((booking) => booking.id === result.booking.id ? result.booking : booking)
          : [result.booking, ...current];
      });
      if (result.notification?.status === "sent") {
        setPortalMessage(result.notification.message || `Confirmation email sent to ${result.booking.email}.`);
      } else if (result.notification?.status === "failed") {
        setPortalError(result.notification.message);
      }
      setIsModalOpen(false);
    } catch (error) {
      setPortalError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const csvData = exportBookingsToCSV(bookings);
    const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `dthird_studio_bookings_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Reset to Seed Data
  const handleResetSeed = async () => {
    if (!window.confirm("Load the sample inquiry records? Existing custom bookings will be kept.")) return;
    setPortalError("");
    try {
      const imported = [];
      const existingIds = new Set(bookings.map((booking) => booking.id));
      for (const sample of INITIAL_SEED_BOOKINGS) {
        if (existingIds.has(sample.id)) continue;
        const result = await readJsonResponse(await fetch("/api/portal/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sample),
        }));
        imported.push(result.booking);
      }
      setBookings((current) => [...imported, ...current]);
      setPortalMessage("Sample inquiries loaded. Existing custom bookings were kept.");
    } catch (error) {
      setPortalError(error.message);
    }
  };

  const handleImportLegacyBookings = async () => {
    if (!window.confirm(`Import ${legacyBookings.length} browser-stored booking(s) into Supabase? Existing records will not be overwritten and no emails will be sent.`)) return;
    const imported = [];
    try {
      for (const booking of legacyBookings) {
        const result = await readJsonResponse(await fetch("/api/portal/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...booking, notifyClient: false }),
        }));
        imported.push(result.booking);
      }
      setBookings((current) => [...imported, ...current]);
      setLegacyBookings([]);
      setPortalMessage(`${imported.length} browser-stored booking(s) imported. Original browser data was kept.`);
      setPortalError("");
    } catch (error) {
      if (imported.length) {
        const importedIds = new Set(imported.map((booking) => booking.id));
        setBookings((current) => [...imported, ...current]);
        setLegacyBookings((current) => current.filter((booking) => !importedIds.has(booking.id)));
      }
      setPortalError(error.message);
    }
  };

  const handleSaveMedia = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const originalFile = form.get("file");
    setIsMediaSaving(true);
    setPortalError("");
    setPortalMessage("");
    try {
      const webpFile = await convertImageToWebp(originalFile);
      const payload = new FormData();
      for (const key of ["kind", "section", "title", "description", "category", "videoUrl"]) {
        payload.set(key, String(form.get(key) || ""));
      }
      payload.set("file", webpFile);
      const result = await readJsonResponse(await fetch("/api/portal/media", {
        method: "POST",
        body: payload,
      }));
      setMediaItems((current) => [result, ...current]);
      setIsMediaModalOpen(false);
      setPortalMessage("Media uploaded and published.");
    } catch (error) {
      setPortalError(error.message);
    } finally {
      setIsMediaSaving(false);
    }
  };

  const handleDeleteMedia = async (media) => {
    if (!window.confirm(`Remove "${media.title}" from the website?`)) return;
    try {
      await readJsonResponse(await fetch(`/api/portal/media?id=${encodeURIComponent(media.id)}`, {
        method: "DELETE",
      }));
      setMediaItems((current) => current.filter((item) => item.id !== media.id));
      setPortalMessage("Media removed.");
    } catch (error) {
      setPortalError(error.message);
    }
  };

  const handleOpenMediaModal = () => {
    setMediaSection("work");
    setIsMediaModalOpen(true);
  };

  // Computed Metrics
  const metrics = useMemo(() => {
    const total = bookings.length;
    const activeLeads = bookings.filter((b) =>
      ["New Inquiry", "In Discussion", "For Rescheduling", "On-Going"].includes(b.status)
    ).length;
    const confirmed = bookings.filter((b) => b.status === "Confirmed").length;
    const totalPipelineValue = bookings
      .filter((b) => ["Confirmed", "In Discussion", "For Rescheduling", "On-Going"].includes(b.status))
      .reduce((sum, b) => sum + (Number(b.quotedFee) || 0), 0);

    return { total, activeLeads, confirmed, totalPipelineValue };
  }, [bookings]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Tab filter
      if (activeTab !== "all" && b.status !== activeTab) {
        return false;
      }
      // Project type filter
      if (typeFilter !== "all" && b.projectType !== typeFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = b.clientName?.toLowerCase().includes(q);
        const matchEmail = b.email?.toLowerCase().includes(q);
        const matchLoc = b.location?.toLowerCase().includes(q);
        const matchNotes = b.notes?.toLowerCase().includes(q);
        const matchMsg = b.message?.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchLoc && !matchNotes && !matchMsg) {
          return false;
        }
      }
      return true;
    });
  }, [bookings, activeTab, typeFilter, searchQuery]);

  // Loading state
  // Authenticated Studio Portal
  return (
    <main className="portal-container">
      {/* Top Bar Header */}
      <header className="portal-header">
        <div className="portal-header-left">
          <Link href="/" className="portal-back-btn" title="Back to main portfolio">
            ← Portfolio
          </Link>
          <div className="portal-title-block">
            <div className="portal-pill">Studio Production Management</div>
            <h1 className="portal-title">Inquiries &amp; Commissions Dashboard</h1>
          </div>
        </div>

        <div className="portal-header-actions">
          <button
            type="button"
            className="portal-btn-subtle"
            onClick={handleCopySecretLink}
            title="Copy one-click direct access URL"
          >
            {copyFeedback ? "✓ Link Copied" : "🔗 Copy Portal Link"}
          </button>

          <button
            type="button"
            className="portal-btn-subtle"
            onClick={handleExportCSV}
            disabled={loadState !== "ready"}
            title="Download CSV spreadsheet"
          >
            📥 Export CSV
          </button>

          <button
            type="button"
            className="portal-btn-primary"
            onClick={handleOpenCreateModal}
            disabled={loadState !== "ready"}
          >
            + New Booking
          </button>

          <button
            type="button"
            className="portal-btn-subtle"
            onClick={handleOpenMediaModal}
            disabled={loadState !== "ready"}
          >
            + Upload Media
          </button>

          <button
            type="button"
            className="portal-btn-ghost"
            onClick={handleSignOut}
            title="Lock dashboard"
          >
            Lock
          </button>
        </div>
      </header>

      <ProjectHelp />
      {portalError && <p className="portal-feedback is-error" role="alert">{portalError}</p>}
      {loadState === "loading" && <p role="status">Loading bookings and portfolio media…</p>}
      {loadState === "failed" && (
        <button type="button" className="portal-btn-subtle" onClick={() => {
          setPortalError("");
          setLoadState("loading");
          setLoadAttempt((attempt) => attempt + 1);
        }}>Retry loading studio data</button>
      )}
      {loadState === "ready" && <>
      {portalMessage && <p className="portal-feedback is-success" role="status">{portalMessage}</p>}
      {legacyBookings.length > 0 && (
        <div className="portal-legacy-import">
          <p>Found {legacyBookings.length} booking(s) stored in this browser from the previous dashboard.</p>
          <button type="button" className="portal-btn-subtle" onClick={handleImportLegacyBookings}>
            Import browser bookings
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <section className="portal-metrics-grid" aria-label="Key Performance Metrics">
        <div className="portal-metric-card">
          <span className="metric-label">Total Inquiries</span>
          <span className="metric-number">{metrics.total}</span>
          <span className="metric-meta">Logged across web &amp; direct</span>
        </div>

        <div className="portal-metric-card">
          <span className="metric-label">Active Leads</span>
          <span className="metric-number metric-amber">{metrics.activeLeads}</span>
          <span className="metric-meta">New or currently in discussion</span>
        </div>

        <div className="portal-metric-card">
          <span className="metric-label">Confirmed Films</span>
          <span className="metric-number metric-green">{metrics.confirmed}</span>
          <span className="metric-meta">Production dates locked</span>
        </div>

        <div className="portal-metric-card">
          <span className="metric-label">Active Pipeline Value</span>
          <span className="metric-number">{formatCurrency(metrics.totalPipelineValue)}</span>
          <span className="metric-meta">Estimated commission volume</span>
        </div>
      </section>

      {/* Toolbar: Filters & Search */}
      <section className="portal-toolbar">
        <div className="portal-tabs" role="tablist" aria-label="Filter by Status">
          {BOOKING_STATUSES.map((status) => {
            const count =
              status.id === "all"
                ? bookings.length
                : bookings.filter((b) => b.status === status.id).length;
            const isActive = activeTab === status.id;

            return (
              <button
                key={status.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                className={`portal-tab ${isActive ? "is-active" : ""}`}
                onClick={() => setActiveTab(status.id)}
              >
                <span>{status.label}</span>
                <span className="portal-tab-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="portal-filters-row">
          <div className="portal-search-wrap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search clients, locations, notes..."
              className="portal-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="portal-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="portal-type-select-wrap">
            <select
              className="portal-type-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by project type"
            >
              <option value="all">All Project Types</option>
              {PROJECT_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Bookings Table / Cards List */}
      <section className="portal-table-section">
        {filteredBookings.length === 0 ? (
          <div className="portal-empty-state">
            <p className="empty-title">No bookings found</p>
            <p className="empty-desc">
              {searchQuery || activeTab !== "all" || typeFilter !== "all"
                ? "No entries match your active filter criteria."
                : "No inquiries currently recorded in the system."}
            </p>
            <div className="empty-actions">
              {(searchQuery || activeTab !== "all" || typeFilter !== "all") && (
                <button
                  type="button"
                  className="portal-btn-subtle"
                  onClick={() => {
                    setActiveTab("all");
                    setTypeFilter("all");
                    setSearchQuery("");
                  }}
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                className="portal-btn-primary"
                onClick={handleOpenCreateModal}
              >
                + Add Booking
              </button>
              <button
                type="button"
                className="portal-btn-ghost"
                onClick={handleResetSeed}
              >
                Load Sample Inquiries
              </button>
            </div>
          </div>
        ) : (
          <div className="portal-table-wrapper">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Project / Scope</th>
                  <th>Event Date &amp; Location</th>
                  <th>Quoted Fee</th>
                  <th>Status</th>
                  <th>Quick Contact</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="portal-table-row">
                    {/* Client Name & Source */}
                    <td className="cell-client">
                      <div className="client-name">{b.clientName}</div>
                      <div className="client-sub">
                        <span className="client-source-badge">{b.source || "Website"}</span>
                        {b.email && <span className="client-email">{b.email}</span>}
                        {b.status === "Confirmed" && (
                          <span
                            className={`booking-email-state is-${b.confirmationEmailStatus || "not-sent"}`}
                            title={b.confirmationEmailError || undefined}
                          >
                            Email {(b.confirmationEmailStatus || "not sent").replace(/_/g, " ")}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Project & Package */}
                    <td className="cell-project">
                      <span className="project-type-tag">{b.projectType}</span>
                      <div className="package-title">{b.packageType || "Cinema Commission"}</div>
                      {b.message && (
                        <div className="booking-message-preview" title={b.message}>
                          &ldquo;{b.message}&rdquo;
                        </div>
                      )}
                    </td>

                    {/* Date & Location */}
                    <td className="cell-logistics">
                      <div className="logistics-date">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span>{formatDate(b.eventDate)}</span>
                      </div>
                      <div className="logistics-location">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{b.location || "Coron / Palawan"}</span>
                      </div>
                    </td>

                    {/* Fee */}
                    <td className="cell-fee">
                      <span className="fee-amount">{formatCurrency(b.quotedFee)}</span>
                    </td>

                    {/* Status Dropdown */}
                    <td className="cell-status">
                      <select
                        className={`status-selector status-${(b.status || "new").toLowerCase().replace(/\s+/g, "-")}`}
                        value={b.status}
                        onChange={(e) => handleStatusChange(b.id, e.target.value)}
                        aria-label="Update status"
                      >
                        {BOOKING_STATUSES.filter((status) => status.id !== "all").map((status) => (
                          <option key={status.id} value={status.id}>{status.label}</option>
                        ))}
                      </select>
                    </td>

                    {/* Direct Contact */}
                    <td className="cell-contact">
                      <div className="contact-actions">
                        {b.email && (
                          <a
                            href={`mailto:${b.email}?subject=Re:%20Film%20Commission%20Inquiry%20%E2%80%94%20D'Third%20Bautista&body=Dear%20${encodeURIComponent(b.clientName)},%0D%0A%0D%0AThank%20you%20for%20reaching%20out%20regarding%20your%20upcoming%20${encodeURIComponent(b.projectType)}.`}
                            className="contact-pill-btn"
                            title={`Send direct email to ${b.email}`}
                          >
                            ✉ Email
                          </a>
                        )}
                        {b.phone && (
                          <a
                            href={`tel:${b.phone}`}
                            className="contact-pill-btn"
                            title={`Call ${b.phone}`}
                          >
                            📞 Call
                          </a>
                        )}
                      </div>
                    </td>

                    {/* Row Actions */}
                    <td className="cell-actions" style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="row-btn-action"
                        onClick={() => handleOpenEditModal(b)}
                        title="Edit full record details"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="row-btn-action row-btn-delete"
                        onClick={() => handleDeleteBooking(b.id)}
                        title="Delete record"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="portal-media-section" aria-labelledby="media-library-title">
        <div className="portal-media-heading">
          <div>
            <span className="metric-label">Published content</span>
            <h2 id="media-library-title">Portfolio media</h2>
          </div>
          <button type="button" className="portal-btn-primary" onClick={handleOpenMediaModal}>
            + Upload Photo or Video
          </button>
        </div>
        {mediaItems.length === 0 ? (
          <p className="portal-media-empty">No uploaded media yet. Published items appear in the selected website section.</p>
        ) : (
          <div className="portal-media-grid">
            {mediaItems.map((media) => (
              <article className="portal-media-card" key={media.id}>
                <img src={media.image} alt={media.alt} />
                <div className="portal-media-card-copy">
                  <span>{media.section} · {media.kind}</span>
                  <h3>{media.title}</h3>
                  <p>{media.description}</p>
                  <button type="button" className="row-btn-action row-btn-delete" onClick={() => handleDeleteMedia(media)}>
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Booking Form Modal */}
      {isModalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="portal-modal-card">
            <div className="modal-header">
              <h2 id="modal-title" className="modal-title">
                {modalMode === "create" ? "Add New Booking Entry" : "Edit Booking Details"}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="modal-form">
              <div className="modal-form-grid">
                {/* Client Name */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_client">
                    Client Name / Couple
                  </label>
                  <input
                    id="m_client"
                    type="text"
                    required
                    className="form-input"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    placeholder="e.g. Maria Santos &amp; Liam Chen"
                  />
                </div>

                {/* Email */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_email">
                    Client Email
                  </label>
                  <input
                    id="m_email"
                    type="email"
                    required
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="client@domain.com"
                  />
                </div>

                {/* Phone */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_phone">
                    Phone / WhatsApp / Mobile
                  </label>
                  <input
                    id="m_phone"
                    type="text"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+63 917 123 4567"
                  />
                </div>

                {/* Project Type */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_type">
                    Project Classification
                  </label>
                  <select
                    id="m_type"
                    className="form-input"
                    value={formData.projectType}
                    onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                  >
                    {PROJECT_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Event Date */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_date">Event Date</label>
                  <input
                    id="m_date"
                    type="date"
                    className="form-input"
                    value={getDateInputValue(formData.eventDate)}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                  />
                </div>

                {/* Location */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_location">
                    Venue / Destination Location
                  </label>
                  <input
                    id="m_location"
                    type="text"
                    className="form-input"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Club Paradise, Coron / El Nido, Palawan"
                  />
                </div>

                {/* Quoted Fee */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_fee">
                    Quoted Fee (PHP ₱)
                  </label>
                  <input
                    id="m_fee"
                    type="number"
                    min="0"
                    step="5000"
                    className="form-input"
                    value={formData.quotedFee}
                    onChange={(e) => setFormData({ ...formData, quotedFee: e.target.value })}
                    placeholder="150000"
                  />
                </div>

                {/* Status */}
                <div className="form-group">
                  <label className="form-label" htmlFor="m_status">
                    Current Pipeline Status
                  </label>
                  <select
                    id="m_status"
                    className="form-input"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    {BOOKING_STATUSES.filter((status) => status.id !== "all").map((status) => (
                      <option key={status.id} value={status.id}>{status.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Inquiry Message / Scope */}
              <div className="form-group" style={{ marginTop: "14px" }}>
                <label className="form-label" htmlFor="m_message">
                  Client Message / Vision Scope
                </label>
                <textarea
                  id="m_message"
                  rows={3}
                  className="form-textarea"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Notes from initial inquiry or client brief..."
                />
              </div>

              {/* Internal Notes */}
              <div className="form-group" style={{ marginTop: "14px" }}>
                <label className="form-label" htmlFor="m_notes">
                  Private Studio Notes (Equipment, Permits, Crew, Deposits)
                </label>
                <textarea
                  id="m_notes"
                  rows={2}
                  className="form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. 50% deposit received via BDO; booked flight tickets."
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="portal-btn-subtle"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={isSaving}>
                  {isSaving ? "Saving..." : modalMode === "create" ? "Create Booking Entry" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isMediaModalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="media-modal-title">
          <div className="portal-modal-card">
            <div className="modal-header">
              <h2 id="media-modal-title" className="modal-title">Upload portfolio media</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsMediaModalOpen(false)}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveMedia} className="modal-form">
              <div className="modal-form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="media-kind">Media type</label>
                  <select id="media-kind" name="kind" className="form-input" required>
                    <option value="photo">Photo / project image</option>
                    <option value="video">Google Drive video</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="media-section">Website section</label>
                  <select
                    id="media-section"
                    name="section"
                    className="form-input"
                    value={mediaSection}
                    onChange={(event) => setMediaSection(event.target.value)}
                    required
                  >
                    <option value="work">Work</option>
                    <option value="destination">Destinations</option>
                    <option value="archive">Archive productions</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="media-title">Title</label>
                  <input id="media-title" name="title" className="form-input" maxLength={120} required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="media-category">Category / existing filter</label>
                  <select id="media-category" name="category" className="form-input" required>
                    {mediaSection === "destination" ? (
                      <option value="Destination Study">Destination</option>
                    ) : (
                      <>
                        <option value="Wedding Film & Photography">Wedding</option>
                        <option value="Tourism Video">Film</option>
                        <option value="Commercial Cinema">Commercial</option>
                        <option value="Documentary / Other">Other</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="form-group media-full-width">
                  <label className="form-label" htmlFor="media-description">Description</label>
                  <textarea id="media-description" name="description" rows={3} className="form-textarea" maxLength={1000} />
                </div>
                <div className="form-group media-full-width">
                  <label className="form-label" htmlFor="media-file">Photo or video thumbnail (converted to WebP)</label>
                  <input id="media-file" name="file" type="file" accept="image/*" className="form-input" required />
                  <small className="portal-field-help">The converted image must be 5 MB or smaller. Set Drive videos to “Anyone with the link” for playback.</small>
                </div>
                <div className="form-group media-full-width">
                  <label className="form-label" htmlFor="media-video-url">Google Drive video link (video only)</label>
                  <input id="media-video-url" name="videoUrl" type="url" className="form-input" placeholder="https://drive.google.com/file/d/..." />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="portal-btn-subtle" onClick={() => setIsMediaModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={isMediaSaving}>
                  {isMediaSaving ? "Uploading..." : "Upload & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>}
    </main>
  );
}

