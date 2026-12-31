export const dynamic = "force-static";
import type { MetadataRoute } from "next";
import { albums } from "@/lib/photography";
import { siteOrigin } from "@/lib/site";
const explorations = ["evolab", "hybrid-networks", "spatial-hex-lab", "hexagon-grid"];
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...explorations.map((name) => `/explorations/${name}.html`),
    "/atlas/",
    "/photography/",
    ...albums.flatMap(album => [album.href, ...album.photos.map(photo => photo.href)]),
  ].map((url) => ({ url: siteOrigin + url }));
}
