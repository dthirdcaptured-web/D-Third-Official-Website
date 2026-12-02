"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function InquiryForm({ contactEmail }) {
  const [status, setStatus] = useState("");
  const [hasError, setHasError] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [projectType, setProjectType] = useState("Wedding Story");

  const cleanEmail = (contactEmail || "dthird.captured@gmail.com").replace(/^['"]|['"]$/g, "").trim();
  const recipient = cleanEmail.includes("@") ? cleanEmail : "dthird.captured@gmail.com";

  useEffect(() => {
    setIsReady(true);
  }, []);

  function handleCopyEmail() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(recipient).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }).catch(() => {
        fallbackCopy(recipient);
      });
    } else {
      fallbackCopy(recipient);
    }
  }

  function fallbackCopy(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setStatus(`Direct email: ${recipient}`);
    }
    document.body.removeChild(textArea);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const eventDate = String(data.get("eventDate") || "").trim();
    const location = String(data.get("location") || "").trim();
    const message = String(data.get("message") || "").trim();
    const website = String(data.get("website") || "").trim();

    if (website) {
      setStatus("The inquiry could not be accepted. Please try again.");
      setHasError(true);
      setIsSubmitted(false);
      return;
    }

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      setStatus("Please enter your name, a valid email address, and a project description.");
      setHasError(true);
      setIsSubmitted(false);
      return;
    }

    setIsSubmitting(true);
    setHasError(false);
    setIsSubmitted(false);
    setStatus("Sending your booking request...");

    try {
      const response = await fetch("/api/booking-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: name,
          email,
          projectType,
          eventDate,
          location,
          message,
          website,
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          response.status >= 500
            ? "We couldn't receive your request right now. Please try again or email us directly."
            : result.error || "We couldn't submit your request. Please check your details and try again.",
        );
      }
      if (result.recorded !== true || !result.id) {
        throw new Error("We couldn’t confirm receipt. Please email the studio to check your inquiry.");
      }

      setStatus(`Thank you, ${name}! Your request has been received—welcome. We'll be in touch within 24–48 hours. This is a booking request, not a confirmed reservation.`);
      setHasError(false);
      setIsSubmitted(true);
      form.reset();
      setProjectType("Wedding Story");
    } catch (error) {
      setStatus(error.message || "We couldn't submit your request. Please try again or email us directly.");
      setHasError(true);
      setIsSubmitted(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="inquiry-layout">
      <form className="editorial-form" method="post" onSubmit={handleSubmit} noValidate>
        <div className="visually-hidden" aria-hidden="true">
          <label htmlFor="inquiry-website">Leave this field empty</label>
          <input id="inquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="form-row-split">
          <div className="form-field-unit">
            <label htmlFor="inquiry-name" className="field-label">Name / Organization</label>
            <input
              id="inquiry-name"
              name="name"
              placeholder="Full name"
              autoComplete="name"
              maxLength={120}
              required
            />
          </div>
          <div className="form-field-unit">
            <label htmlFor="inquiry-email" className="field-label">Email Address</label>
            <input
              id="inquiry-email"
              name="email"
              type="email"
              placeholder="name@organization.com"
              autoComplete="email"
              maxLength={254}
              required
            />
          </div>
        </div>

        <div className="form-field-unit">
          <label className="field-label">Scope of Commission</label>
          <div className="project-type-segment" role="radiogroup" aria-label="Scope of Commission">
            {["Wedding Story", "Tourism Film", "Commercial", "Destination Study"].map((type) => (
              <button
                type="button"
                key={type}
                className={`segment-btn ${projectType === type ? "is-selected" : ""}`}
                onClick={() => setProjectType(type)}
                role="radio"
                aria-checked={projectType === type}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="form-row-split">
          <div className="form-field-unit">
            <label htmlFor="inquiry-date" className="field-label">Preferred Event Date</label>
            <input id="inquiry-date" name="eventDate" type="date" />
          </div>
          <div className="form-field-unit">
            <label htmlFor="inquiry-location" className="field-label">Venue / Destination</label>
            <input
              id="inquiry-location"
              name="location"
              type="text"
              placeholder="e.g. Coron, Palawan"
              maxLength={180}
            />
          </div>
        </div>

        <div className="form-field-unit">
          <label htmlFor="inquiry-message" className="field-label">Project Description</label>
          <textarea
            id="inquiry-message"
            name="message"
            rows={4}
            maxLength={1000}
            placeholder="Outline your planned timeline, event scale, visual aspirations, or specific production questions..."
            required
          />
        </div>

        <div className="form-submit-row">
          <button className="form-primary-btn" type="submit" disabled={!isReady || isSubmitting} aria-busy={isSubmitting}>
            <span>{isSubmitting ? "Sending Request..." : "Send Booking Request"}</span>
            <span className="btn-arrow" aria-hidden="true">&rarr;</span>
          </button>

          <button
            type="button"
            className="form-copy-btn"
            onClick={handleCopyEmail}
            aria-label="Copy direct email address to clipboard"
          >
            <span>{copied ? "Address Copied" : `Copy Email: ${recipient}`}</span>
          </button>
        </div>

        <p className="form-privacy-note">
          Your details are used to respond to this inquiry and are recorded in the studio booking system.{" "}
          <Link href="/privacy">Read the Privacy Policy</Link>.
        </p>

        <div
          className={`form-alert-box ${hasError ? "is-error" : isSubmitted ? "is-success" : ""}`}
          role={hasError ? "alert" : "status"}
          aria-live={hasError ? "assertive" : "polite"}
        >
          {status && <p className="alert-text">{status}</p>}
          {hasError && (
            <p className="alert-fallback">
              Or email us directly at <a href={`mailto:${recipient}`}>{recipient}</a>.
            </p>
          )}
        </div>
      </form>

      <div className="direct-channels-panel">
        <h3 className="channels-heading">Direct Correspondence</h3>
        <p className="channels-body">For expedited inquiries or quick scheduling questions, direct messaging is monitored regularly.</p>

        <div className="channels-entries">
          <a
            href="https://www.facebook.com/messages/t/103434998607469"
            target="_blank"
            rel="noopener noreferrer"
            className="channel-entry"
          >
            <span className="channel-name">Facebook Messenger</span>
            <span className="channel-arrow">&rarr;</span>
          </a>

          <a
            href="https://www.instagram.com/d__third/"
            target="_blank"
            rel="noopener noreferrer"
            className="channel-entry"
          >
            <span className="channel-name">Instagram (@d__third)</span>
            <span className="channel-arrow">&rarr;</span>
          </a>

          <a
            href={`mailto:${recipient}`}
            className="channel-entry"
          >
            <span className="channel-name">{recipient}</span>
            <span className="channel-arrow">&rarr;</span>
          </a>
        </div>

        <div className="channel-timing-notice">
          <span>Response window: typically within 24 to 48 hours.</span>
        </div>
      </div>
    </div>
  );
}
