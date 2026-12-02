import LegalPage from "../legal-page.jsx";
import { createPageMetadata, siteConfig } from "../../lib/site-config.js";

const description = "Learn what information D’THIRD does and does not collect through this website.";

export const metadata = createPageMetadata({
  title: "Privacy Policy",
  description,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Your privacy"
      title="Privacy policy"
      lastUpdated="2026-11-22"
      introduction="D’THIRD does not use this site to track visitors. If you submit the project inquiry form, we receive and store the information you provide so we can respond and manage your request."
      sections={[
        {
          title: "When you contact us",
          content: <p>When you submit the project inquiry form, your name, email address, selected project type, estimated date and location, and project description are sent to D’THIRD and recorded in the studio booking system, which uses Supabase. We process these details to respond to your inquiry and, when requested, to take steps before entering a service agreement. If you book a project, we use relevant details to manage that engagement. When a booking is marked confirmed, the studio may use Google Gmail to send a confirmation containing relevant booking details to the email address you provided. Submitting the form is a booking request, not a confirmed reservation; we will follow up to discuss availability and details.</p>,
        },
        {
          title: "Website and hosting data",
          content: <p>This site does not use analytics, advertising pixels, or visitor profiling. The service limits repeated requests. A blocked request generates a security log with its time, route, limit, retry interval, request ID, and a keyed hash of the client or owner identifier. Depending on the deployment, Vercel or Cloudflare may process technical request information, such as IP address and request or device details, to deliver, maintain, and protect the website. D’THIRD does not use this hosting data to build visitor profiles. See <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel’s Privacy Notice</a> and <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare’s Privacy Policy</a> for information about their processing.</p>,
        },
        {
          title: "How we handle inquiry messages",
          content: <p>We use messages to reply and, where relevant, to manage a potential or agreed project. We do not sell or rent inquiry information or use it for advertising. Messages are kept as needed to handle the inquiry and related business records, then deleted when no longer needed, subject to any legal obligations.</p>,
        },
        {
          title: "Your privacy rights",
          content: <p>Where applicable, you may ask whether your personal information is being processed, request access or correction, object to processing, request deletion or blocking when the law allows, request a portable copy, or lodge a complaint with the <a href="https://privacy.gov.ph" target="_blank" rel="noopener noreferrer">National Privacy Commission</a>. To make a request, contact D’Third Bautista using {siteConfig.contactEmail ? <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a> : <a href="/#contact">the project inquiry section</a>}.</p>,
        },
        {
          title: "External links",
          content: <p>If you follow a link to Instagram, Facebook, Messenger, WhatsApp, Viber, or another outside service, that provider may collect information under its own privacy policy. If you choose to play a portfolio film, its YouTube, Vimeo, or Google Drive player is loaded only after you press “Watch film”; that provider may then process technical information such as your IP address, device or browser details, and cookies under its own privacy policy. D’THIRD does not control the data practices of those services.</p>,
        },
        {
          title: "Questions or requests",
          content: <p>For a privacy question or a request about an inquiry you sent, contact D’THIRD at {siteConfig.contactEmail ? <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a> : <a href="/#contact">the project inquiry section</a>}.</p>,
        },
      ]}
    />
  );
}
