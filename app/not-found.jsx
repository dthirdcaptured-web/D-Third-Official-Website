import Link from "next/link";
import { SiteFooter, SiteHeader } from "./site-chrome.jsx";

export const metadata = {
  title: "Page Not Found | D’THIRD BAUTISTA",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="portfolio-wrapper">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader currentPage="not-found" />
      <main className="not-found-page section-wrap" id="main">
        <div className="section-container">
          <p className="eyebrow">404 Error</p>
          <h1>This frame could not be found.</h1>
          <p className="section-lede">The page address may have changed, or the film you are seeking may not exist.</p>
          <div style={{ marginTop: "32px" }}>
            <Link className="btn-primary-hero" href="/">
              <span>Return to Portfolio Home</span>
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
