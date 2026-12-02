"use client";

import Link from "next/link";

export default function ErrorView({ reset }) {
  return (
    <main className="not-found-page section-wrap" id="main">
      <div className="section-container">
        <p className="eyebrow">Playback Error</p>
        <h1>This page could not be loaded.</h1>
        <p className="section-lede">Something went wrong while rendering this view. Please try again.</p>
        <div style={{ marginTop: "32px", display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <button className="btn-primary-hero" type="button" onClick={reset}>
            <span>Try Again</span>
          </button>
          <Link className="btn-secondary-hero" href="/">
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
