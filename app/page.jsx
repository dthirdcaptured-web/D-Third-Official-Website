import { siteConfig } from "../lib/site-config.js";
import HomeExperience from "./home-experience.jsx";
import { getPublishedMedia } from "../lib/portfolio-media.js";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const publishedMedia = await getPublishedMedia();

  const uploadedWorkItems = publishedMedia.filter((item) => item.section === "work");
  const uploadedDestinationItems = publishedMedia.filter((item) => item.section === "destination");

  return (
    <HomeExperience
      portfolioItems={[...uploadedWorkItems, ...siteConfig.portfolioItems]}
      destinationItems={uploadedDestinationItems}
      credentials={siteConfig.credentials}
      filmmakerPhilosophy={siteConfig.filmmakerPhilosophy}
      contactEmail={siteConfig.contactEmail}
    />
  );
}
