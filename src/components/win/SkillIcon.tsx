import { tech, type Icon, type Tech, type TechId } from "@/content/tech";

/** Skills that are practices, not products, have no brand mark: these are drawn for this site. */
const OWN: Partial<Record<TechId, Icon>> = {
  speech: { hex: "0f6cbd", path: "M12 2a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-7 0v-6A3.5 3.5 0 0 1 12 2ZM5 10.5h2v1a5 5 0 0 0 10 0v-1h2v1a7 7 0 0 1-6 6.93V20h3v2H8v-2h3v-1.57a7 7 0 0 1-6-6.93v-1Z" },
  crawling: { hex: "0e8a6a", path: "M10.5 2a8.5 8.5 0 0 1 6.69 13.74l4.53 4.54-1.44 1.44-4.54-4.53A8.5 8.5 0 1 1 10.5 2ZM4.08 9.5h2.98c.1-1.7.5-3.2 1.1-4.28A6.51 6.51 0 0 0 4.08 9.5Zm0 2a6.51 6.51 0 0 0 4.08 4.28A11 11 0 0 1 7.06 11.5H4.08ZM9.06 9.5h2.88C11.74 6.2 10.9 4.2 10.5 4.2S9.26 6.2 9.06 9.5Zm0 2c.2 3.3 1.04 5.3 1.44 5.3s1.24-2 1.44-5.3H9.06ZM13.94 9.5h2.98a6.51 6.51 0 0 0-4.08-4.28c.6 1.08 1 2.58 1.1 4.28Zm0 2a11 11 0 0 1-1.1 4.28 6.51 6.51 0 0 0 4.08-4.28h-2.98Z" },
  offline: { hex: "7a4fd0", path: "M3.4 2 22 20.6 20.6 22l-3-3H7a5.5 5.5 0 0 1-1.5-10.8c.1-.45.25-.88.44-1.29L2 3.4 3.4 2ZM12 4a7 7 0 0 1 6.9 5.8A4.75 4.75 0 0 1 21.1 17.7L8.66 5.27A6.97 6.97 0 0 1 12 4Z" },
  evals: { hex: "c2560c", path: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm2.2 5.3 2 2 3.6-3.6-1.2-1.2-2.4 2.4-.8-.8-1.2 1.2ZM13.5 7.5v1.8H18V7.5h-4.5ZM6.2 15.3l2 2 3.6-3.6-1.2-1.2-2.4 2.4-.8-.8-1.2 1.2Zm7.3-.8v1.8H18v-1.8h-4.5Z" },
};
/** Near-black marks (Next.js, Vercel) use the text colour so they show in light and dark. */
const colour = (hex: string) => { const n = parseInt(hex, 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 45 ? "currentColor" : `#${hex}`; };

export default function SkillIcon({ id }: { id: TechId }) {
  const icon = OWN[id] ?? (tech[id] as Tech).icon;
  return icon ? <svg viewBox="0 0 24 24" width="16" height="16" fill={colour(icon.hex)} fillRule="evenodd" aria-hidden="true"><path d={icon.path} /></svg> : null;
}
