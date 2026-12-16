import type { Metadata } from "next";
import localFont from "next/font/local";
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
import ZoomOverlay from "@/components/ZoomOverlay";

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

export const metadata: Metadata = {
  title: site.name,
  description: "Vanshdeep Mishra: Computer Science (AI/ML) student who builds AI-powered products end to end. Refile, Taskr, WEST and Bolo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <Backdrop />
        <Boot />
        <SmoothScroll />
        <CanvasHost />
        <Nav />
        <div className="relative z-10">{children}</div>
        <Intro />
        <ZoomOverlay />
        <Grain />
        <Cursor />
      </body>
    </html>
  );
}
