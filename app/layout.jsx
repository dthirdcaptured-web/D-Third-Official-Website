import "./globals.css";
import { createPageMetadata, siteConfig } from "../lib/site-config.js";
import NetworkStatus from "./network-status.jsx";
import ContactBubble from "./messenger-bubble.jsx";

const pageMetadata = createPageMetadata({
  title: {
    default: "D’THIRD BAUTISTA | Award-Winning Filipino Videographer",
    template: "%s | D’THIRD BAUTISTA",
  },
  description: "D’THIRD BAUTISTA is an award-winning Filipino videographer and filmmaker specializing in heirloom wedding stories and cinematic tourism films in Palawan, Philippines. Bawat litrato, may kanya-kanyang storya.",
});

const personId = siteConfig.siteUrl ? `${siteConfig.siteUrl}/#person` : undefined;
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    ...(siteConfig.siteUrl ? [{
      "@type": "WebSite",
      "@id": `${siteConfig.siteUrl}/#website`,
      name: "D’THIRD BAUTISTA",
      url: siteConfig.siteUrl,
      description: pageMetadata.description,
      ...(personId ? { publisher: { "@id": personId } } : {}),
    }] : []),
    {
      "@type": "Person",
      ...(personId ? { "@id": personId } : {}),
      name: siteConfig.personName,
      alternateName: "D’THIRD",
      jobTitle: "Award-Winning Videographer & Director of Photography",
      description: pageMetadata.description,
      nationality: "Filipino",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Palawan",
        addressCountry: "Philippines",
      },
      ...(siteConfig.siteUrl ? {
        url: siteConfig.siteUrl,
        image: `${siteConfig.siteUrl}/images/dthird-profile.webp`,
      } : {}),
      sameAs: [siteConfig.footerLinks.instagram, siteConfig.footerLinks.facebook].filter(Boolean),
    },
  ],
};

const safeStructuredData = JSON.stringify(structuredData).replace(/</g, "\\u003c");

export const metadata = {
  ...pageMetadata,
  applicationName: "D’THIRD",
  manifest: "/manifest.webmanifest",
  robots: {
    index: !siteConfig.isPreviewDeployment,
    follow: !siteConfig.isPreviewDeployment,
    googleBot: {
      index: !siteConfig.isPreviewDeployment,
      follow: !siteConfig.isPreviewDeployment,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <NetworkStatus />
        {children}
        <ContactBubble />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeStructuredData }}
        />
      </body>
    </html>
  );
}
