import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionPolicy, Settings } from "@/components/motion-policy";
import { NetworkBackdrop } from "@/components/network-backdrop";
import { siteOrigin } from "@/lib/site";
import "../../public/cursors.css";
import "../../public/scrollbars.css";
import "./globals.css";
import "./atlas/atlas.css";
const analyticsToken = process.env.CLOUDFLARE_WEB_ANALYTICS_TOKEN;
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "Tianjian Qin", template: "%s · Tianjian Qin" },
  authors: [{ name: "Tianjian Qin" }],
  icons: { icon: "/home/favicon.svg", apple: "/home/touch.png" },
  openGraph: { type: "website", siteName: "Tianjian Qin", images: ["/home/share.png"] },
  robots: { index: process.env.SITE_INDEXABLE === "true", follow: true },
};
/** The frame around ATLAS and Footprint. Each is a page of its own, without a menu. Home is a static document in public/. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <MotionPolicy>
            <a className="skip" href="#main">
              Skip to content
            </a>
            <NetworkBackdrop className="top-network" />
            <div className="site-shell">
              <main id="main">{children}</main>
              <footer>© 2026 Tianjian Qin</footer>
            </div>
            {process.env.NEXT_PUBLIC_SHOW_APPEARANCE !== "false" && <Settings />}
          </MotionPolicy>
        </ThemeProvider>
        {analyticsToken && (
          <script defer src="/analytics.js"
            data-token={analyticsToken}
            data-hostname={new URL(siteOrigin).hostname} />
        )}
      </body>
    </html>
  );
}
