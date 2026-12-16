# Vanshdeep Mishra · Portfolio

**Builder.Innovator**

Live: **[van5hportfolio.vercel.app](https://van5hportfolio.vercel.app/)**

My personal portfolio: a dark, effects-led site with my projects, skills, education and achievements.

## What's on the site

- **Hero:** my name drawn as a glowing pixel grid that cycles through seven languages and scripts.
- **Projects:** a grid (or list) of my projects. Each project page has the problem, process, outcome, tech stack and a screenshot slideshow in a browser window.
- **Experience:** coming soon.
- **About:** a short bio and my skills.
- **Education** and **Achievements**, with certificates.
- **Contact:** email and social links.

## Projects

| Project | What it is | Links |
| --- | --- | --- |
| **Refile** | A resume workspace with an AI editor that won't invent facts, and a portal that ranks resumes for recruiters. | [Live](https://tryrefile.vercel.app) · [Code](https://github.com/Van5hdeep/RESUMETRICS) |
| **Taskr** | A sticker to-do board, a finance tracker, A4 note pages and a diagram editor under one account. | [Live](https://trytaskr.vercel.app) · [Code](https://github.com/Van5hdeep/Taskr) |
| **WEST** | Web Event Scraping Tool: a crawler that collects open hackathons into one index. | [Live](https://west.vanshdeepm2023.workers.dev) · [Code](https://github.com/Van5hdeep/west) |
| **Bolo** | A voice-first antenatal care register for ASHA health workers. Finalist at India Runs on Voice (Scaler × Wispr Flow). | [Code](https://github.com/Van5hdeep/bolo) |

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, Three.js with React Three Fiber, GSAP and Lenis. Tech logos come from [Simple Icons](https://simpleicons.org).

## Run it locally

You need Node.js and npm.

```bash
git clone https://github.com/Van5hdeep/ePortfolio.git
cd ePortfolio
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Add `?gl=off` to the URL to see the version without WebGL.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Where the content lives

| File | What's in it |
| --- | --- |
| `src/content/site.ts` | Name, tagline, About, skills, education, achievements, email and socials |
| `src/content/projects.ts` | Projects: summary, problem, process, outcome, stack, screenshots and links |
| `src/content/tech.ts` | The technologies and their logos |
| `src/content/name-scripts.json` | The name in each language for the hero |
| `public/projects/<project>/` | Project screenshots (1600×1000 WebP) |
| `public/logos/`, `public/certificates/` | Project logos and certificates |

## Deployment

Hosted on [Vercel](https://vercel.com). Every push to `main` redeploys the live site.

## Contact

- Email: [vanshdeepm2023@gmail.com](mailto:vanshdeepm2023@gmail.com)
- [GitHub](https://github.com/Van5hdeep) · [LinkedIn](https://www.linkedin.com/in/vanshdeep-mishra-218558369/) · [Instagram](https://www.instagram.com/van5hd33p/) · [X](https://x.com/van5hd33p) · [Reddit](https://www.reddit.com/user/vanshd33p/) · Discord: `vaxx.m`

## Credits

- Fonts: Clash Display and Satoshi from [Fontshare](https://www.fontshare.com) (licence in `public/fonts/`). The name in other scripts uses Noto and Manrope subsets (SIL Open Font License, in `public/fonts/names/`).
- Icons: [Simple Icons](https://simpleicons.org) (CC0).
