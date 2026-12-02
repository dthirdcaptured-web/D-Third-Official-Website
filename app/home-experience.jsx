"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import InquiryForm from "./inquiry-form.jsx";
import { SiteFooter, SiteHeader } from "./site-chrome.jsx";
import WorkGallery from "./work-gallery.jsx";
import WorkVideoSection from "./work-video-section.jsx";

export default function HomeExperience({
  portfolioItems,
  destinationItems = [],
  credentials = [],
  filmmakerPhilosophy = [],
  contactEmail,
}) {
  const [activeCategory, setActiveCategory] = useState("all");

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      setTimeout(() => {
        const element = document.getElementById(hash.slice(1));
        if (element) element.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
    const handleHashChange = () => {
      const currentHash = window.location.hash;
      if (currentHash) {
        const target = document.getElementById(currentHash.slice(1));
        if (target) target.scrollIntoView({ behavior: "smooth" });
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const allProjects = [
    ...(portfolioItems || []).map((item) => ({
      ...item,
      sectionType: item.category.toLowerCase().includes("wedding") ? "wedding" : "film",
    })),
    ...(destinationItems || []).map((item) => ({ ...item, sectionType: "destination" })),
  ];

  const filteredProjects =
    activeCategory === "all"
      ? allProjects
      : allProjects.filter((item) => item.sectionType === activeCategory);

  return (
    <div className="portfolio-wrapper">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader currentPage="home" />

      <main id="main">

        {/* ── HERO ─────────────────────────────────────────────── */}
        <section className="hero-editorial" id="hero" aria-label="Introduction">
          <div className="hero-background-media">
            <Image
              className="hero-portrait-image"
              src="/images/dthird-profile.webp"
              alt="D'Third Bautista on location with cinema camera in Palawan"
              fill
              priority
              sizes="100vw"
            />
            <div className="hero-gradient-overlay" />
          </div>

          <div className="hero-content-container container">
            <div className="hero-editorial-copy">
              <span className="hero-kicker">
                Cinematographer &amp; Filmmaker &mdash; Palawan, Philippines
              </span>

              <h1 className="hero-title">
                D&apos;Third<br />
                <em className="hero-title-accent">Bautista</em>
              </h1>

              <p className="hero-lead">
                Observational wedding cinema and destination films documenting
                authentic human presence, unforced light, and island geographies.
              </p>

              <div className="hero-actions-group">
                <a href="#films" className="action-link-primary">
                  <span>View Work</span>
                  <span className="arrow" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" />
                    </svg>
                  </span>
                </a>
                <Link href="/credentials" className="action-link-secondary">
                  Archive &amp; Honors
                </Link>
              </div>
            </div>

            <div className="hero-scroll-indicator" aria-hidden="true">
              <span className="scroll-label">Scroll</span>
              <div className="scroll-mouse"><div className="scroll-wheel" /></div>
            </div>
          </div>
        </section>

        {/* ── WORK GRID ─────────────────────────────────────────── */}
        <section className="films-section" id="films" aria-labelledby="films-heading">
          <div className="container">
            <div className="section-topline">
              <h2 id="films-heading" className="section-heading">Selected Work</h2>
              <div className="filter-bar" role="group" aria-label="Filter projects by type">
                {[
                  { key: "all", label: "All" },
                  { key: "wedding", label: "Wedding" },
                  { key: "film", label: "Film" },
                  { key: "destination", label: "Destination" },
                ].filter(({ key }) => key === "all" || allProjects.some((item) => item.sectionType === key)).map(({ key, label }) => (
                  <button
                    key={key}
                    className={`filter-pill ${activeCategory === key ? "is-active" : ""}`}
                    onClick={() => setActiveCategory(key)}
                    aria-pressed={activeCategory === key}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="film-plates-grid">
              {filteredProjects.map((item, index) => (
                <article
                  key={item.id || index}
                  className="film-plate-card"
                  aria-label={item.title}
                >
                  <div className="film-plate-media">
                    {/* Gallery or plain image */}
                    {item.gallery ? (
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

                    {/* Status badge (top-right) */}
                    {item.status && (
                      <span className="plate-status-tag">{item.status}</span>
                    )}

                    {/* Hover overlay */}
                    <div className="film-plate-hover-overlay">
                      <span className="plate-category">{item.category}</span>
                      <h3 className="plate-title">{item.title}</h3>
                      {item.recognition && (
                        <span className="plate-honor-label">{item.recognition}</span>
                      )}
                      <div className="plate-footer">
                        {item.videoUrl && (
                          <WorkVideoSection
                            url={item.videoUrl}
                            title={item.title}
                            category={item.category}
                            recognition={item.recognition}
                          />
                        )}
                        {!item.videoUrl && item.gallery && (
                          <span className="gallery-action-line">
                            <span className="video-trigger-play-icon" aria-hidden="true">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </svg>
                            </span>
                            <span className="video-trigger-label">
                              View Photographic Collection ({item.gallery.length + 1} Plates)
                            </span>
                          </span>
                        )}
                        {!item.videoUrl && !item.gallery && item.format && (
                          <span className="plate-specs">{item.format}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── DESTINATIONS / TRIPTYCH ───────────────────────────── */}
        <section className="destinations-section" id="destinations" aria-labelledby="dest-heading">
          <div className="container">
            <div className="destinations-intro">
              <h2 id="dest-heading" className="section-heading">Filming in Northern Palawan</h2>
              <p className="section-lede">
                Understanding tidal shifts, limestone shadow angles, and seasonal maritime
                conditions in Busuanga and Coron allows projects to work with nature
                rather than struggle against it.
              </p>
            </div>

            <div className="dest-triptych-grid">
              {destinationItems.map(({ id, image: src, alt, category: loc, title, summary: desc }) => (
                <div className="triptych-col" key={id}>
                  <div className="triptych-image-wrap">
                    <Image src={src} alt={alt} fill sizes="(max-width: 760px) 100vw, 33vw" />
                  </div>
                  <div className="triptych-caption">
                    <span className="caption-loc">{loc}</span>
                    <h3 className="caption-title">{title}</h3>
                    <p>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HONORS LEDGER ─────────────────────────────────────── */}
        <section className="honors-ledger-section" id="honors" aria-label="Honors and Awards">
          <div className="container">
            <div className="ledger-header">
              <div>
                <span className="eyebrow-label">Filmography &amp; Honors</span>
                <h2 className="ledger-heading">Competition Record</h2>
              </div>
              <Link href="/credentials" className="ledger-archive-link">
                <span>Full documentation</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
            </div>

            <div className="ledger-table">
              <div className="ledger-table-head" aria-hidden="true">
                <span className="col-year">Year</span>
                <span className="col-honor">Recognition</span>
                <span className="col-body">Conferring Body</span>
                <span className="col-notes">Notes</span>
              </div>
              {(credentials || []).map((cred, idx) => (
                <div className="ledger-row" key={`${cred.title}-${idx}`}>
                  <span className="col-year">{cred.year}</span>
                  <span className="col-honor">{cred.title}</span>
                  <span className="col-body">{cred.issuer}</span>
                  <span className="col-notes">{cred.notes || cred.description || "Official Selection"}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── METHOD & ABOUT ─────────────────────────────────────── */}
        <section className="method-section" id="about" aria-labelledby="method-heading">
          <div className="container">
            <div className="method-grid">
              <div className="method-portrait-col">
                <div className="portrait-plate">
                  <Image
                    src="/images/dthird-profile.webp"
                    alt="D'Third Bautista"
                    fill
                    sizes="(max-width: 540px) 100vw, (max-width: 1024px) 42vw, 24vw"
                    className="portrait-image"
                  />
                  <div className="portrait-plate-tag">
                    <span className="tag-name">D&apos;Third Bautista</span>
                    <span className="tag-role">Cinematographer / Director of Photography</span>
                  </div>
                </div>

                <p className="portrait-message">
                  If you’re planning a wedding, introducing a destination, or
                  telling your brand’s story, I’d be glad to hear what you have
                  in mind. Tell me who the film is for and what you hope they’ll
                  remember. From there, we can plan a shoot that fits your
                  location, schedule, and budget.
                </p>

                <div className="about-stats-card">
                  <div>
                    <span className="stat-number">4×</span>
                    <span className="stat-label">Champion</span>
                  </div>
                  <div>
                    <span className="stat-number">PHI</span>
                    <span className="stat-label">Palawan</span>
                  </div>
                  <div>
                    <span className="stat-number">4K</span>
                    <span className="stat-label">Cinema</span>
                  </div>
                </div>
              </div>

              <div className="method-text-col">
                <span className="eyebrow-label">Approach &amp; Philosophy</span>
                <h2 id="method-heading" className="section-heading">
                  Observational Truth<br />Over Choreography
                </h2>

                <div className="method-narrative">
                  <p>
                    Before I pick up the camera, I want to know who matters to you
                    and what brought everyone to this place. On the day, I give those
                    moments room to unfold, from the vows to the conversations around
                    the table. Those are the details I look for when I make your film.
                  </p>
                </div>

                <div className="method-steps-stack">
                  {(filmmakerPhilosophy || []).map((item) => (
                    <div className="method-step-row" key={item.step}>
                      <span className="step-numeral">{item.step}</span>
                      <div className="step-body">
                        <h3 className="step-title">{item.title}</h3>
                        <p className="step-desc">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <blockquote className="method-quote">
                  <p>&ldquo;Sa bawa't litrato ay may sariling kwento.&rdquo;</p>
                  <cite>&mdash; D&apos;Third Bautista</cite>
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* ── CONTACT ───────────────────────────────────────────── */}
        <section className="contact-section" id="contact" aria-labelledby="contact-heading">
          <div className="container">
            <div className="contact-header">
              <span className="eyebrow-label">Inquiries &amp; Bookings</span>
              <h2 id="contact-heading" className="section-heading">Begin a Conversation</h2>
              <p>
                Currently scheduling wedding commissions, tourism productions, and commercial
                cinematography. Please outline your date, location, and visual scope.
              </p>
            </div>

            <InquiryForm contactEmail={contactEmail} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
