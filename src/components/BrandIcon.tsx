import type { CSSProperties } from "react";
import type { Icon } from "@/content/tech";

/** Brand colour to show on hover. Near-black brands (Next.js, X, Vercel…) fall back to the text colour on the dark site. */
export function hoverColor(hex: string) {
  const n = parseInt(hex, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.28 ? "var(--fg)" : `#${hex}`;
}

/** Monochrome brand mark (simple-icons path on a 24×24 grid), drawn in currentColor. */
export default function BrandIcon({ icon, className = "size-4" }: { icon: Icon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`} fill="currentColor" fillRule="evenodd">
      <path d={icon.path} />
    </svg>
  );
}

export const brandVar = (icon?: Icon) => (icon ? ({ "--brand": hoverColor(icon.hex) } as CSSProperties) : undefined);
