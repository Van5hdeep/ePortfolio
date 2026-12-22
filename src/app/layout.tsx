import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Jersey_15 } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { site } from "@/content/site";
import Boot from "@/components/Boot";
import SmoothScroll from "@/components/SmoothScroll";
import Grain from "@/components/Grain";
import Cursor from "@/components/Cursor";
import Intro from "@/components/Intro";
import Backdrop from "@/components/Backdrop";
import Nav from "@/components/Nav";
import CanvasHost from "@/components/CanvasHost";
import VersionSwitch from "@/components/VersionSwitch";
import NormalOnly from "@/components/NormalOnly";
import { Cover, ModeSync } from "@/components/Versions";
import { modeBootScript } from "@/lib/mode";

const display = localFont({
  src: "../../public/fonts/ClashDisplay-Variable.woff2",
  variable: "--font-display",
  weight: "200 700",
  display: "swap",
});

const text = localFont({
  src: [
    { path: "../../public/fonts/Satoshi-Variable.woff2", style: "normal", weight: "300 900" },
    { path: "../../public/fonts/Satoshi-VariableItalic.woff2", style: "italic", weight: "300 900" },
  ],
  variable: "--font-text",
  display: "swap",
});

// Block-world headings only (PLAN-002): not preloaded, so the normal site doesn't pay for it.
const pixel = Jersey_15({ subsets: ["latin"], weight: "400", variable: "--font-pixel", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: `${site.name}: AI and full-stack developer`,
  openGraph: { type: "website", siteName: site.name, url: "/", title: site.name, description: site.intro },
  alternates: { canonical: "./" },
  twitter: { card: "summary_large_image" },
  description: "Vanshdeep Mishra: Computer Science (AI/ML) student who builds AI-powered products end to end. Refile, Taskr, WEST and Bolo.",
};

export const viewport: Viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

/** Tells search engines whose site this is. */
const person = {
  "@context": "https://schema.org", "@type": "Person", name: site.name, url: site.url, description: site.intro,
  affiliation: { "@type": "CollegeOrUniversity", name: site.education[0].school },
  sameAs: site.socials.flatMap((s) => ("href" in s ? [s.href] : [])),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        <Script id="mode-boot" strategy="beforeInteractive">{modeBootScript}</Script>
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
        <Cover />
        <ModeSync />
        <Boot />
        {/* The normal site's own parts: not mounted in the Minecraft and Windows versions */}
        <NormalOnly>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-fg focus:px-5 focus:py-3 focus:text-bg">Skip to content</a>
          <Backdrop />
          <SmoothScroll />
          <CanvasHost />
          <Nav />
          <VersionSwitch />
          <Intro />
          <Grain />
          <Cursor />
        </NormalOnly>
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
