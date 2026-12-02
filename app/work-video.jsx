"use client";

import { useEffect, useId, useRef, useState } from "react";

function getEmbedUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "";

    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (["youtu.be", "youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      const pathParts = url.pathname.split("/").filter(Boolean);
      let videoId = "";
      if (host === "youtu.be") videoId = pathParts[0] || "";
      else if (pathParts[0] === "watch") videoId = url.searchParams.get("v") || "";
      else if (["embed", "shorts", "live"].includes(pathParts[0])) videoId = pathParts[1] || "";
      if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return "";
      return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const videoId = url.pathname.split("/").filter(Boolean).find((part) => /^\d+$/.test(part));
      if (!videoId) return "";
      const params = new URLSearchParams({ autoplay: "1", title: "0", byline: "0", portrait: "0", dnt: "1" });
      const unlistedHash = url.searchParams.get("h");
      if (unlistedHash) params.set("h", unlistedHash);
      return `https://player.vimeo.com/video/${videoId}?${params.toString()}`;
    }

    if (host === "drive.google.com") {
      const fileId = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get("id");
      if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) return "";
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
  } catch {
    return "";
  }

  return "";
}

export default function WorkVideo({ url, title, recognition }) {
  const [isOpen, setIsOpen] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const dialogRef = useRef(null);
  const titleId = useId();
  const embedUrl = getEmbedUrl(url);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
      setIframeLoaded(false);
    }
    if (!isOpen && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!embedUrl) return null;

  return (
    <>
      <button
        className="work-video-trigger"
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Watch ${title} film`}
      >
        <span className="video-trigger-play-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
        </span>
        <span className="video-trigger-label">Watch Film</span>
      </button>

      <dialog
        className="work-video-dialog"
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setIsOpen(false);
        }}
      >
        <div className="work-video-dialog-inner">
          <div className="work-video-dialog-topline">
            <div className="video-header-meta">
              {recognition && <span className="video-award-badge">{recognition}</span>}
              <h2 id={titleId}>{title}</h2>
            </div>
            <button
              className="work-video-close"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close video player"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="work-video-stage">
            <div className="work-video-frame">
              {!iframeLoaded && (
                <div className="video-loading-placeholder">
                  <div className="gallery-spinner" aria-hidden="true" />
                  <span>Loading cinema stream...</span>
                </div>
              )}
              {isOpen && (
                <iframe
                  src={embedUrl}
                  title={`${title} video player`}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  loading="eager"
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={() => setIframeLoaded(true)}
                  className={`video-iframe ${iframeLoaded ? "is-ready" : ""}`}
                />
              )}
            </div>

            <div className="work-video-footer-meta">
              <p className="work-video-note">
                Having trouble with playback?{" "}
                <a href={url} target="_blank" rel="noopener noreferrer" className="video-external-link">
                  <span>Open direct stream in new tab</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="7" y1="17" x2="17" y2="7" />
                    <polyline points="7 7 17 7 17 17" />
                  </svg>
                </a>
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
