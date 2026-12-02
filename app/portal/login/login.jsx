"use client";
import { useState } from "react";
import ProjectHelp from "../project-help.jsx";

export default function Login({ pending }) {
  const [verify, setVerify] = useState(pending);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const action = verify ? "/api/portal/session?step=verify" : "/api/portal/session";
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
        if (verify && response.status === 401) setVerify(false);
        throw new Error(data.error || "Sign-in failed.");
      }
      if (data.authenticated) window.location.replace("/portal");
      else setVerify(true);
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
        <form key={verify ? "verification" : "password"} method="post" action={action} onSubmit={submit}>
          {verify ? (
            <label>
              Authenticator code
              <input
                className="form-input"
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                required
                autoFocus
              />
            </label>
          ) : (
            <>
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
            </>
          )}
          <button className="portal-btn-primary" disabled={busy}>
            {busy ? "Checking…" : verify ? "Verify code" : "Continue"}
          </button>
          {message && <p role="alert">{message}</p>}
        </form>
        <a href="/#contact">Send a booking inquiry</a>
        <ProjectHelp />
      </section>
    </main>
  );
}
