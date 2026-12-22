import type { TechId } from "./tech";

export type Project = {
  slug: string;
  title: string;
  year: string;
  role: string;
  logo: string;
  /** One line under the title. */
  summary: string;
  /** The large project row: what it is, then what came of it. Both shortened from the text below. */
  short: string;
  result: string;
  problem: string;
  process: { title: string; body: string }[];
  outcome: string;
  stack: TechId[];
  /** Screenshots, shown only in the case study's Screens slideshow. 1600×1000 (8:5) WebP. */
  slides: { src: string; alt: string }[];
  links: { live?: string; repo: string };
  /** Public demo account for the live site, shown beside its button. */
  demo?: { id: string; pass: string };
  order: number;
};

const shots = (slug: string, alts: string[]) =>
  alts.map((alt, i) => ({ src: `/projects/${slug}/${i + 1}.webp`, alt }));

export const projects: Project[] = [
  {
    slug: "refile",
    title: "Refile",
    year: "2026",
    role: "Solo: design, build, deploy",
    logo: "/logos/refile.svg",
    summary:
      "A resume workspace. Job seekers tailor one resume to every job with an AI editor that won't invent facts, and recruiters get a portal that ranks the resumes they receive.",
    short: "A resume workspace with an AI editor that won't invent facts, plus a portal that ranks resumes for recruiters.",
    result: "Live with 24 templates. A full audit found 34 issues, and all of them were fixed.",
    problem:
      "People rewrite the same resume for every application, and AI tools that help often add skills or numbers the person never gave. On the other side, recruiters sort piles of resumes by hand.",
    process: [
      {
        title: "An AI editor that sticks to the facts",
        body: "Built NIMBUS, an AI editor that checks every change so no new numbers, employers, dates or skills appear that the user never gave.",
      },
      {
        title: "Tailoring, letters and proof",
        body: "Added job tailoring and cover letters, plus a GitHub evidence check that matches the skills on a resume to the person's real code.",
      },
      {
        title: "A side for hiring teams",
        body: "Built Refile Hiring, where recruiters post a job, upload the resumes they received and get them scored out of 100 and ranked.",
      },
    ],
    outcome:
      "Live with 24 templates and PDF, DOCX and TXT export. A full audit in November 2026 found 34 issues across UI, security and docs. All of them were fixed, with a regression test for every security fix.",
    stack: ["react", "vite", "tailwind", "node", "express", "firebase", "groq", "vitest", "vercel"],
    slides: shots("refile", [
      "The Refile editor with NIMBUS, the resume page and the format panel",
      "Job tailoring with a match score and missing keywords",
      "NIMBUS after rewriting a summary",
      "GitHub evidence report matching skills to code",
      "The hiring portal comparing candidates on a chart",
    ]),
    links: { live: "https://tryrefile.vercel.app", repo: "https://github.com/Van5hdeep/RESUMETRICS" },
    order: 1,
  },
  {
    slug: "taskr",
    title: "Taskr",
    year: "2026",
    role: "Solo: design, build, deploy",
    logo: "/logos/taskr.svg",
    summary:
      "Four everyday tools under one account: a sticker to-do board, a personal finance tracker, A4 note pages and a diagram editor.",
    short: "A sticker to-do board, a finance tracker, A4 note pages and a diagram editor under one account.",
    result: "Live, with one-click guest sign-in. Each user can only read their own data.",
    problem: "Tasks, money, notes and diagrams usually live in four different apps with four logins and four searches.",
    process: [
      {
        title: "A board where colour means urgency",
        body: "Built a sticker board where red, blue and green show urgency, and quick add understands dates like \"tomorrow 5pm\".",
      },
      {
        title: "Know what's safe to spend",
        body: "Built a finance tracker with budgets, repeating bills, savings goals, bank CSV import and a safe-to-spend figure.",
      },
      {
        title: "Pages and flows",
        body: "Built A4 pages with pen, highlighter, tables and PDF export, plus a flow editor that imports and exports Mermaid.",
      },
    ],
    outcome:
      "Live, with one-click guest sign-in and a Ctrl+K command palette. Row-level security means each user can only read their own data.",
    stack: ["react", "vite", "tailwind", "supabase", "postgres", "reactflow", "excalidraw", "tiptap", "vitest"],
    slides: shots("taskr", [
      "The Taskr landing page",
      "The sticker board with red, blue and green stickers",
      "Finance: safe-to-spend amount, spending trend and budgets",
      "An A4 workspace page with handwriting, a highlight and a table",
      "The flow editor with a flowchart",
    ]),
    links: { live: "https://trytaskr.vercel.app", repo: "https://github.com/Van5hdeep/Taskr" },
    order: 2,
  },
  {
    slug: "west",
    title: "WEST",
    year: "2026",
    role: "Solo: design, build, deploy",
    logo: "/logos/west.svg",
    summary:
      "Web Event Scraping Tool. A crawler collects open hackathons from many sources into one index you can filter and save.",
    short: "A crawler that collects open hackathons from many sources into one index you can filter and save.",
    result: "Live with 370+ open hackathons. Listings past their deadline drop out on their own.",
    problem:
      "Open hackathons are spread across Unstop, company sites, news and forums, and many of the listings you find are already closed.",
    process: [
      {
        title: "Crawlers on a schedule",
        body: "Wrote crawlers for Unstop, Reskilll and AngelHack that run every few hours and write to a Cloudflare D1 database.",
      },
      {
        title: "Finding what platforms miss",
        body: "Added discovery from company event pages, Bing News and Hacker News, sorting each page into open event, closed event, news or irrelevant.",
      },
      {
        title: "One index to browse",
        body: "Built the web app to list, filter and save hackathons, with optional Google or email sign-in.",
      },
    ],
    outcome:
      "Live with 370+ open hackathons indexed. Listings past their deadline drop out on their own, and coverage is checked against a hand-picked set of real open events.",
    stack: ["typescript", "react", "tanstack", "tailwind", "workers", "cloudflare", "supabase", "vitest"],
    slides: shots("west", [
      "The WEST landing page with a glowing globe",
      "The WEST wordmark over the globe",
      "The live index count of open hackathons",
      "The WEST account page",
    ]),
    links: { live: "https://west.vanshdeepm2023.workers.dev", repo: "https://github.com/Van5hdeep/west" },
    order: 3,
  },
  {
    slug: "bolo",
    title: "Bolo",
    year: "2026",
    role: "Solo: design, build, deploy",
    logo: "/logos/bolo.svg",
    summary:
      "A voice-first antenatal care register for ASHA health workers. They speak the visit in Hindi, English or both, and the form fills itself.",
    short: "A voice-first antenatal care register. Health workers speak the visit in Hindi, English or both, and the form fills itself.",
    result: "Top 500 finalist from 100,000+ applications at India Runs on Voice, with 654 automated tests.",
    problem:
      "ASHA workers write every home visit twice, on paper and then into portals. It is slow, and a danger sign like high blood pressure is easy to miss.",
    process: [
      {
        title: "One dictation fills the form",
        body: "The worker describes the visit once, and the app asks a short spoken question for each required field still empty.",
      },
      {
        title: "Danger signs by rule, not AI",
        body: "High BP and other danger signs are flagged by fixed rules, with an emergency card that has 108 and 102 call buttons.",
      },
      {
        title: "Works on a weak network",
        body: "Visits save on the phone and sync when the network returns, and the ANM sees them live and can verify or send them back.",
      },
    ],
    outcome:
      "Finalist at India Runs on Voice (Scaler × Wispr Flow), one of 500 picked from 100,000+ applications. Supports 12 languages, has 654 tests and runs with no API keys.",
    stack: ["react", "typescript", "vite", "gemini", "gnani", "indexeddb", "supabase", "docker", "vitest"],
    slides: shots("bolo", [
      "Three phone screens: a dictated visit, a high-BP flag and the filled record",
      "The ASHA login keypad and the logbook of women",
    ]),
    links: { live: "https://boloreg.vercel.app", repo: "https://github.com/Van5hdeep/bolo" },
    demo: { id: "1101", pass: "1234" },
    order: 4,
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const getNextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
