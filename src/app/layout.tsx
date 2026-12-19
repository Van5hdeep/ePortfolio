import type { Metadata } from "next";
import localFont from "next/font/local";
import { Caveat, Google_Sans_Flex, Pixelify_Sans } from "next/font/google";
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
import ModeSwitch from "@/components/ModeSwitch";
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

// Minecraft mode uses Google's own typeface (open source on Google Fonts as Google Sans Flex).
const gsans = Google_Sans_Flex({ subsets: ["latin"], weight: "variable", variable: "--font-gsans", preload: false });

// Minecraft-mode handwriting (notes, captions).
const hand = Caveat({ subsets: ["latin"], weight: "variable", variable: "--font-hand", preload: false });

// Block-world headings only (PLAN-002): not preloaded, so the normal site doesn't pay for it.
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-pixel", preload: false });

export const metadata: Metadata = {
  title: site.name,
  description: "Vanshdeep Mishra: Computer Science (AI/ML) student who builds AI-powered products end to end. Refile, Taskr, WEST and Bolo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${pixel.variable} ${gsans.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <Script id="mode-boot" strategy="beforeInteractive">{modeBootScript}</Script>
      </head>
      <body>
        <Backdrop />
        <Boot />
        <SmoothScroll />
        <CanvasHost />
        <Nav />
        <ModeSwitch />
        <div className="relative z-10">{children}</div>
        <Intro />
        <Grain />
        <Cursor />
      </body>
    </html>
  );
}
