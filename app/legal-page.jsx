import Link from "next/link";
import { SiteFooter, SiteHeader } from "./site-chrome.jsx";

export default function LegalPage({ eyebrow, title, introduction, sections, lastUpdated = "2026-10-31" }) {
  const lastUpdatedLabel = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${lastUpdated}T00:00:00Z`));

  return (
    <div className="portfolio-wrapper">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader currentPage="legal" />
      <main className="legal-page section-wrap" id="main">
        <div className="section-container">
          <header className="legal-intro">
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="legal-lede">{introduction}</p>
            <p className="legal-updated">Last updated <time dateTime={lastUpdated}>{lastUpdatedLabel}</time></p>
          </header>

          <div className="legal-copy">
            {sections.map((section, index) => (
              <section className="legal-section" key={section.title} aria-labelledby={`legal-section-${index}`}>
                <h2 id={`legal-section-${index}`}>{section.title}</h2>
                {section.content}
              </section>
            ))}
            <p className="legal-back">
              <Link href="/#contact" className="ribbon-link-btn">
                <span>Questions? Get in touch with D&apos;Third</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
