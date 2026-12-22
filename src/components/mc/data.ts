import { projects as all } from "@/content/projects";
import { mailIcon, site } from "@/content/site";
import { tech, type Icon, type Tech } from "@/content/tech";
import type { PixelArt } from "@/components/PixelIcon";
import type { Pic } from "./engine/engine";

/** Everything the world shows, taken from site.ts and projects.ts. */
export const projects = [...all].sort((a, b) => a.order - b.order);
export const certs = site.achievements.flatMap((a) => a.certificates.map((c) => ({ ...c, event: a.title })));
export const cv = site.resumes.find((r) => r.primary) ?? site.resumes[0];
export type Contact = { label: string; icon: Icon; href?: string; copy?: string; show: string };
export const contacts: Contact[] = [
  { label: "Email", icon: mailIcon, href: `mailto:${site.email}`, show: site.email },
  ...site.socials.map((s) => ("href" in s ? { label: s.label, icon: s.icon, href: s.href, show: s.href.replace(/^https:\/\/(www\.)?|\/$/g, "") } : { label: s.label, icon: s.icon, copy: s.copy, show: s.copy })),
];
export const techOf = (id: keyof typeof tech): Tech => tech[id];

/** The nine places. `hash` keeps links such as /#work working. */
export const PLACES = [
  { name: "Overworld", title: site.name, hash: "top" }, { name: "Cave gallery", title: "Projects", hash: "work" }, { name: "Workshop", title: "Experience", hash: "experience" },
  { name: "Great wall", title: "About me", hash: "about" }, { name: "Map room", title: "Education", hash: "education" }, { name: "Achievements hall", title: "Achievements", hash: "achievements" },
  { name: "Village house", title: "Resume", hash: "resume" }, { name: "Giant tree", title: "Contact", hash: "contact" }, { name: "Campfire", title: site.footerLine, hash: "end" },
];
/** Original 8×8 pixel icons, one per place. */
export const ICONS: PixelArt[] = [
  { rows: ["....yy..", "...yyyy.", "....yy..", "........", "..gg....", ".gGGg.gg", "gGGGGgGG", "dddddddd"], palette: { y: "#ffd25a", g: "#6cc04a", G: "#4c9a36", d: "#8a5a34" } },
  { rows: ["........", "..cccc..", ".cCccCc.", "cCccccCc", ".cccccc.", "..cccc..", "...cc...", "........"], palette: { c: "#5ee7e0", C: "#c9fffb" } },
  { rows: ["wwwwwwww", "wbwbbwbw", "wwwwwwww", "dddddddd", "dssddssd", "dssddssd", "dddddddd", "dddddddd"], palette: { w: "#c0935a", b: "#6f4a26", d: "#a77d4a", s: "#8f9296" } },
  { rows: ["ssssssss", "sbbsbbbs", "ssssssss", "bbsbbbsb", "ssssssss", "sbbsbbbs", "ssssssss", "bbsbbbsb"], palette: { s: "#5d6066", b: "#a4a8ae" } },
  { rows: ["pppppppp", "pggpppbp", "pgggpbbp", "ppgpprbp", "pbpppppp", "pbbpggpp", "pppppggp", "pppppppp"], palette: { p: "#e6d6a8", g: "#7aa84a", b: "#5b8fd0", r: "#d8352c" } },
  { rows: ["yyyyyyyy", "yYyyyyYy", ".yyyyyy.", "..yyyy..", "...yy...", "...yy...", "..yyyy..", ".dddddd."], palette: { y: "#ffcf3a", Y: "#fff2a8", d: "#7a5a2a" } },
  { rows: [".rrrrrr.", "rwwwwwwr", "rwkkkkwr", "rwwwwwwr", "rwkkkwwr", "rwwwwwwr", "rwkkkkwr", ".rrrrrr."], palette: { r: "#8a4a2a", w: "#f3ead2", k: "#8d8468" } },
  { rows: ["..gggg..", ".gGgggg.", "gggpggGg", "ggggggpg", ".gGgggg.", "...bb...", "...bb...", "..bbbb.."], palette: { g: "#579a3b", G: "#7aba4f", p: "#f2a9c4", b: "#6b5030" } },
  { rows: ["...r....", "..rr.r..", ".rrorr..", ".roooor.", ".rooyor.", "..oyyo..", "bb.yy.bb", ".bbbbbb."], palette: { r: "#e8622a", o: "#ffa62e", y: "#fff0a0", b: "#6b5030" } },
];

/* ---- pictures in the world ---- */
type C = CanvasRenderingContext2D;
let family = "monospace";
const font = (c: C, px: number) => { c.font = `${Math.round(px)}px ${family}`; };
/** Draws one line, shrunk to fit. */
function line(c: C, t: string, x: number, y: number, px: number, max: number, colour: string, align: CanvasTextAlign = "center") {
  px *= 1.3; font(c, px); const w = c.measureText(t).width; if (w > max) font(c, (px * max) / w);
  c.fillStyle = colour; c.textAlign = align; c.textBaseline = "middle"; c.fillText(t, x, y);
}
function wood(c: C, w: number, h: number, a = "#a77d4a", b = "#8f6a3c") {
  c.fillStyle = a; c.fillRect(0, 0, w, h);
  const p = h / Math.max(2, Math.round(h / 34)); c.fillStyle = b;
  for (let y = p; y < h - 2; y += p) c.fillRect(0, y - 2, w, 3);
  c.strokeStyle = "#4a3018"; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
}
const icon = (c: C, i: Icon, x: number, y: number, s: number, colour: string) => { c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.fillStyle = colour; c.fill(new Path2D(i.path)); c.restore(); };
/** Brand colour, or white where the brand is too dark to see. */
export const iconColour = (i: Icon) => { const n = parseInt(i.hex, 16), l = 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); return l < 70 ? "#f2f2f2" : `#${i.hex}`; };

export function buildPics(fam: string): Pic[] {
  family = fam || "monospace";
  const pics: Pic[] = [], frame = "#4a3018";
  // 1 projects on the cave wall
  projects.slice(0, 4).forEach((p, i) => {
    const z = i % 2 ? 162 : 168, y = i < 2 ? 20.6 : 16.55;
    pics.push({ id: `project:${p.slug}`, label: `Open ${p.title}`, at: [36, y, z], facing: 0, w: 3, h: 3, src: p.logo, back: "#d9b27c", glow: 0.85, frame });
    pics.push({ id: `project:${p.slug}`, at: [36.02, y - 1.98, z], facing: 0, w: 3, h: 0.62, glow: 0.6, draw: (c, w, h) => { wood(c, w, h); line(c, p.title, w / 2, h / 2 + 2, h * 0.62, w * 0.86, "#fff4dc"); } });
  });
  // 2 experience
  pics.push({ id: "place:2", label: "Experience", at: [67, 18, 124.9], facing: 1, w: 5.4, h: 2.4, draw: (c, w, h) => { wood(c, w, h); line(c, "Experience", w / 2, h * 0.32, h * 0.2, w * 0.8, "#fff4dc"); line(c, site.experience[0]?.role ?? "Coming Soon", w / 2, h * 0.63, h * 0.3, w * 0.86, "#ffd25a"); } });
  // 3 about and skills on the great wall
  pics.push({ id: "place:3", at: [36, 22, 105.5], facing: 0, w: 12, h: 1.8, draw: (c, w, h) => { wood(c, w, h); line(c, site.aboutHeading, w / 2, h / 2 + 3, h * 0.55, w * 0.9, "#fff4dc"); } });
  pics.push({ id: "place:3", label: "Read about me", at: [36, 18, 105.5], facing: 0, w: 12, h: 4.9, res: 88, draw: (c, w, h) => {
    const cols = 8, rows = Math.ceil(site.skills.length / cols), cw = w / cols, ch = h / rows;
    c.fillStyle = "#6b4728"; c.fillRect(0, 0, w, h);
    site.skills.forEach((id, i) => {
      const t = tech[id] as Tech, x = (i % cols) * cw, y = Math.floor(i / cols) * ch, k = 7;
      c.fillStyle = "#2a2f38"; c.fillRect(x + k, y + k, cw - k * 2, ch - k * 2); c.fillStyle = "#3a414d"; c.fillRect(x + k, y + k, cw - k * 2, 5);
      if (t.icon) icon(c, t.icon, x + cw / 2 - ch * 0.2, y + ch * 0.15, ch * 0.4, iconColour(t.icon));
      line(c, t.label.split(" (")[0], x + cw / 2, t.icon ? y + ch * 0.76 : y + ch / 2, ch * 0.16, cw * 0.82, "#f2ead8");
    });
  } });
  // 4 education map
  pics.push({ id: "place:4", label: "Read about my education", at: [58, 19.6, 79.5], facing: 1, w: 8.2, h: 4.4, frame, draw: (c, w, h) => {
    const s = 12;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const v = Math.sin(x * 0.011 + 1) * Math.cos(y * 0.017) + Math.sin((x + y) * 0.021) * 0.5, n = ((x * 7 + y * 13) % 5) * 3; c.fillStyle = v > 0.5 ? `rgb(${128 + n},${164 + n},${88 + n})` : v > -0.45 ? `rgb(${224 + n},${206 + n},${156 + n})` : `rgb(${112 + n},${158 + n},${200 + n})`; c.fillRect(x, y, s, s); }
    const ed = [...site.education].reverse(), at = ed.map((_, i) => [w * (0.2 + 0.6 * (i / Math.max(1, ed.length - 1))), h * (i % 2 ? 0.36 : 0.52)]);
    c.fillStyle = "#6b4728"; at.slice(1).forEach(([x, y], i) => { const [a, b] = at[i]; for (let k = 1; k < 12; k++) c.fillRect(a + ((x - a) * k) / 12 - 5, b + ((y - b) * k) / 12 - 5, 10, 10); });
    ed.forEach((e, i) => {
      const [x, y] = at[i]; c.fillStyle = "#1c1512"; c.fillRect(x - 5, y - 4, 10, 26); c.fillStyle = "#d8352c"; c.fillRect(x - 17, y - 36, 34, 34); c.fillStyle = "#ff9a8a"; c.fillRect(x - 10, y - 29, 10, 10);
      c.fillStyle = "rgba(28,21,14,.86)"; c.fillRect(x - w * 0.145, y + 32, w * 0.29, h * 0.23);
      line(c, e.course.split(" (")[0].replace("Computer Science & Engineering", "Computer Science"), x, y + 32 + h * 0.075, h * 0.07, w * 0.27, "#ffffff"); line(c, e.years, x, y + 32 + h * 0.165, h * 0.065, w * 0.27, "#ffd25a");
    });
  } });
  // 5 certificates
  certs.forEach((k, i) => pics.push({ id: `cert:${i}`, label: `Open: ${k.title}`, at: [39, 18.2, 69.3 - i * 3.35], facing: 0, w: 3, h: 2.12, src: k.src, frame: "#8a6a1e" }));
  pics.push({ id: "place:5", at: [39, 20.6, 65.95], facing: 0, w: 8.6, h: 1.2, draw: (c, w, h) => { wood(c, w, h, "#7a5230", "#694526"); line(c, site.achievements.map((a) => a.result).join("  ·  "), w / 2, h / 2 + 3, h * 0.48, w * 0.92, "#ffd25a"); } });
  // 6 resume: on the wall, and the open book on the lectern
  pics.push({ id: "cv", label: "Open the CV", at: [68, 17.4, 48.5], facing: 1, w: 2.3, h: 3.25, src: "/resume/cv-1.webp", frame });
  pics.push({ id: "cv", label: "Read the CV", at: [64.5, 15, 48.5], facing: 2, w: 0.94, h: 0.72, res: 220, draw: (c, w, h) => { c.fillStyle = "#8a4a2a"; c.fillRect(0, 0, w, h); c.fillStyle = "#f5eedb"; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = "#c9bd9c"; c.fillRect(w / 2 - 3, 8, 6, h - 16); c.fillStyle = "#8d8468"; for (let i = 0; i < 7; i++) { c.fillRect(20, 24 + i * 17, w / 2 - 38 - (i % 3) * 9, 5); c.fillRect(w / 2 + 16, 24 + i * 17, w / 2 - 40 - ((i + 1) % 3) * 9, 5); } } });
  // 7 contact: a sign at eye level on the trunk, and the links hanging from the tree
  pics.push({ id: "contact", label: "Open the contact links", at: [35.05, 15.35, 34.5], facing: 0, w: 2.9, h: 1.2, res: 128, glow: 0.25, draw: (c, w, h) => { wood(c, w, h); line(c, "Contact", w / 2, h * 0.4, h * 0.42, w * 0.86, "#fff4dc"); line(c, "Click the tree", w / 2, h * 0.74, h * 0.19, w * 0.8, "#ffd25a"); } });
  contacts.slice(0, 8).forEach((k, i) => pics.push({ id: `link:${i}`, label: k.copy ? `Copy ${k.label} name` : `Open ${k.label}`, at: [37.6, i < 4 ? 25 : 22.4, [41.5, 36.5, 31.5, 26.5][i % 4]], facing: 0, w: 4.4, h: 1.7, draw: (c, w, h) => { wood(c, w, h); icon(c, k.icon, h * 0.24, h * 0.24, h * 0.52, iconColour(k.icon)); line(c, k.label, h * 0.95 + (w - h * 1.15) / 2, h / 2 + 3, h * 0.42, w - h * 1.25, "#fff4dc"); } }));
  return pics;
}
/** Blocks you can use, by position. */
export const USES: Record<string, { id: string; label: string }> = {
  "67,14,48": { id: "dl", label: "Download the CV" }, "64,14,48": { id: "cv", label: "Read the CV" },
  "57,14,74": { id: "music", label: "Play music" }, "53,14,19": { id: "music", label: "Play music" },
};

export const ADVANCEMENTS = [
  { id: "walk", title: "First steps", text: "Walk to your first place", icon: 0 },
  { id: "all", title: "Seen it all", text: "Visit all nine places", icon: 4 },
  { id: "explore", title: "Off the path", text: "Explore on your own", icon: 3 },
  { id: "mine", title: "Hands dirty", text: "Break a block in the Overworld", icon: 2 },
  { id: "diamond", title: "Shiny", text: "Mine a diamond ore", icon: 1 },
  { id: "project", title: "Curious", text: "Open a project", icon: 1 },
  { id: "cv", title: "Bookworm", text: "Open the CV", icon: 6 },
  { id: "music", title: "Quiet evening", text: "Play a record", icon: 8 },
];
