# Planning — Portfolio 1 (Vanshdeep Mishra)

> **How this file works**
> - Plans are written by Opus; code is written by Sonnet (or any model) in a separate session.
> - **"Execute latest plan"** means: execute ONLY the plan under **## Latest plan** below. Never execute anything under **## Plan history**.
> - A plan is added here only after the user says yes to saving it. The new plan becomes **Latest plan**; the previous one moves, unchanged, to the top of **Plan history**.
> - The executor does not rewrite the plan. When done, it updates the plan's **Status** line and adds what changed or went differently under **Execution notes**.
> - Full rules: see `CLAUDE.md` in this folder.

---

## Latest plan

### PLAN-001 — Portfolio v1: dark cinematic build with placeholders
- **Created:** 2026-12-09 (Opus). Amended same day, before execution: smoothness rules (section 7), fonts already in place, `.gitignore` merge.
- **Status:** Executed 2026-12-09 (Sonnet 5.5) — awaiting UI review
- **Goal:** Build the first working version of the portfolio with real structure, motion and effects, but **placeholder content only** (except the name "Vanshdeep Mishra"). Stop after the build so the user can review the UI before any real content is added.

#### 1. Creative direction (decided)
- **Direction:** Dark cinematic.
- **Motif:** "Everything is made of points of light": dots, particles and glowing tiles repeat across the site so it reads as one system, not a collection of tricks.
- **Feel:** quiet and restrained until the visitor touches it. Interaction drives motion ("direct manipulation").
- **Palette (CSS variables, easy to change):**
  - `--bg: #0A0A0B` (near-black)
  - `--fg: #EDEDED` (off-white text), `--fg-muted: #8A8A8F`
  - `--line: rgba(255,255,255,0.08)` (hairlines, borders)
  - `--accent: #9FD8FF` (cool ice blue, used only for glows, hover, focus)
- **Type (free, from Fontshare, self-host via `next/font/local`), ALREADY IN `public/fonts/`, do not download again:**
  - Display: **Clash Display**: `public/fonts/ClashDisplay-Variable.woff2` (variable, weight 200–700). Headings, name, big footer type.
  - Text: **Satoshi**: `public/fonts/Satoshi-Variable.woff2` (weight 300–900) and `public/fonts/Satoshi-VariableItalic.woff2`. Body, UI, labels.
  - Load both with `next/font/local` (`display: 'swap'`), exposed as CSS variables `--font-display` and `--font-text`. License: `public/fonts/LICENSE-Fontshare-FFL.txt` (keep it).
- **Texture:** subtle animated film-grain overlay over the whole page (CSS/SVG noise, low opacity, `pointer-events: none`).

#### 2. The four signature effects

| # | Effect | Where | What the visitor sees | How to build it |
|---|---|---|---|---|
| 1 | **Dot matrix reveal** | Intro / preloader | "VANSHDEEP MISHRA" appears as glowing dots that settle into solid type, then the site fades in | 2D `<canvas>`. Draw the name to an offscreen canvas, sample pixels on a grid (~6px step), animate dots from scattered and dim to their positions and full brightness with random stagger (GSAP). Then crossfade to the real HTML `<h1>`. **Max 1.8 s.** Skip button, and any click or key skips. Play once per visit (`sessionStorage`). |
| 2 | **Particle morph** | Hero | A particle field forms a "VM" monogram. Particles push away from the cursor and dissolve into drifting dust as you scroll down | React Three Fiber `<points>` with a custom `ShaderMaterial`, additive blending. Target positions sampled from "VM" drawn to an offscreen canvas. Uniforms: `uTime`, `uMouse` (repel radius), `uScroll` (0→1 dissolve: noise offset + alpha fade). Count: ~12k desktop, ~3k mobile. The hero's text stays real HTML on top. |
| 3 | **Infinite draggable gallery** | Projects section (showpiece) | Dark grid of project cards you can drag in any direction, endlessly. Cards bend slightly with drag speed; hover brightens a card and shows its title and year. A toggle switches to a plain list view | R3F planes in a repeating grid (wrap with modulo so it is endless). Pointer drag with inertia (lerped velocity). Vertex shader bends planes by the velocity uniform. Raycast for hover and click. Section is a full-viewport block: **mouse wheel scrolls the page, drag moves the grid** (touch: swipe moves the grid, with a clear "Scroll" affordance to leave). **List view** is a DOM list of links (title, role, year), always available. |
| 4 | **Walkthrough zoom** | Project card → case study page | Clicking a card grows its image to fill the screen; that image becomes the case study's hero | On click: get the card's on-screen rect (project the plane's corners to screen), place a fixed DOM overlay with the same cover image at that rect, animate it to full viewport with GSAP, then `router.push('/work/[slug]')`. The case study hero renders the same image full-bleed; fade the overlay out once mounted. Back navigation: simple fade (no reverse zoom needed in v1). |

**Base layer (everywhere, not counted as effects):** Lenis smooth scroll (synced with GSAP ScrollTrigger), custom cursor (small dot; grows and shows "Drag" over the gallery and "View" over cards), split-text line reveals on headings (GSAP SplitText), film grain.

**Explicitly NOT in v1:** liquid distortion (a light version lives in the gallery bend), warped grid, rift transition, floral scramble, record wall, book flip, action spiral, zero gravity, dynamic hand, 3D environment.

#### 3. Tech stack

| Layer | Choice | Install |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | `create-next-app` (see step 1 below) |
| Styling | Tailwind CSS v4 + CSS variables for tokens | included |
| Motion | GSAP + ScrollTrigger + SplitText (free incl. plugins) | `npm i gsap @gsap/react` |
| UI micro-motion | Motion | `npm i motion` |
| Smooth scroll | Lenis | `npm i lenis` |
| WebGL | three + @react-three/fiber + @react-three/drei | `npm i three @react-three/fiber @react-three/drei` and `npm i -D @types/three` |
| Device tiering | detect-gpu | `npm i detect-gpu` |
| Fonts | Clash Display + Satoshi (Fontshare, woff2) | already in `public/fonts/`, nothing to download |
| Placeholder image conversion | sharp (dev only) | `npm i -D sharp` |

**One WebGL canvas for the whole site:** a single fixed `<Canvas>` in the root layout, with drei `<View>` used by the hero and gallery sections (`View.Port` in the canvas). Do not create a separate `<Canvas>` per section. Clamp `dpr` to `[1, 1.75]`.

#### 4. Site structure

Routes:
- `/`: Intro (overlay) → Hero → Work (gallery) → Experience → About → Contact/Footer
- `/work/[slug]`: case study template (statically generated from `projects.ts`)

Sections on `/`:
1. **Nav (fixed):** left "VM" monogram (links home); right: Work, About, Contact; minimal, hairline bottom border on scroll.
2. **Hero:** particle "VM" (effect 2). HTML: `<h1>Vanshdeep Mishra</h1>`, one placeholder line ("Role / tagline placeholder"), "Scroll" hint.
3. **Work:** section label "Selected Work", gallery (effect 3) + Grid/List toggle.
4. **Experience:** vertical timeline; a hairline draws as you scroll (ScrollTrigger scrub); 4 placeholder entries (Company, Role, Years, one line).
5. **About:** two columns: placeholder portrait block (dark gradient with dot pattern) + 2 placeholder paragraphs; skill tags as small pills.
6. **Contact/Footer:** very large Clash Display line ("Let's build something" placeholder), magnetic buttons (Email, GitHub, LinkedIn: all `#` placeholders), copy-email interaction with a "Copied" toast, © 2026 Vanshdeep Mishra.

Case study `/work/[slug]`:
- Full-bleed hero cover (target of effect 4), title, meta row (Role · Year · Stack).
- Placeholder blocks: Overview, Problem, Process (sticky media on one side, text scrolling on the other), Outcome, gallery of 3 placeholder images.
- "Next project" teaser at the bottom (large title + cover; click goes to the next project).

#### 5. Content model (placeholders only)

`src/content/projects.ts`, typed, **9 placeholder projects** ("Project 01" … "Project 09"):

```ts
export type Project = {
  slug: string;          // "project-01"
  title: string;         // "Project 01"
  year: string;          // "2025"
  role: string;          // "Role placeholder"
  stack: string[];       // ["Stack", "Placeholder"]
  summary: string;       // one placeholder sentence
  cover: string;         // path to placeholder cover
  gallery: string[];     // placeholder image paths
  links: { live?: string; repo?: string };
  featured: boolean;
  order: number;
};
```

Also `src/content/site.ts` for name ("Vanshdeep Mishra"), tagline, email, socials, experience entries, about text: all placeholders except the name.

**Placeholder covers:** generate them, don't use stock images. Write a small Node script (`scripts/make-placeholders.mjs`) that builds an SVG per project (dark gradient in a per-project hue, dot-grid pattern, faint "PROJECT 0X" label) and converts it with `sharp` to **WebP, 1600×1000, quality ~80** in `/public/placeholders/project-0X.webp` (plus 3 gallery images per project, same style). Commit the generated WebP files. The same file is used by the WebGL texture and the DOM overlay/case-study hero, so the zoom transition matches exactly.

#### 6. Safety nets (required in v1)
- **Reduced motion** (`prefers-reduced-motion: reduce`): no intro; particles static (no repel or dissolve); gallery replaced by the static grid; transitions are simple fades; Lenis disabled.
- **Low-end / no WebGL** (detect-gpu tier 0, or WebGL context fails): static CSS grid of project cards with hover states, static hero (CSS dot pattern behind the name). The site must be fully usable with zero WebGL.
- **Mobile (< 768px):** fewer particles; gallery uses touch drag; hover states map to tap; nav collapses to a menu button with a full-screen overlay menu.
- **Accessibility:** all text is real HTML (never canvas-only); gallery has the List view and every project is a real `<a href>` (in list view and in a visually-hidden list behind the canvas); visible focus ring in `--accent`; AA contrast; Esc/any key skips the intro.
- **Performance:** load 3D code with `next/dynamic` (`ssr: false`); pause the render loop when the canvas sections are off-screen; no console errors or warnings.

#### 7. Smoothness rules (required, apply throughout)
The site must feel smooth, not just work. These rules apply to every step below.

| Rule | How |
|---|---|
| **One animation loop** | Lenis is created with `autoRaf: false` and driven from `gsap.ticker.add((t) => lenis.raf(t * 1000))`; `gsap.ticker.lagSmoothing(0)`; `lenis.on('scroll', ScrollTrigger.update)`. R3F reads scroll from Lenis/refs, it does not run its own scroll listener. No other `requestAnimationFrame` loops or `scroll` event listeners. |
| **Animate only `transform` and `opacity`** | Never animate width, height, top, left, margin or box-shadow. Use `clip-path` only for one-off reveals. |
| **No React state in animation paths** | Mouse position, scroll progress, drag velocity and hover live in `useRef` and shader uniforms, updated in `useFrame` or GSAP callbacks. `setState` only for discrete UI changes (menu open, grid/list toggle). |
| **GPU does the heavy work** | Particle repel, dissolve and gallery bend are computed in shaders. Per frame, JS only updates a few uniforms. No per-particle JS loops after setup. Reuse geometries/materials; never create objects inside `useFrame`. |
| **Adaptive quality** | drei `<PerformanceMonitor>` on the shared canvas: on decline lower `dpr` (down to 1) and then particle count; on incline restore. Start tier from `detect-gpu`. Clamp `dpr` to `[1, 1.75]`. |
| **Render only when visible** | Canvas `frameloop` switches to `"never"`/paused when neither hero nor gallery is in view (IntersectionObserver) and when `document.hidden`. |
| **Load heavy parts during the intro** | 3D code is `next/dynamic` (`ssr: false`) and starts loading while the dot intro plays; textures preloaded before the gallery enters view. First paint must not wait on three.js. |
| **No hidden lag sources** | No `backdrop-filter` blur over or near the canvas; `will-change` only on elements while they animate; grain overlay is a single small tiled texture animated with `transform`, not a full-screen canvas. |
| **Small textures** | Gallery covers are WebP ≤ 1600px wide (see section 5); set `texture.anisotropy` modestly, generate mipmaps. |
| **Measured, not assumed** | Before handover: record Chrome DevTools Performance while scrolling the whole page and dragging the gallery. Target: no long frames over 16 ms on a normal laptop, no layout shifts during animation. Repeat with 4× CPU throttle and confirm adaptive quality / fallback kicks in. Record the results in Execution notes. |

#### 8. Build order (execute in this order)
1. **Scaffold:** this folder already contains files that must be kept: `planning.md`, `CLAUDE.md`, `public/fonts/`, and the graft tool's `graft/`, `.gitignore`, `.ignore`. So scaffold into a temp folder and move the contents in:
   `npx create-next-app@latest _scaffold --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`, then move everything from `_scaffold/` into this folder **without overwriting** the files above:
   - **`.gitignore`: merge** (Next.js entries + keep the existing `/graft/` line and its comment).
   - **`public/`: merge** (keep `public/fonts/`).
   - Leave `.ignore` and `graft/` untouched.
   Delete `_scaffold`. Then `git init`, check `git status` shows no `graft/` files, and make an initial commit. Install the packages from section 3.
2. **Foundation:** tokens (CSS variables + Tailwind theme), fonts (from `public/fonts/`), global styles, grain overlay, the single animation loop (Lenis + GSAP ticker + ScrollTrigger, per section 7), custom cursor, nav, `site.ts` + `projects.ts` + placeholder covers, single shared `<Canvas>` with drei `View` and `PerformanceMonitor`.
3. **Effect 3:** infinite draggable gallery + Grid/List toggle + static-grid fallback.
4. **Effect 4:** card → case study zoom; `/work/[slug]` template with all placeholder blocks and next-project teaser.
5. **Effect 2:** hero particle "VM" with cursor repel and scroll dissolve.
6. **Effect 1:** dot matrix intro with your name, skip, once-per-visit.
7. **Remaining sections:** Experience timeline, About, Contact/Footer with magnetic buttons + copy email.
8. **Safety nets:** reduced motion, low-end fallback, mobile layout and menu, accessibility pass.
9. **Verify:** `npm run build` passes with no type or lint errors. Run `npm run dev`, open it in the browser pane, click through at desktop (1440×900) and mobile (375×812): intro, hero repel, scroll dissolve, gallery drag + hover + list toggle, zoom into a case study, next project, back. Check the console is clean. Run the performance check from section 7 (use a production build: `npm run build && npm run start`). Fix anything broken or janky.
10. **Stop and hand over:** commit, then tell the user how to run it (`npm run dev`, URL) and ask them to review the UI. **Do not add real content.** After their review, they will give the real projects, experience and links.

#### 9. Done when
- All four effects work on desktop, with the described mobile and reduced-motion behaviour.
- The name "Vanshdeep Mishra" appears in the intro, hero `<h1>`, footer and page `<title>`; everything else is clearly placeholder.
- `npm run build` succeeds; no console errors.
- Every rule in section 7 is followed, and the performance check passes (no long frames over 16 ms while scrolling and dragging on a normal laptop; adaptive quality works under 4× CPU throttle).
- Site works fully with WebGL disabled.

#### 10. Out of scope for PLAN-001
Real content, SEO metadata beyond the basic title, Open Graph images, sitemap, analytics, deployment.

#### Execution notes
**Executed 2026-12-09 by Sonnet 5.5.** All 10 build steps done. `npm run build` and `eslint` pass clean. Run with `npm run dev` → http://localhost:3000. Testing aid: `?gl=off` forces the no-WebGL fallback, `?gl=force` skips the GPU-tier check.

**Built:** Next.js 16 + Tailwind 4 foundation; single shared `<Canvas>` with drei `View`; infinite draggable gallery (+ Grid/List toggle, static-grid fallback); card → case-study zoom + `/work/[slug]` template (9 statically generated pages, next-project teaser); hero "VM" particle morph (cursor repel, scroll dissolve); dot-matrix intro (skip button / any key, once per session); Experience, About, Contact (magnetic buttons, copy-email toast); custom cursor, grain, Lenis + GSAP single loop, SplitText reveals; 36 generated placeholder WebPs (`scripts/make-placeholders.mjs`).

**Deviations (and why):**
- Scaffold folder is `scaffold-tmp`, not `_scaffold` (npm rejects names starting with `_`).
- Removed `cacheComponents` / `partialPrefetching` from `next.config.ts` (create-next-app enabled them). They made `/work/[slug]` throw an "instant navigation" error and the plan doesn't need them.
- Gallery hover/click uses grid math instead of raycasting (same result for a flat grid, cheaper per frame).
- Intro does not literally morph into the hero `<h1>` (different positions); the dots settle into solid type, then the overlay fades out over the hero.
- Gallery view in the canvas uses an orthographic pixel-unit camera, so the DOM zoom overlay matches the card rect exactly.
- The one `THREE.Clock deprecated` warning (from @react-three/fiber 9.8 internals) is filtered in `CanvasScene.tsx`; remove when R3F updates.
- ESLint `react-hooks/immutability` is disabled per-file in `GalleryScene.tsx` / `HeroScene.tsx` (R3F per-frame uniform mutation is intentional); `purity` in `HeroScene.tsx` (one-time random buffers).
- Mobile hero/gallery tested at 375×812; reduced-motion code paths written but not exercised (no media emulation in the pane); `?gl=off` fallback verified.

**Performance check (production build, `npm run start`):** the in-app browser pane caps `requestAnimationFrame` at ~30 fps even on the no-WebGL page, so a 16 ms frame budget could NOT be measured here. What was measured while scrolling the full page twice and dragging the gallery for ~200 frames: 0 long tasks, 0 long-animation-frames, CLS 0, no console warnings/errors. 4× CPU throttle and the adaptive-quality kick-in (`PerformanceMonitor` → dpr then particle count) were **not** verified; please check in Chrome DevTools (Performance panel, 4× throttle) on a real machine.

---

## Plan history

_(Empty. Older plans move here, newest first, when a new plan is saved.)_
