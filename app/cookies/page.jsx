import LegalPage from "../legal-page.jsx";
import { createPageMetadata } from "../../lib/site-config.js";

const description = "D’THIRD’s cookie policy explains the site’s limited use of browser storage and third-party links.";

export const metadata = createPageMetadata({
  title: "Cookie Policy",
  description,
  path: "/cookies",
});

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Cookies and browser storage"
      title="Cookie policy"
      lastUpdated="2026-11-22"
      introduction="D’THIRD does not use cookies or similar browser storage to track visitors, serve ads, or measure analytics on this website."
      sections={[
        {
          title: "Cookies on this site",
          content: <p>The site does not set or read cookies for analytics, advertising, or visitor profiling, and the inquiry form does not save submitted details in cookies, local storage, or session storage. When you submit the form, the details are sent to the site’s server and recorded in the studio booking system. The private Studio Portal uses a first-party, HttpOnly session cookie with SameSite=Strict and Secure in production. Password sign-in starts a ten-minute authenticator challenge. Verification replaces that cookie with an owner session lasting up to eight hours. Signing out revokes the session.</p>,
        },
        {
          title: "Hosting and browser caching",
          content: <p>Depending on the deployment, Vercel or Cloudflare may process technical request data to operate and protect this website. A browser may also cache site files to make repeat visits faster; browser caching is separate from a cookie used to track you. See <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel’s Privacy Notice</a> and <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare’s Privacy Policy</a> for information about their processing.</p>,
        },
        {
          title: "Third-party services",
          content: <p>When you choose to open an external social or messaging link, that service may use its own cookies or similar technologies. Portfolio video players from YouTube, Vimeo, or Google Drive are loaded only after you press “Watch film”; after that, the video provider may use cookies or similar technologies under its own policies. These services are not loaded by the page before you choose to play a film. Their practices are governed by their own privacy and cookie policies.</p>,
        },
        {
          title: "Changes to this policy",
          content: <p>If the site’s use of cookies or similar technologies changes, this page will be updated to explain the change. The date above shows when it was last revised.</p>,
        },
      ]}
    />
  );
}
