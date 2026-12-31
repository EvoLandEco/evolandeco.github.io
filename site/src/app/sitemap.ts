export const dynamic = "force-static";
import type { MetadataRoute } from "next";
import { albums } from "@/lib/photography";
import data from "@/content-data/portfolio.json";
const explorations = ["evolab", "hybrid-networks", "spatial-hex-lab", "hexagon-grid"];
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.SITE_ORIGIN || data.profile.siteUrl;
  return [
    "/atlas",
    ...data.navigation.filter(n => !n.migrating).map((n) => n.path),
    ...data.projects.map((p) => p.primaryUrl),
    ...explorations.map((name) => `/explorations/${name}.html`),
    ...albums.flatMap(album => [album.href, ...album.photos.map(photo => photo.href)]),
  ].map((url) => ({ url: origin + url }));
}
