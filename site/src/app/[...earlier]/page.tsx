/** Addresses that lead to a section of Home or to a tool: those that the website used before, and the one in the CV. */
const moved: Record<string, string> = {
  "about": "/",
  "research": "/#research",
  "research/evolutionary-inference": "/#evonn",
  "research/netforge": "/#netforge",
  "research/herdlink": "/#herdlink",
  "research/one-health": "/#mosaic",
  "publications": "/#publications",
  "software": "/#tools",
  "explorations": "/#explorations",
  "blog/explore/evolab": "/explorations/evolab.html",
  "blog/explore/hybrid-networks": "/explorations/hybrid-networks.html",
  "blog/explore/spatial-hex-lab": "/explorations/spatial-hex-lab.html",
  "blog/explore/hexagon-grid": "/explorations/hexagon-grid.html",
};
type Props = { params: Promise<{ earlier: string[] }> };
const target = async ({ params }: Props) => moved[(await params).earlier.join("/")];
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(moved).map(path => ({ earlier: path.split("/") }));
}
export async function generateMetadata(props: Props) {
  return { alternates: { canonical: (await target(props)).split("#")[0] } };
}
export default async function Moved(props: Props) {
  const to = await target(props);
  return <><meta httpEquiv="refresh" content={`0;url=${to}`} /><p><a href={to}>This page has moved</a></p></>;
}
