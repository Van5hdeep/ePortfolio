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

export type Certificate = { src: string; type: "Participation" | "Merit" | "Recognition" | "Completion"; title: string; caption: string };
export type Achievement = {
  id: string;
  title: string;
  org: string;
  kind: string;
  result: string;
  year: string;
  /** Date(s) of participation, as printed on the certificates. */
  dates: string;
  /** One line on the card. */
  line: string;
  /** Normal version: big numbers on the card, and the shorter line that goes with them. */
  stats?: { before?: string; n: number; from: number; after?: string; label: string }[];
  short?: string;
  /** Event information for the detail view. */
  about: string[];
  project?: string;
  certificates: Certificate[];
};

export const site = {
  name: "Vanshdeep Mishra",
  url: "https://van5hportfolio.vercel.app",
  monogram: "VM",
  // The hero pixel name cycles through these (edit src/content/name-scripts.json; double-check spellings with native speakers).
  nameScripts: nameScriptsJson as NameScript[],
  tagline: "Builder.Innovator",
  // First screen: who, then three facts (all from the projects, education and achievements below).
  intro: "Computer Science (AI/ML) student who designs, builds and ships AI-powered products end to end.",
  facts: ["4 live products, built solo", "Top 500 of 100,000+ at India Runs on Voice", "B.Tech at Polaris School of Technology"],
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
  // Empty on purpose: the Experience section shows "Open to internships" until entries are added (the Minecraft and Windows versions say "Coming Soon").
  experience: [] as { company: string; role: string; years: string; line: string }[],
  // Resume / CV versions, newest first. Empty until the user sends one: the resume stop then says "arriving soon".
  // `file` lives in public/resume/ (e.g. "/resume/vanshdeep-mishra-cv.pdf"); `primary` marks the default download.
  resumes: [
    { label: "Vanshdeep Mishra, CV", file: "/resume/vanshdeep-mishra-cv.pdf", updated: "December 2026", primary: true },
  ] as { label: string; file: string; updated: string; primary?: boolean }[],
  aboutHeading: "Hi, I'm Vanshdeep",
  about: [
    "I'm a Computer Science student at Polaris School of Technology, specialising in AI and Machine Learning. I like building things, trying out ideas, and turning problems into working products.",
    "I enjoy making software from the ground up: the AI features, the interface, the backend, and the work of getting all of it to fit together. Most of what I know comes from real projects, unfamiliar technologies, and breaking things until I understand them. I've built projects in AI, full-stack development, and automation. One of them, Bolo, reached the finals of India Runs on Voice, a hackathon organised by Scaler and Wispr Flow.",
    "I'm drawn to the place where software engineering, AI, and product work meet. I like pushing an idea past the prototype stage until people can actually use it. I'd rather build things than only study how they're built, and I'm always looking for the next problem to work on.",
  ],
  skills: [
    "typescript", "javascript", "python", "react", "nextjs", "node", "express", "tailwind",
    "supabase", "firebase", "postgres", "llmapis", "pytorch", "docker", "git", "vercel",
    "workers", "vitest", "gsap", "threejs", "speech", "crawling", "offline", "evals",
  ] as TechId[],
  // The same skills, grouped for the normal version.
  skillGroups: [
    { label: "Languages", ids: ["typescript", "javascript", "python"] },
    { label: "Frontend", ids: ["react", "nextjs", "tailwind", "gsap", "threejs"] },
    { label: "Backend", ids: ["node", "express", "supabase", "firebase", "postgres"] },
    { label: "AI", ids: ["llmapis", "pytorch", "speech", "evals"] },
    { label: "Tools", ids: ["git", "docker", "vercel", "workers", "vitest", "crawling", "offline"] },
  ] as { label: string; ids: TechId[] }[],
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
      result: "73%",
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
      id: "india-runs-on-voice",
      title: "India Runs on Voice",
      org: "Scaler × Wispr Flow",
      kind: "Hackathon",
      result: "Top 500 finalist",
      year: "2026",
      dates: "Grand Finale, 13 December 2026",
      line: "Shortlisted among the top 500 finalists from 100,000+ applications, with Bolo.",
      stats: [
        { before: "Top ", n: 500, from: 999, label: "finalists" },
        { n: 100000, from: 0, after: "+", label: "applications" },
      ],
      short: "Shortlisted for the Grand Finale with Bolo.",
      about: [
        "India Runs on Voice is a voice-first hackathon run by Scaler and Wispr Flow. From more than 100,000 applications, 500 finalists were shortlisted for the Grand Finale.",
        "I entered with Bolo, a voice-first antenatal care register for ASHA health workers, and was recognised as one of the Top 500 Finalists.",
      ],
      project: "bolo",
      certificates: [
        {
          src: "/certificates/india-runs-on-voice-2026-recognition.webp",
          type: "Recognition",
          title: "Certificate of Recognition",
          caption: "Top 500 Finalists, India Runs on Voice Grand Finale, 13 December 2026",
        },
      ],
    },
    {
      id: "diplomathon",
      title: "Diplomathon Global",
      org: "Model United Nations",
      kind: "MUN",
      result: "Runner-up",
      year: "2020",
      dates: "World Edition, 3, 5 and 6 September 2020",
      line: "Took part twice and finished runner-up once.",
      about: [
        "Diplomathon Global is a Model United Nations conference. I took part twice and finished runner-up once.",
        "The 2020 World Edition ran on 3, 5 and 6 September 2020. Before it, I completed the Diplomat Club training module.",
      ],
      certificates: [
        {
          src: "/certificates/diplomathon-2020-participation.webp",
          type: "Participation",
          title: "Certificate of Participation",
          caption: "Diplomathon Global World Edition, 3, 5 and 6 September 2020",
        },
        {
          src: "/certificates/diplomathon-2020-training.webp",
          type: "Completion",
          title: "Certificate of Completion",
          caption: "Diplomat Club training module, Diplomathon Global World Edition 2020",
        },
      ],
    },
  ] as Achievement[],
  nav: [
    { label: "Work", href: "/#work" },
    { label: "Achievements", href: "/#achievements" },
    { label: "About", href: "/#about" },
    { label: "Education", href: "/#education" },
    { label: "Contact", href: "/#contact" },
  ],
};
