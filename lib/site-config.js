const deploymentHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || (deploymentHost ? `https://${deploymentHost}` : "");

function normalizeSiteUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value);
    if (url.username || url.password) return "";
    if (url.protocol === "https:") return url.origin;
    return process.env.NODE_ENV !== "production" && url.protocol === "http:" ? url.origin : "";
  } catch {
    return "";
  }
}

function normalizeEmail(value) {
  if (!value || typeof value !== "string") return "dthird.capture@gmail.com";
  const cleaned = value.replace(/^['"]|['"]$/g, "").trim();
  return cleaned.includes("@") ? cleaned : "dthird.capture@gmail.com";
}

export const siteConfig = {
  siteUrl: normalizeSiteUrl(configuredSiteUrl),
  isPreviewDeployment: process.env.VERCEL_ENV === "preview",
  name: "D’Third Bautista",
  personName: "D’Third Bautista",
  description: "D’Third Bautista is an independent cinematographer and filmmaker based in Palawan, Philippines, documenting weddings and destination films.",
  contactEmail: normalizeEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  location: "Palawan, Philippines",
  tagline: "Wedding and Tourism Cinematography",
  motto: "Bawat litrato, may kanya-kanyang storya.",
  mottoEnglish: "Every frame carries its own narrative.",
  footerLinks: {
    instagram: "https://www.instagram.com/d__third/",
    facebook: "https://www.facebook.com/thirdori",
    messenger: "https://www.facebook.com/messages/t/103434998607469",
    viber: "",
    whatsapp: "",
  },
  portfolioItems: [
    {
      id: "wedding-in-full-bloom",
      title: "A Day in Full Bloom",
      category: "Wedding Film & Photography",
      year: "2025",
      location: "Palawan, Philippines",
      format: "4K Digital Cinema • 10 Photographs",
      summary: "An intimate ceremony in northern Palawan, documented with natural light, quiet pacing, and archival photographic coverage.",
      image: "/images/wedding/wedding-09912.webp",
      alt: "The couple seated beneath a natural floral canopy during the ceremony.",
      videoUrl: "",
      photoCount: 10,
      gallery: [
        { image: "/images/wedding/wedding-09885.webp", alt: "Wedding guests seated under the open garden canopy." },
        { image: "/images/wedding/wedding-09892.webp", alt: "The ceremony arch before the vows." },
        { image: "/images/wedding/wedding-09894.webp", alt: "The couple exchanging vows beneath the floral canopy." },
        { image: "/images/wedding/wedding-09913.webp", alt: "Detail of the ring exchange during the ceremony." },
        { image: "/images/wedding/wedding-09931.webp", alt: "Guests observing the vows." },
        { image: "/images/wedding/wedding-09945.webp", alt: "Family members gathered during the service." },
        { image: "/images/wedding/wedding-09947.webp", alt: "Wide view of the garden pavilion and attendees." },
        { image: "/images/wedding/wedding-09985.webp", alt: "The couple with their officiant at the close of vows." },
        { image: "/images/wedding/wedding-09999.webp", alt: "Portrait of the newlyweds beneath the canopy." },
      ],
    },
    {
      id: "mutya-usu-tourism",
      title: "Mutya USU Tourism Video",
      category: "Tourism Video",
      year: "2026",
      location: "Palawan, Philippines",
      format: "4K Cinema • Drone Aerials",
      recognition: "Baragatan Festival Champion",
      summary: "Official tourism production for Mutya ng Palawan 2026, pairing underwater cinematography with Palawan's coastal landscapes.",
      image: "/images/mutya-usu-tourism-video.webp",
      alt: "Mutya ng Palawan 2026 production still with underwater diver and coastal horizon.",
      videoUrl: "https://drive.google.com/file/d/1PQ7nl_hbOSJerIUpLZZkK0HJ-owT_v4L/view",
    },
  ],
  credentials: [
    {
      title: "First Place, Tourism Video Competition",
      issuer: "Baragatan Festival",
      year: "2026",
      category: "Provincial Competition",
      notes: "Awarded for the official tourism film highlighting the natural and cultural heritage of Palawan.",
    },
    {
      title: "Best in Production / Tourism Video",
      issuer: "Miss Multicultural International",
      year: "2026",
      category: "Production Excellence",
      notes: "Conferred for technical direction, cinematography, and post-production craft.",
    },
    {
      title: "Best in Tourism Video",
      issuer: "Malagnang Festival",
      year: "2026",
      category: "Festival Category",
      notes: "Recognized for documenting regional festival traditions and coastal culture.",
    },
    {
      title: "First Place, Tourism Video Competition",
      issuer: "Municipality of Busuanga",
      year: "2025",
      category: "Municipal Award",
      notes: "Conferred for documentation of Busuanga eco-tourism destinations.",
    },
  ],
  filmmakerPhilosophy: [
    {
      step: "I",
      title: "Pre-Production & Context",
      body: "Every project begins with quiet conversation. Understanding the rhythm of a couple's history or the cultural significance of a destination sets the visual tone before equipment is assembled.",
    },
    {
      step: "II",
      title: "Observational Filming",
      body: "In the field, the approach is restrained and documentary. Using compact cine cameras and natural illumination, scenes are recorded as they happen rather than directed through artificial choreography.",
    },
    {
      step: "III",
      title: "Editing & Sound Assembly",
      body: "Post-production focuses on natural pacing, calibrated color grading that respects tropical skin tones and island water, and realistic multi-track sound design.",
    },
  ],
};

export function createPageMetadata({ title, description, path = "/" }) {
  const pageTitle = typeof title === "string" ? `${title} — D’THIRD` : title?.default || "D’THIRD — Cinematographer & Filmmaker";
  const pageUrl = siteConfig.siteUrl ? `${siteConfig.siteUrl}${path}` : "";
  const socialImage = siteConfig.siteUrl ? `${siteConfig.siteUrl}/images/dthird-social.webp` : "";

  return {
    ...(siteConfig.siteUrl ? { metadataBase: new URL(siteConfig.siteUrl) } : {}),
    title,
    description,
    ...(siteConfig.siteUrl ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      siteName: "D’THIRD BAUTISTA",
      title: pageTitle,
      description,
      ...(pageUrl ? { url: pageUrl } : {}),
      ...(socialImage ? {
        images: [{
          url: socialImage,
          width: 1200,
          height: 630,
          alt: "D’Third Bautista, Cinematographer",
        }],
      } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      ...(socialImage ? { images: [socialImage] } : {}),
    },
  };
}
