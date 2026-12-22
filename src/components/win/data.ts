import { site } from "@/content/site";
import { projects as all } from "@/content/projects";

/** Everything the desktop shows, taken from site.ts and projects.ts. */
export const projects = [...all].sort((a, b) => a.order - b.order);
export const certs = site.achievements.flatMap((a) => a.certificates.map((c) => ({ src: c.src, title: `${c.title}, ${a.title}`, caption: c.caption, line: a.line })));
export const shortLine = (s: string) => {
  const first = s.split(". ")[0];
  return first.length < 40 ? s : first.replace(/\.$/, "") + ".";
};

export type AppId = "projects" | "certs" | "education" | "resume" | "about" | "contact" | "experience" | "credits";
export const APPS: Record<AppId, { name: string; icon: string; w: number; h: number }> = {
  projects: { name: "Projects", icon: "/win/i-projects.svg", w: 960, h: 640 },
  certs: { name: "Certifications", icon: "/win/i-certs.svg", w: 820, h: 660 },
  education: { name: "Education", icon: "/win/i-education.svg", w: 700, h: 440 },
  resume: { name: "Resume", icon: "/win/i-resume.svg", w: 760, h: 700 },
  about: { name: "About me", icon: "/win/i-about.svg", w: 720, h: 640 },
  contact: { name: "Contact", icon: "/win/i-contact.svg", w: 760, h: 480 },
  experience: { name: "Experience", icon: "/win/i-experience.svg", w: 520, h: 360 },
  credits: { name: "Music", icon: "/win/i-music.svg", w: 640, h: 600 },
};
/** On the desktop and taskbar, in this order. */
export const PINNED: AppId[] = ["projects", "certs", "education", "resume", "about", "contact"];
/** Links like /#work from a project page open the matching app. */
export const HASH_APP: Record<string, AppId> = { "#work": "projects", "#about": "about", "#education": "education", "#achievements": "certs", "#contact": "contact", "#experience": "experience" };

/** Snap zones as [left, top, width, height] fractions of the desktop. */
export type Zone = readonly [number, number, number, number];
const T = 1 / 3;
export const LAYOUTS: Zone[][] = [
  [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]],
  [[0, 0, 0.6, 1], [0.6, 0, 0.4, 1]],
  [[0, 0, T, 1], [T, 0, T, 1], [2 * T, 0, T, 1]],
  [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
  [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
  [[0, 0, 0.25, 1], [0.25, 0, 0.5, 1], [0.75, 0, 0.25, 1]],
];
