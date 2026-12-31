import { AtlasRemote } from "@/components/atlas-remote";
export const metadata = {
  title: "ATLAS · Outbreak intelligence",
  description: "Explore outbreak reporting through time, geography and source evidence with ATLAS.",
  alternates: { canonical: "/atlas/" },
  icons: { icon: "/atlas-logo.svg" },
  openGraph: { type: "website", siteName: "Tianjian Qin", images: ["/home/pictures/atlas.webp"] },
};
export default function AtlasPage() { return <AtlasRemote />; }
