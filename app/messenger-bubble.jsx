"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "../lib/site-config.js";

function getMessengerHref() {
  const value = siteConfig.footerLinks?.messenger;
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

const phoneNumber = "639063787828";

export default function ContactBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  const contacts = [
    { name: "Messenger", href: getMessengerHref() },
    { name: "Telegram", href: `https://t.me/+${phoneNumber}` },
    { name: "WhatsApp", href: `https://wa.me/${phoneNumber}` },
    { name: "Viber", href: `viber://chat?number=%2B${phoneNumber}` },
  ].filter((contact) => contact.href);

  return (
    <div className="contact-bubble" ref={containerRef}>
      {isOpen && (
        <nav className="contact-bubble-menu" id="contact-options" aria-label="Contact options">
          {contacts.map((contact) => (
            <a
              className="contact-bubble-option"
              href={contact.href}
              key={contact.name}
              target="_blank"
              rel="noopener noreferrer"
            >
              {contact.name}
            </a>
          ))}
        </nav>
      )}
      <button
        className={`contact-bubble-button${isOpen ? " is-open" : ""}`}
        type="button"
        aria-label={isOpen ? "Close contact options" : "Show contact options"}
        aria-expanded={isOpen}
        aria-controls={isOpen ? "contact-options" : undefined}
        onClick={() => setIsOpen((open) => !open)}
        title="Contact us"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.03 2 11c0 2.87 1.5 5.43 3.86 7.02V21l2.9-1.59c1.02.28 2.11.43 3.24.43 5.52 0 10-4.03 10-9s-4.48-9-10-9zm1.06 12.13-2.67-2.85-5.21 2.85 5.73-6.08 2.74 2.85 5.14-2.85-5.73 6.08z" />
        </svg>
      </button>
    </div>
  );
}
