"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { siteConfig } from "../lib/site-config.js";

const footerLinkGroups = [
  {
    title: "Channels",
    links: [
      { id: "instagram", label: "Instagram" },
      { id: "facebook", label: "Facebook" },
      { id: "messenger", label: "Messenger" },
    ],
  },
];

function getFooterHref(id) {
  const value = siteConfig.footerLinks?.[id];
  if (!value) return "";
  try {
    const url = new URL(value);
    return !url.username && !url.password && url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function SocialIcon({ name }) {
  const shared = {
    "aria-hidden": true,
    fill: "none",
    height: 15,
    viewBox: "0 0 24 24",
    width: 15,
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  switch (name) {
    case "instagram":
      return (
        <svg {...shared}>
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...shared} fill="currentColor" stroke="none">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "messenger":
      return (
        <svg {...shared} fill="currentColor" stroke="none">
          <path d="M12 2C6.48 2 2 6.03 2 11c0 2.87 1.5 5.43 3.86 7.02V21l2.9-1.59c1.02.28 2.11.43 3.24.43 5.52 0 10-4.03 10-9s-4.48-9-10-9zm1.06 12.13-2.67-2.85-5.21 2.85 5.73-6.08 2.74 2.85 5.14-2.85-5.73 6.08z" />
        </svg>
      );
    default:
      return null;
  }
}

export function SiteHeader({ currentPage = "home" }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileMenuOpen]);

  const handleNavClick = (hash) => {
    setMobileMenuOpen(false);
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      {/* Wordmark — text only, no logo image */}
      <Link className="brand-lockup" href="/" aria-label="D'Third Bautista — Portfolio Home">
        <span className="wordmark">D'Third Bautista</span>
        <span className="brand-sub">Cinematography</span>
      </Link>

      {/* Desktop Nav — 5 clean text links */}
      <nav className="main-nav" aria-label="Primary navigation">
        <Link href="/#films" className="nav-link" onClick={() => handleNavClick("#films")}>
          Work
        </Link>
        <Link href="/#destinations" className="nav-link" onClick={() => handleNavClick("#destinations")}>
          Destinations
        </Link>
        <Link
          href="/credentials"
          className={`nav-link ${currentPage === "credentials" ? "is-active" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          Archive
        </Link>
        <Link href="/#about" className="nav-link" onClick={() => handleNavClick("#about")}>
          About
        </Link>
        <Link href="/#contact" className="nav-link" onClick={() => handleNavClick("#contact")}>
          Contact
        </Link>
      </nav>

      {/* Mobile hamburger */}
      <button
        className="mobile-menu-toggle"
        type="button"
        onClick={() => setMobileMenuOpen((open) => !open)}
        aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileMenuOpen}
      >
        <span className={`hb ${mobileMenuOpen ? "open-top" : ""}`} />
        <span className={`hb ${mobileMenuOpen ? "open-mid" : ""}`} />
        <span className={`hb ${mobileMenuOpen ? "open-bot" : ""}`} />
      </button>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-menu-drawer" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <nav className="mobile-nav-links">
            <Link href="/#films" className="mobile-nav-item" onClick={() => handleNavClick("#films")}>
              Work
            </Link>
            <Link href="/#destinations" className="mobile-nav-item" onClick={() => handleNavClick("#destinations")}>
              Destinations
            </Link>
            <Link href="/credentials" className="mobile-nav-item" onClick={() => setMobileMenuOpen(false)}>
              Archive
            </Link>
            <Link href="/#about" className="mobile-nav-item" onClick={() => handleNavClick("#about")}>
              About
            </Link>
            <Link href="/#contact" className="mobile-nav-item" onClick={() => handleNavClick("#contact")}>
              Contact
            </Link>
          </nav>

          <div className="mobile-drawer-footer">
            <Link href="/#contact" className="mobile-contact-cta" onClick={() => setMobileMenuOpen(false)}>
              Begin a Conversation
            </Link>
            <div className="mobile-social-row">
              <a href={siteConfig.footerLinks.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <SocialIcon name="instagram" />
              </a>
              <a href={siteConfig.footerLinks.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <SocialIcon name="facebook" />
              </a>
              <a href={siteConfig.footerLinks.messenger} target="_blank" rel="noopener noreferrer" aria-label="Messenger">
                <SocialIcon name="messenger" />
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const availableGroups = footerLinkGroups
    .map((group) => ({
      ...group,
      links: group.links.filter((item) => getFooterHref(item.id)),
    }))
    .filter((group) => group.links.length);

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-brand-column">
            <Link className="brand-lockup" href="/" aria-label="D'Third Bautista">
              <span className="wordmark">D'Third Bautista</span>
            </Link>
            <p className="footer-motto-english" lang="tl">
              {siteConfig.motto}
            </p>
            <p className="footer-motto-english" style={{ fontSize: "14px", fontStyle: "normal" }}>
              {siteConfig.mottoEnglish}
            </p>
            <p className="footer-location-note">
              Based in {siteConfig.location}
            </p>
          </div>

          <div className="footer-nav-columns">
            <div>
              <span className="footer-col-label">Index</span>
              <ul className="footer-links-list">
                <li><Link href="/#films">Work</Link></li>
                <li><Link href="/#destinations">Destinations</Link></li>
                <li><Link href="/credentials">Archive &amp; Accolades</Link></li>
                <li><Link href="/#about">About</Link></li>
                <li><Link href="/#contact">Inquiries</Link></li>
              </ul>
            </div>

            <div>
              <span className="footer-col-label">Contact</span>
              {availableGroups.map((group) => (
                <ul className="footer-links-list" key={group.title}>
                  {group.links.map((item) => {
                    const href = getFooterHref(item.id);
                    return (
                      <li key={item.id}>
                        <a
                          className="footer-platform-link"
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <SocialIcon name={item.id} />
                          <span>{item.label}</span>
                        </a>
                      </li>
                    );
                  })}
                  <li>
                    <a className="footer-platform-link" href={`mailto:${siteConfig.contactEmail}`}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                      <span>{siteConfig.contactEmail}</span>
                    </a>
                  </li>
                </ul>
              ))}
            </div>

            <div>
              <span className="footer-col-label">Legal</span>
              <ul className="footer-links-list">
                <li><Link href="/terms">Terms of Service</Link></li>
                <li><Link href="/privacy">Privacy Policy</Link></li>
                <li><Link href="/cookies">Cookie Notice</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span className="footer-copy">
            &copy; {new Date().getFullYear()} D&apos;Third Bautista. All rights reserved.
          </span>
          <div className="footer-bottom-aside">
            <span className="footer-design-credit">
              Palawan, Philippines
            </span>
            <Link
              href="/portal"
              className="footer-portal-link"
              title="Studio Portal (Owner Access)"
              aria-label="Studio Portal"
            >
              ✦ Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
