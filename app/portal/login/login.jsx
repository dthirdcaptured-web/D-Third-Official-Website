"use client";
import { useState } from "react";
import ProjectHelp from "../project-help.jsx";

export default function Login() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const action = "/api/portal/session";
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        action,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            Object.fromEntries(new FormData(event.currentTarget)),
          ),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Sign-in failed.");
      }
      if (data.authenticated) window.location.replace("/portal");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="portal-loading-view">
      <section className="portal-modal-card">
        <h1 className="modal-title">Studio sign-in</h1>
        <form method="post" action={action} onSubmit={submit}>
          <label>
            Email
            <input
              className="form-input"
              type="email"
              name="email"
              autoComplete="username"
              required
            />
          </label>
          <label>
            Password
            <input
              className="form-input"
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="portal-btn-primary" disabled={busy}>
            {busy ? "Checking…" : "Continue"}
          </button>
          {message && <p role="alert">{message}</p>}
        </form>
        <a href="/#contact">Send a booking inquiry</a>
        <ProjectHelp />
      </section>
    </main>
  );
}
