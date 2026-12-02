import Image from "next/image";
import Link from "next/link";
import { createPageMetadata, siteConfig } from "../../lib/site-config.js";
import { SiteFooter, SiteHeader } from "../site-chrome.jsx";
import WorkGallery from "../work-gallery.jsx";
import WorkVideoSection from "../work-video-section.jsx";
import { getPublishedMedia } from "../../lib/portfolio-media.js";

const description = "Complete documentation of competition championships, film honors, and cinematography credentials of D'Third Bautista.";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Archive & Accolades",
  description,
  path: "/credentials",
});

export default async function CredentialsPage() {
  const credentials = siteConfig.credentials || [];
  const archiveItems = await getPublishedMedia("archive");
  const portfolioItems = [...(siteConfig.portfolioItems || []), ...archiveItems];

  return (
    <div className="portfolio-wrapper">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader currentPage="credentials" />

      <main className="credentials-page-main" id="main">
        {/* Hero */}
        <section className="credentials-hero" aria-labelledby="credentials-title">
          <div className="section-container">
            <div className="credentials-hero-copy">
              <span className="eyebrow-label">Archival Record</span>
              <h1 id="credentials-title" className="credentials-main-heading">
                Accolades &amp; Filmography
              </h1>
              <p className="credentials-lede">
                Documented competition honors, production recognitions, and production standards established through independent cinematography in Palawan.
              </p>
            </div>
          </div>
        </section>

        {/* Practice Principles */}
        <section className="practice-principles-section" aria-labelledby="principles-title">
          <div className="section-container">
            <h2 id="principles-title" className="visually-hidden">Practice Principles</h2>
            <div className="principles-grid">
              <div className="principle-card">
                <span className="principle-roman">I</span>
                <h3>Documented Production Standards</h3>
                <p>Consecutive first-place honors across provincial festival tourism competitions, evaluated by professional judging committees for directing, camera technique, and editing.</p>
              </div>

              <div className="principle-card">
                <span className="principle-roman">II</span>
                <h3>Island Geography Expertise</h3>
                <p>Over five years navigating the marine topography, tide windows, and natural ambient light shifts of the Calamianes archipelago (Coron, Busuanga, and surrounding islands).</p>
              </div>

              <div className="principle-card">
                <span className="principle-roman">III</span>
                <h3>Restrained Documentary Execution</h3>
                <p>Minimal equipment footprint. Working without intrusive lighting rigs or artificial staging allows ceremonies and cultural events to retain emotional integrity.</p>
              </div>

              <div className="principle-card">
                <span className="principle-roman">IV</span>
                <h3>Calibrated Color &amp; Audio Mastery</h3>
                <p>Custom color profiles tuned specifically for tropical latitude daylight and marine skin tones, paired with redundant multi-track wireless lavalier microphones.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Official Awards Table / Ledger */}
        <section className="formal-awards-section" aria-labelledby="ledger-title">
          <div className="section-container">
            <div className="ledger-header">
              <div>
                <span className="eyebrow-label">Official Register</span>
                <h2 id="ledger-title" className="section-heading">Verified Accolades &amp; Awards</h2>
              </div>
            </div>

            <div className="ledger-table formal-ledger">
              <div className="ledger-table-head" aria-hidden="true">
                <span className="col-year">Year</span>
                <span className="col-honor">Recognition</span>
                <span className="col-body">Issuing Body</span>
                <span className="col-notes">Scope &amp; Details</span>
              </div>
              {credentials.map((cred, idx) => (
                <div className="ledger-row" key={`${cred.title}-${cred.issuer}-${idx}`}>
                  <span className="col-year">{cred.year}</span>
                  <span className="col-honor">{cred.title}</span>
                  <span className="col-body">{cred.issuer}</span>
                  <span className="col-notes">{cred.notes || "Official Selection"}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Portfolio Reference */}
        <section className="credentials-films-section" aria-labelledby="ref-films-title">
          <div className="section-container">
            <div className="section-topline">
              <div>
                <span className="eyebrow-label">Work Archive</span>
                <h2 id="ref-films-title" className="section-heading">Associated Productions</h2>
              </div>
            </div>

            <div className="film-plates-grid">
              {portfolioItems.map((item, index) => (
                <article className="film-plate-card" key={item.title + index}>
                  <div className="film-plate-media">
                    {item.gallery?.length ? (
                      <WorkGallery item={item} />
                    ) : (
                      <div className="work-image-frame">
                        <Image
                          src={item.image}
                          alt={item.alt || item.title}
                          fill
                          sizes="(max-width: 760px) 100vw, 50vw"
                          className="plate-image"
                        />
                      </div>
                    )}
                  </div>
                  <div className="film-plate-meta">
                    <div className="plate-meta-top">
                      <span className="plate-index">[{String(index + 1).padStart(2, "0")}]</span>
                      <span className="plate-category">{item.category}</span>
                      {item.recognition && (
                        <span className="plate-honor-label">{item.recognition}</span>
                      )}
                    </div>
                    <h3 className="plate-title">{item.title}</h3>
                    {item.summary && <p className="plate-summary">{item.summary}</p>}
                    <div className="plate-footer">
                      <span className="plate-specs">{item.format || "4K Cinema"}</span>
                      {item.videoUrl && (
                        <WorkVideoSection
                          url={item.videoUrl}
                          title={item.title}
                          category={item.category}
                          recognition={item.recognition}
                        />
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Inquiry CTA */}
        <section className="credentials-cta-section">
          <div className="section-container">
            <div className="credentials-cta-card">
              <span className="eyebrow-label">Direct Communication</span>
              <h2>Discuss a Production or Wedding Commission</h2>
              <p>Direct inquiries are welcomed for destination weddings, commercial cinematography, and regional tourism campaigns.</p>
              <div className="cta-action-row">
                <Link href="/#contact" className="action-link-primary">
                  <span>Inquire for a Project</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
                <a href={`mailto:${siteConfig.contactEmail}`} className="action-link-secondary">
                  <span>{siteConfig.contactEmail}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
