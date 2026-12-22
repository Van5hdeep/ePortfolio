# Vanshdeep Mishra · Portfolio

**Builder.Innovator**

Live: **[van5hportfolio.vercel.app](https://van5hportfolio.vercel.app/)**

My portfolio, built in three versions with the same content: a dark, effects-led site, a Minecraft-style world you walk through, and a working Windows 11 desktop.

| Version | Branch | Status |
| --- | --- | --- |
| [Normal](#normal) | [`main`](https://github.com/Van5hdeep/ePortfolio/tree/main) | Live |
| [Minecraft](#minecraft) | [`minecraft-mode`](https://github.com/Van5hdeep/ePortfolio/tree/minecraft-mode) | On its branch |
| [Windows 11](#windows-11) | [`windows-11`](https://github.com/Van5hdeep/ePortfolio/tree/windows-11) | On its branch |

The Minecraft and Windows branches hold the normal site plus their own version. There, **Switch version** beside the VM mark changes between them, and the choice is remembered. Each version downloads only its own code. Merging a branch into `main` adds its version to the live site.

## Normal

![The normal version: the name drawn in glowing pixels](docs/normal.webp)

- **Hero:** my name as a glowing pixel grid that cycles through seven languages.
- **Projects:** large rows or a compact list. Each project has a case study with the problem, process, outcome, tech stack and screenshots.
- **Achievements:** hackathons and MUNs, with certificates.
- **About, Experience and Education:** a short bio, my skills, and open to internships.
- **Resume:** its own page, with a download.
- **Accessible:** works with a keyboard, with reduced motion and without WebGL.

## Minecraft

![The Minecraft version: creatures waving at a snowy lake under an aurora](docs/minecraft.webp)

- **Walk:** scroll, swipe or use the arrow keys. The walk stops at each of nine places, from a green morning to a snowy lake at night, and goes on when you scroll again.
- **Explore:** leave the path, look around with the mouse, jump and break blocks (computers only).
- **Content in the world:** projects in a cave gallery, the resume in a village house, and contact links on a giant tree.
- **Creatures:** 21 of them along the way, all waving at the end.
- **Light:** live shadows, moving clouds, leaves and grass, water reflections and an aurora. It lowers the detail by itself on slower computers.
- **Sound:** footsteps and creature calls are made in code. Soft music starts after your first click; the ♪ button or M turns it off.
- **Fallback:** pictures of each place when 3D isn't available or the device asks for less motion.

## Windows 11

![The Windows 11 version: the desktop with the Projects window open](docs/windows.webp)

- **Lock screen:** scroll to unlock, and the password types itself.
- **Desktop:** taskbar, Start, search, task view, quick settings and a calendar.
- **Windows:** move, resize, minimise and snap them into layouts.
- **Apps:** Projects, Certifications, Education, Resume, About me, Contact, Experience and Music.
- **Widgets:** clock, live weather, music and a featured project.

## Projects

| Project | What it is | Links |
| --- | --- | --- |
| **Refile** | A resume workspace with an AI editor that won't invent facts, and a portal that ranks resumes for recruiters. | [Live](https://tryrefile.vercel.app) · [Code](https://github.com/Van5hdeep/RESUMETRICS) |
| **Taskr** | A sticker to-do board, a finance tracker, A4 note pages and a diagram editor under one account. | [Live](https://trytaskr.vercel.app) · [Code](https://github.com/Van5hdeep/Taskr) |
| **WEST** | Web Event Scraping Tool: a crawler that collects open hackathons into one index. | [Live](https://west.vanshdeepm2023.workers.dev) · [Code](https://github.com/Van5hdeep/west) |
| **Bolo** | A voice-first antenatal care register for ASHA health workers. Finalist at India Runs on Voice (Scaler × Wispr Flow). | [Live](https://boloreg.vercel.app) (ID 1101, password 1234) · [Code](https://github.com/Van5hdeep/bolo) |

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

To run another version, switch branch first: `git checkout minecraft-mode` or `git checkout windows-11`.

Open [http://localhost:3000](http://localhost:3000). Add `?gl=off` to the URL to see the version without WebGL.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Where things are

| Path | What's in it | Branch |
| --- | --- | --- |
| `src/content/` | All the text: `site.ts`, `projects.ts`, `tech.ts` and the name in each language | all |
| `src/components/` | The normal site | all |
| `src/lib/mode.ts`, `src/components/Versions.tsx` | Which versions exist, and switching between them | all |
| `resume-src/` | The resume as HTML, and the script that builds the PDF | all |
| `public/projects/`, `public/certificates/` | Screenshots and certificates | all |
| `src/components/mc/` | The block world: `engine/` draws it, `voices.ts` makes the sounds | `minecraft-mode` |
| `public/world/` | Fallback pictures, made by `scripts/render-world-stills.mjs` | `minecraft-mode` |
| `src/components/win/`, `public/win/` | The desktop, its icons and wallpapers | `windows-11` |
| `src/app/api/weather/` | Weather for the widgets | `windows-11` |
| `src/lib/music.ts`, `public/audio/music/` | Music and its credits | `minecraft-mode`, `windows-11` |

## Deployment

Hosted on [Vercel](https://vercel.com). Every push to `main` redeploys the live site. No environment variables are needed.

## Contact

- Email: [vanshdeepm2023@gmail.com](mailto:vanshdeepm2023@gmail.com)
- [GitHub](https://github.com/Van5hdeep) · [LinkedIn](https://www.linkedin.com/in/vanshdeep-mishra-218558369/) · [Instagram](https://www.instagram.com/van5hd33p/) · [X](https://x.com/van5hd33p) · [Reddit](https://www.reddit.com/user/vanshd33p/) · Discord: `vaxx.m`

## Credits

- Fonts: Clash Display and Satoshi from [Fontshare](https://www.fontshare.com) (licence in `public/fonts/`). The name in other scripts uses Noto and Manrope subsets (SIL Open Font License, in `public/fonts/names/`).
- Music: Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); HoliznaCC0 and Komiku ([Free Music Archive](https://freemusicarchive.org)), CC0. Tracks were levelled and compressed.
- Weather: [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- The block world's textures, creatures and sounds are original. Not an official Minecraft product; not approved by or associated with Mojang or Microsoft. Windows is a trademark of Microsoft.
- Icons: [Simple Icons](https://simpleicons.org) (CC0).
