import { siteOrigin } from "@/lib/site";
export const dynamic = "force-static";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      ...(process.env.SITE_INDEXABLE === "true"
        ? { allow: "/" }
        : { disallow: "/" }),
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
