import { siDiscord, siGithub, siInstagram, siReddit, siX } from "simple-icons";
import nameScriptsJson from "./name-scripts.json";
import type { Icon, TechId } from "./tech";

export type NameScript = { id: string; label: string; text: string; font: null | { google: string; file: string; family: string }; rtl?: boolean };

// LinkedIn is not in simple-icons, so its mark is drawn here (24×24 grid, same as simple-icons).
const linkedin: Icon = {
  hex: "0A66C2",
  path: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
};
export const mailIcon: Icon = {
  hex: "9FD8FF",
  path: "M3.5 4h17A1.5 1.5 0 0 1 22 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-13A1.5 1.5 0 0 1 3.5 4zM4 6.56V18h16V6.56l-8 5.6zM5.3 6 12 10.7 18.7 6z",
};

export type Social =
  | { label: string; icon: Icon; href: string }
  | { label: string; icon: Icon; copy: string };

export const site = {
  name: "Vanshdeep Mishra",
  monogram: "VM",
  // The hero pixel name cycles through these (edit src/content/name-scripts.json; double-check spellings with native speakers).
  nameScripts: nameScriptsJson as NameScript[],
  tagline: "Builder.Innovator",
  email: "vanshdeepm2023@gmail.com",
  footerLine: "Let's build something",
  socials: [
    { label: "GitHub", icon: siGithub, href: "https://github.com/Van5hdeep" },
    { label: "LinkedIn", icon: linkedin, href: "https://www.linkedin.com/in/vanshdeep-mishra-218558369/" },
    { label: "Instagram", icon: siInstagram, href: "https://www.instagram.com/van5hd33p/" },
    { label: "X", icon: siX, href: "https://x.com/van5hd33p" },
    { label: "Reddit", icon: siReddit, href: "https://www.reddit.com/user/vanshd33p/" },
    // Discord profile links need the numeric user ID; until then the button copies the username.
    { label: "Discord", icon: siDiscord, copy: "vaxx.m" },
  ] as Social[],
  // Empty on purpose: the Experience section shows "Coming Soon" until entries are added.
  experience: [] as { company: string; role: string; years: string; line: string }[],
  aboutHeading: "Hi, I'm Vanshdeep",
  about: [
    "I'm a second-year Computer Science student at Polaris School of Technology, specialising in AI and machine learning. I like building things, and most of what I know about AI and software I learned by trying to ship a real product with it.",
    "I usually start from a specific problem, like an ASHA worker writing the same visit twice or a resume that has to be rewritten for every job, and keep building until it works. I do the whole thing myself: the interface, the backend and database, the AI parts and the deployment. One of those projects, Bolo, reached the finals of India Runs on Voice, a hackathon by Scaler and Wispr Flow.",
  ],
  skills: [
    "typescript", "javascript", "python", "react", "nextjs", "node", "express", "tailwind",
    "supabase", "firebase", "postgres", "llmapis", "pytorch", "docker", "git", "vercel",
    "workers", "vitest", "gsap", "threejs", "speech", "crawling", "offline", "evals",
  ] as TechId[],
  education: [
    {
      school: "Polaris School of Technology",
      course: "Computer Science & Engineering (AI/ML)",
      years: "2025 – 2029",
      result: "Year 2, Semester 3 (ongoing)",
    },
    {
      school: "Kothari International School, Sector 50, Noida",
      course: "Class XII",
      years: "2024",
      result: "72%",
    },
    {
      school: "Kothari International School, Sector 50, Noida",
      course: "Class X (Matriculation)",
      years: "2022",
      result: "89%",
      map: "https://www.google.com/maps/search/?api=1&query=Kothari+International+School,+Sector+50,+Noida",
    },
  ] as { school: string; course: string; years: string; result: string; map?: string }[],
  achievements: [
    {
      title: "India Runs on Voice",
      org: "Scaler × Wispr Flow",
      result: "Finalist",
      line: "Reached the finals with Bolo, one of 500 picked from 100,000+ applications.",
      certificates: [],
      note: "Certificate coming soon",
      project: "bolo",
    },
    {
      title: "Diplomathon Global (MUN)",
      org: "Model United Nations",
      result: "Runner-up",
      line: "Took part twice and finished runner-up once. In 2020 I also completed the Diplomat Club training module before the World Edition.",
      certificates: [
        { src: "/certificates/diplomathon-2020-participation.webp", label: "Participation, World Edition 2020" },
        { src: "/certificates/diplomathon-2020-training.webp", label: "Diplomat Club training, 2020" },
      ],
    },
  ] as { title: string; org: string; result: string; line: string; certificates: { src: string; label: string }[]; note?: string; project?: string }[],
  nav: [
    { label: "Work", href: "/#work" },
    { label: "About", href: "/#about" },
    { label: "Education", href: "/#education" },
    { label: "Achievements", href: "/#achievements" },
    { label: "Contact", href: "/#contact" },
  ],
};
