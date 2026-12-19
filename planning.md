# Planning — Portfolio 1 (Vanshdeep Mishra)

> **How this file works**
> - Plans are written by Opus; code is written by Sonnet (or any model) in a separate session.
> - **"Execute latest plan"** means: execute the whole plan under **## Latest plan** below (all its sections, plus any of its change sets not yet executed). Never execute anything under **## Plan history**. If there is no plan under Latest plan, execute nothing.
> - **"Execute latest changes"** means: execute ONLY the change sets under the latest plan's **Changes** section whose status is "Ready — not executed". Leave the rest of the plan alone.
> - A plan is added here only after the user says yes to saving it. The new plan becomes **Latest plan**; the previous one moves, unchanged, to the top of **Plan history**.
> - The executor does not rewrite the plan. When done, it updates the plan's **Status** line and adds what changed or went differently under **Execution notes**.
> - Full rules: see `CLAUDE.md` in this folder.

---

## Latest plan

### PLAN-003 — Minecraft mode from high-quality stills: depth parallax, content carved into the scenes
- **Created:** 2026-12-19 (Opus). Replaces the video journey of PLAN-002 / CHANGE-02 inside Minecraft mode.
- **Status:** Executed 2026-12-19 (Opus 5.5) — awaiting the user's review; not merged into main, not pushed
- **Change sets:** none yet
- **Goal:** Minecraft mode (behind the creeper switch; normal mode untouched) becomes a scroll-driven journey through sharp 2K stills with depth parallax, cursor follow and depth-aware transitions. Every section's real content is fitted into a surface the image leaves empty for it. Built so new projects, jobs, CVs, contacts, achievements and schools slot in without layout work.

#### 1. Why (from the video version)
Video was 720p upscaled (pixelated) and the legs visibly switched. Stills from Nano Banana 3 at 2K (~2720 px) are sharper than 1080p; one stage blends scenes with no switching. Content was overlaid; now it is fitted to surfaces (perspective, carving, scene light).

#### 2. Engine
- Built on branch `minecraft-mode`, behind the existing switch. Keep mode store, switch, hotbar. Replace the video journey.
- **Stage:** one fixed WebGL quad. Each scene = 2K still (WebP, 1920 and 2720 wide) + depth map. Scroll pins each scene; cursor follow = 2–3 % camera turn with depth parallax (near moves more), eased. Inside a scene the camera slowly dollies on scroll.
- **Transitions:** camera pushes into scene A's focal point while B resolves far-to-near via its depth map, with a light bloom, slight motion blur and scene-coloured particles. Never a hard cut.
- **Content spaces:** each scene names surfaces by their 4 corners (image %). Content is mapped onto them with a CSS homography (`matrix3d`), so it follows the wall's perspective. Styles: carved (inset shadow, texture, scene light), ink (blended into wood/paper), glow (signs, fruit). Fonts: Google Sans Flex; Caveat for handwriting.

#### 3. Scenes (scroll order; every image leaves a clear empty surface for content)
1. Hero: Overworld vista, wide sky for the name.
2. Projects: torch-lit cave gallery with a huge flat dressed-stone wall. Grid / List toggle (stone buttons) like the normal site; grid = carved tiles (logo in item frame, title, summary, tech badges with real logos); list = carved rows. Click → Minecraft window with the full case study and screenshots in the Mac browser frame (`BrowserSlideshow`).
3. Experience: village workshop with a big empty quest board. "Coming soon" carved now; later each job is a pinned notice opening a window.
4. About: low-angle shot up at a huge wall split in two: portrait frame (placeholder) left, About text right; crowd of mobs seen from behind looking up. Skills as item slots along the wall base.
5. Education: cartography room; a map with a path and a marker per school; each opens a parchment card. Distinct from achievements.
6. Hackathons & MUNs: advancement-tree screen over a scene; framed icons joined by lines, "Advancement made!" toasts on scroll; click → window with details and the framed certificate (CHANGE-05 data).
7. Resume: lectern room, data from `site.resumes` (primary + other versions); "Arriving soon" until one exists.
8. Contact: the giant tree; links as glowing, swaying fruit and an email sign lit by the sunset.
9. Ending: the family photo, regenerated at 2K from the user's photo, polaroid caption in handwriting.

#### 4. Minecraft window
One component: original 9-slice pixel border (no game textures), Google Sans title, handwriting notes, pop-in, Escape / outside click / Close, focus trap. Used by every click (projects, jobs, schools, achievements, resume).

#### 5. Built to grow
`site.ts` / `projects.ts` stay the source of truth for both modes. Projects: ~6 tiles per screen, then the wall continues and the camera pans; ore per project in `world.ts`. Experience: 6 notices, then pages. CVs: primary + list. Socials: 9 fruit slots, overflow onto a sign. Achievements / education: nodes and markers along planned paths (~8 each). New section = one scene entry + one component. `/mc-lab` (dev only) renders every scene with 1, 4, 8 and 20 items; `?mc-debug` outlines content spaces; unit tests for capacity/overflow rules.

#### 6. Images
Google Flow, Nano Banana 3, 2K, 16:9; 9 scenes + regenerated family photo; reuse a current keyframe only if its empty space fits. Watermark kept. Phones: each scene becomes a hero band with content below in Minecraft windows.

#### 7. Quality bar
Hero image first, next scene pre-decoded, < ~8 MB desktop, 60 fps (single shader), Lighthouse ≥ 90 in normal mode. All text real HTML, keyboard reachable, Minecraft focus rings, reduced motion = fades only, accessible dialogs. No Minecraft logo/font, own pixel borders, legal footer, watermark visible.

#### 8. Build order (review after each phase)
1. Engine (stage, depth parallax, cursor, transitions, content spaces, window, `/mc-lab`, tests). → Review
2. Images + depth maps + content spaces. → Review the look
3. Hero + Projects. → Review
4. Experience, About, Education. → Review
5. Achievements, Resume, Contact, family ending. → Review
6. Polish (phones, reduced motion, performance, accessibility); merge into main only with the user's approval.

#### Execution notes
**Executed 2026-12-19 by Opus 5.5, all phases in one run** (the user said "save the plan, get started, and finish it", then left; so the per-phase review stops were skipped and everything is up for review together). Branch `minecraft-mode`; main untouched; nothing pushed.

- **Images (Flow, Nano Banana 3, 2K):** new `sc-projects-wall`, `sc-experience-board`, `sc-about-wall` (two-panel wall + mob crowd from behind), `sc-education-map`, `sc-achievements-hall`, `sc-family-2k` (the user's family photo, regenerated sharper); reused `kf-01-overworld` (hero), `kf-10-resume-room`, `kf-12-tree`. Watermark kept.
- **Depth maps:** made in Flow (Nano Banana, "white = near") instead of a local depth model: no new dependency or model download, and they line up well enough for subtle parallax. Flow saved them as new versions of the source images; both versions were downloaded. Sources (PNG) in `world-src/mc/` (git-ignored); web files in `public/mc/` (1920 + 2720 WebP, depth 1280): 4.6 MB total.
- **Engine:** `src/lib/mcStage.ts` (one shader: cover-fit, camera zoom/pan, depth parallax from the cursor, hand-over = A pushes into its focus with radial blur while B resolves far→near via its depth map, light bloom and twinkling embers in B's light, vignette + grain); `src/components/mc/World.tsx` (scroll → scene, per-scene camera dolly, cursor follow, content layers that move with the same camera, arrive after the hand-over and leave before the next); `src/lib/quad.ts` (homography → CSS `matrix3d`) + `Surface` (content fitted to a 4-corner surface; type in `cqw` so it scales with the wall); `McWindow.tsx` (native dialog, original pixel-bevel frame, Escape/outside/Close, Lenis paused).
- **Sections (`src/components/mc/sections.tsx`):** projects carved into the cave wall (Grid/List stone buttons, logos in item frames, ore per project, tech chips; tap → window with summary, links, problem, screenshots in the Mac browser frame (`BrowserSlideshow`), process, outcome, stack); experience burned into the quest board ("Coming soon"); About chiselled on the great wall with the portrait frame (placeholder) and skills as item slots; education as ink stops on the map (pins, current school blue; tap → window); achievements engraved in gold as an advancement row with "Advancement made!" toast (tap → window with the framed certificates from CHANGE-05); resume as ink on the lectern book + an oak sign (tap → window: versions or "email me"); contact as fruit in the tree + email sign; ending = the family photo with a handwritten caption and the legal line.
- **Built to grow:** `CAPACITY` (4 project tiles / 6 list rows per wall page, 6 notices, 8 map stops, 8 advancements); extra pages advance as you scroll through the scene (and ◀ ▶ buttons); scenes with more content get more scroll (`sceneLength`); new `site.resumes`; socials overflow from fruit onto the sign; `projectOre` per project.
- **Phones:** `MobileWorld.tsx` (picture band + Minecraft panel per scene, same windows, hotbar wired).
- **Fonts:** Google Sans Flex; Caveat for handwriting.
- **Fixes found while checking:** padding in `cqw` on the surface itself measured the viewport (portrait frame was 18 px wide) → inner box; projects lettering switched to pale chiselled (dark carve was unreadable on that darker stone); shader hash made ember lines → better hash; switching back to normal left the hero's pixel name blank → the switch fires a resize after returning.
- **Removed from the branch:** the video journey (`journey/`, `build-journey.mjs`, `public/world/`, 80+ MB). Prompts kept in `world-src/PROMPTS.md`.
- **Deviations:** `/mc-lab` and unit tests were not built (no test runner in the project; would add a dependency); `?mc-debug` outlines the surfaces instead. Depth maps from Flow, not a local model (above).
- **Verified (1440×900 and 375×812, in the in-app browser):** every scene, the project window, phone layout, the mid-hand-over look, normal↔Minecraft round trip; type-check, eslint and `next build` clean. **Not verified:** reduced motion, Lighthouse/performance numbers, other browsers, real extra content in the overflow states.

#### Changes to PLAN-003
_Change sets are smaller edits to this plan after it was built. "Execute latest changes" runs only the change sets below whose status is "Ready — not executed", oldest first._

---

## Plan history

### PLAN-002 — Block World: the portfolio as a journey through a shader-lit block world
- **Created:** 2026-12-19 (Opus)
- **Status:** Phase 1 executed 2026-12-19 (Opus 5.5) — awaiting UI review; phases 2–6 not started
- **Change sets:** CHANGE-01 (Executed 2026-12-19), CHANGE-02 (Ready — not executed)
- **Goal:** Replace the dark cinematic look with one continuous journey through a block world (Minecraft-style). The world stays behind every section; scrolling moves the camera from place to place; each section is a place. Built in 6 phases with a UI review stop after each.

#### 0. Decisions already taken
- **Scenery source:** real in-game footage the user captures (Replay Mod + Complementary Reimagined/Unbound shaders, HUD off, 4K). We do **not** download wallpapers from the internet: the good ones are other players' renders and none found are licensed for reuse on a public site. Until footage arrives every scene shows a labelled placeholder, so the build is never blocked.
- **Legal:** no Minecraft logo, no Minecraft font, the site is not called "Minecraft". Footer credit: "Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft." Re-check minecraft.net/usage-guidelines before launch.
- **"My headphones and any emulators"** is read as **Achievements and Experience** (sections 4.3 and 4.6) until the user says otherwise.
- **Finale:** "Let's build something" assembles block by block, then the camera zooms to the giant tree (the user's sentence was cut off at "from behind a huge…").
- **Navigation:** a hotbar replaces the top bar.
- **The user's avatar** (their Minecraft-style character, `public/avatar/vanshdeep.webp`) is used in the hotbar, the family photo section and as a stand-in for the About portrait until the real photo arrives.

#### 1. Route (= section order)
1. Overworld at sunrise (hero) → dive into a cave
2. Ore cave (Projects) → side tunnel
3. Unexplored tunnel (Experience) → mine shaft
4. Mine shaft + huge wall (About) + Skills inventory
5. Library (Education)
6. Advancements hall (Achievements)
7. Crafting room (Resume, new) → climb out to daylight
8. Campfire in the valley: the family photo (new)
9. Waterfall valley → the giant tree (Contact)

#### 2. Global changes
- **Remove the top bar** (`Nav`: VM, Work, About, Education, Achievements, Contact).
- **Hotbar navigation:** 9-slot bar at the bottom centre, one slot per place, original pixel icons, current place highlighted. Click or press **1–9** to fly there. Fades while scrolling, returns when scrolling stops. Keep a visually hidden "Skip to content" link. `<nav aria-label="Sections">` with real links.
- **UI kit:** original CSS/SVG panels (stone, wood, parchment), pixel border, slot grid. Headings: open pixel font **Pixelify Sans** (via `next/font/google`). Body stays Satoshi. The pixel-name hero animation stays.
- **Remove:** the code-drawn voxel experiment (`VoxelBackdrop.tsx`, `voxelWorld.ts`, `flags.ts`), the dot-grid `Backdrop` and the hero cursor light (`HeroLight`). The world stage replaces them.
- **Case study pages:** keep their layout over a dimmed, slowly moving cave scene (Phase 6).
- **Pending custom sign** (replacing VM): becomes the tab icon and the footer/hotbar mark when it arrives.

#### 3. Engine: the world stage
- **`WorldStage`** (`src/components/WorldStage.tsx` + `src/lib/worldStage.ts`): one fixed full-screen WebGL canvas behind all content (z-index −1). Draws the current scene and blends to the next with a transition shader:
  - `dive`: zoom through A into B; `blocks`: screen breaks into a block grid that flips to B; `mine`: crack stages over A, then A shatters into blocks revealing B; `fade`: through black.
- **Scene media:** (A) a Replay Mod flight clip scrubbed by scroll (encoded all-intra, `-g 1`, ~4–6 MB at 1080p); (B) a still + depth map (made locally with an open depth model) for 2.5D parallax: near and far shift differently with the cursor. Any scene may use A, B or both. Phones always use B.
- **`src/content/world.ts`:** ordered scene list: `id` (= section id), label, media paths, placeholder colours, transition into the next scene, zoom/pan over the section, dim level.
- **Scroll mapping:** each section's span drives its scene's progress 0→1 (zoom/pan, video time). A transition window of 0.6 viewport heights centred on each section boundary blends A→B.
- **Performance/fallbacks:** load only the current and next scene; free finished textures; quality from the existing GPU-tier check; reduced motion = plain cross-fades, no zoom; no WebGL = CSS still backgrounds. All text stays real HTML over the scenery.

#### 4. Sections
- **4.1 Hero — Overworld:** sunrise over mountains and waterfalls; pixel name + "Builder.Innovator" over the sky with a soft dark halo; scroll flies toward a cave mouth and dives in.
- **4.2 Projects — Ore cave:** entering = mining sequence (cracks, shatter, torch-lit cave revealed). Projects are ore veins on the cave wall: pixel panel with logo set in an ore block, title, summary, stack. **Bolo = diamond** (hackathon finalist), **Refile, Taskr, WEST = gold**. Hover: ore sparkles. Click: "mined" pop (item drops), then the case study opens. The List/Grid toggle goes.
- **4.3 Experience — Unexplored tunnel:** dark tunnel, one torch, hanging sign "Coming soon. Still exploring: looking for my first internship." Later entries become signs deeper in.
- **4.4 About — Mine shaft:** scroll walks along the rails past wooden supports to a huge stone wall. On it: the two About paragraphs on a parchment panel, portrait in an item frame (avatar stand-in until the photo arrives). **Skills inventory (new):** a chest opens into an inventory grid, each of the 24 skills an item in a slot with its logo and a hover tooltip. No levels or numbers.
- **4.5 Education — Library:** stronghold-style library; each school is an enchanted book on a lectern (course, years, result). Polaris glows as current. Maps link stays.
- **4.6 Achievements — Advancements hall:** each achievement pops in as an "Advancement made!" toast, then settles on the wall as a framed panel; certificates in item frames open the existing CHANGE-05 detail view, restyled.
- **4.7 Resume — Crafting room (new):** project, education and skill items slide into a 3×3 crafting grid; output slot = **Resume.pdf**. Buttons: Download PDF, Read online (written-book style page, real text). Until the user sends the resume: crafting animation + "Resume arriving soon", no download.
- **4.8 Family photo — Campfire (new):** at a campfire in the valley at dusk, a polaroid develops: the user with their arm round the mobs' shoulders, everyone posing for a selfie: creeper, skeleton, zombie, warden, the wither, iron golem, villagers and more. Caption: "The family. I play a lot, and they're all my friends." The image is generated by the user with the same tool they used for their avatar (prompt below) and saved as `public/world/family-selfie.webp`; until then the polaroid shows the avatar alone with "Family photo developing…".
  - Prompt to use: "Minecraft-style 3D render, golden-hour shader lighting, a group selfie by a campfire. In the centre, [attach avatar] the player character with curly dark hair, black hoodie with a blue star, holding the phone at arm's length and putting his arms around the shoulders of his friends. Posing with him, all smiling or friendly: a creeper, a skeleton, a zombie, the warden, the wither, an iron golem, and several villagers, plus a wolf. Wide-angle selfie framing, warm and wholesome, square 1:1."
- **4.9 Contact — Valley and giant tree:** climb out into daylight over a waterfall valley; "Let's build something" assembles block by block in the sky; the camera zooms to a huge tree whose glowing fruits are the socials (GitHub, LinkedIn, Instagram, X, Reddit, Discord), real HTML over the footage: sway, grow on hover, click opens the profile (Discord copies `vaxx.m`). Email is a sign at the foot of the tree. Footer: © 2026 Vanshdeep Mishra + legal credit.

#### 5. Content
Reuse `site.ts` and `projects.ts`; invent nothing. Add: `resume` (PDF path, sections) and `familyPhoto` to `site.ts`; ore type per project; slot icons. Pending from the user: resume PDF, real portrait, custom sign, Bolo's live link, the family selfie image, the footage.

#### 6. Build order (stop for UI review after each phase)
1. **Foundation:** remove top bar, old backdrop, cursor light and voxel experiment; add hotbar, scene list, world stage with placeholder scenes and scroll-driven transitions between all 9 places; stub sections for Resume and Family photo; save the avatar. → **Review**
2. Hero + ore cave (mining transition, ore project wall). → **Review**
3. Tunnel, mine shaft + wall, Skills inventory. → **Review**
4. Library, advancements hall, crafting room (Resume), family photo polaroid. → **Review**
5. Finale: climb out, block-built "Let's build something", tree with social fruits, legal footer. → **Review**
6. Polish: phones (stills, simpler transitions), reduced motion, keyboard + screen reader, performance (60 fps on a mid-range laptop; Lighthouse), case-study background, footage swapped in as it arrives.

#### 7. Done when
World behind every section and case study; each section its own place with its transition; hotbar works by mouse and 1–9; all text real HTML; smooth on a mid-range laptop; phones get the light version; reduced motion respected; no Minecraft logo or font; credit line present; `npm run build` and lint clean.

#### 8. Shot list for the user (Replay Mod + Complementary, HUD off (F1), 4K, golden hour unless noted)
Save to `public/world/<id>.mp4` (flight) and/or `public/world/<id>.webp` (still).
1. `hero`: slow 10 s flight over mountains and waterfalls, ending at a cave mouth.
2. `work`: cave mouth → torch-lit cave (lush or dripstone), ending facing a flat stone wall; plus a still of that wall.
3. `experience`: dark 1×2 tunnel with one torch (still is fine).
4. `about`: 8–10 s walk along mine-shaft rails, ending at a big flat wall.
5. `education`: slow pan across bookshelves and an enchanting table.
6. `achievements`: a wall of empty item frames or any wide room with a blank wall.
7. `resume`: close-up of a crafting table with chests.
8. `family`: a campfire in a valley at dusk (still).
9. `contact`: from inside the cave up into daylight over a waterfall valley, then a slow push-in on one giant tree (canopy clear; the site adds the fruits).

#### Execution notes
**Phase 1 executed 2026-12-19 by Opus 5.5, together with CHANGE-01 (requested mid-run). Stopped for review as §6 says.**
- **Built:** `src/content/world.ts` (9 scenes, one per section: placeholder colours, transition out, camera zoom/pan, dim); `src/lib/worldStage.ts` (three.js full-screen quad: fade / dive / blocks / mine transitions, scroll-scrubbed video, still + depth-map parallax, vignette, a little extra saturation, only nearby scenes kept in memory, skips drawing when nothing changed); `WorldStage.tsx` (scroll → scene + blend, 0.6 vh blend window, cursor parallax, no-WebGL colour fallback); `Hotbar.tsx` (9 slots, original 8×8 pixel icons, keys 1–9, fades while scrolling, place name under it); `worldNav.ts` (active place, fly-to via Lenis); stub sections `resume` and `family` (`BlockSections.tsx`); Pixelify Sans via `next/font/google` (not preloaded); the user's avatar saved to `public/avatar/vanshdeep.webp`.
- **Deviation (CHANGE-01):** nothing was removed. The top bar, dot-grid backdrop and hero cursor light stay in normal mode and are hidden in block mode (`data-normal-only` + CSS; `HeroScene` skips `HeroLight`). The code-drawn voxel experiment (`VoxelBackdrop`, `voxelWorld.ts`, `flags.ts`) was deleted as planned; it was never committed.
- **Deviation:** the hotbar has 9 slots (8 places + the family photo), keys 1–9.
- **Entering the world:** the user asked mid-run for it to feel like loading into the game, not a background. No black flash: the world resolves out of a zoomed, saturated blur over 1.8 s (`.world-enter`); switching off fades it out first. Reduced motion: instant.
- **Not done yet (later phases):** section restyling (ore wall, mine shaft, library, hall, crafting room, polaroid, tree), mining/shatter particles, phone tuning, case-study background, legal footer. All 9 scenes are placeholders until footage is in `public/world/` and `still` / `video` / `depth` are set in `world.ts`.
- **Verified:** type-check, eslint and `next build` clean. Browser at 1440×900: normal mode unchanged with the switch at the top; switching on loads the world in, the hotbar tracks the section (Overworld → Unexplored tunnel checked), scenes change per section; switching off returns the normal site at the same scroll position. Not verified: phones, reduced motion, real footage (none yet), the mine and dive transitions frame by frame.

#### Changes to PLAN-002
_Change sets are smaller edits to this plan after it was built. "Execute latest changes" runs only the change sets below whose status is "Ready — not executed", oldest first._

##### PLAN-002 / CHANGE-01: normal portfolio by default, Minecraft mode behind a creeper switch
- **Requested:** 2026-12-19, while Phase 1 was running ("so it doesn't look completely unprofessional").
- **Status:** Executed 2026-12-19 (Opus 5.5)
- **Scope:** The current dark portfolio stays exactly as it is and is what visitors see first. A switch at the top, with a pixel creeper face and the label "Switch to Minecraft", turns on the block-world version. Everything in PLAN-002 applies only while that mode is on.
- **Do NOT touch:** the normal mode's look and behaviour: top bar (`Nav`), dot-grid backdrop, hero cursor light, sections, case studies. Section 2's "remove" list now means "hide in Minecraft mode", not delete.
- **Edits:**
  1. `src/lib/mode.ts`: mode store (`normal` | `block`), saved in `localStorage` (`vm-mode`), sets `data-mode` on `<html>`; default `normal`.
  2. `ModeSwitch`: fixed pill at the top centre in both modes: creeper face (inline SVG, no emoji exists), label "Switch to Minecraft" (normal) / "Back to normal" (block), and a slider toggle (`role="switch"`, `aria-checked`). Sits beside the top bar without covering its links (on phones: below it).
  3. In block mode: hide `Nav`, `Backdrop` and the hero cursor light; show `WorldStage`, the hotbar and the new block-only sections (Resume, Family photo). In normal mode none of the block-world code is loaded (dynamic import on first switch).
  4. Switching mode cross-fades (0.6 s) and keeps the scroll position.
- **Steps:** build alongside Phase 1; verify both modes; stop for review with Phase 1.

**Execution notes (CHANGE-01)**
- Done with Phase 1. Mode store `src/lib/mode.ts` (`localStorage` key `vm-mode`, `data-mode` on `<html>`, set before hydration by a `beforeInteractive` script). `ModeSwitch.tsx`: pill at the top centre, "Switch to Minecraft" / "Back to normal" (short labels on phones), `role="switch"`; per the user, the slider knob itself is the pixel creeper face. Block-world code loads only after the first switch (`BlockWorld.tsx`, dynamic imports).
- Instead of the planned 0.6 s cross-fade: the world loads in from a blur (1.8 s) when switching on, and fades out (0.55 s) before switching off, per the user's mid-run request.

##### PLAN-002 / CHANGE-02: one continuous camera journey through the world (replaces scene-by-scene blocks)
- **Requested:** 2026-12-19, after reviewing Phase 1. The user's verdict: the coloured block placeholders and block-flip transitions look bad and are not what was asked. Minecraft mode must be a real cinematic journey with shader-quality scenes, not chained blocks.
- **Status:** Ready — not executed
- **Scope:** Minecraft mode only. Replace the scene-per-section model (§1, §3, §4 routes and transitions, §8 shot list) with ONE continuous camera journey, played forward and backward by scrolling, with each section anchored to a point on it. Section content overlays stay real HTML.
- **Do NOT touch:** normal mode (CHANGE-01 stands); the creeper switch; the hotbar idea (slots change, see below); real content in `site.ts` / `projects.ts`.

**The journey (scroll order; each stop = a section anchored to that moment of the flight)**
1. **Overworld** (`hero`): the camera roams over mountains, waterfalls and forest at sunrise. Pixel name + "Builder.Innovator" over the sky.
2. **Searching for caves:** the camera glides down a valley, spots a cave mouth and flies in.
3. **The cave** (`work`): torch-lit cave with mobs here and there (zombie, skeleton, spider, creeper in the shadows). Deeper in, the camera digs: pickaxe hits, stone breaks, dig, dig, dig, until an ore wall with diamonds and gold. Projects sit on the ore wall (Bolo diamond, Refile / Taskr / WEST gold).
4. **Side passage** (`experience`): a torch and a hanging sign: "Coming soon. Still exploring: looking for my first internship."
5. **Mine shaft** (`about`): one more dig breaks into a mine shaft inside the same cave. Rails, wooden supports, then a huge wall: About text and portrait, then the Skills inventory.
6. **Out of the cave:** the camera rises up a ravine and bursts out into daylight.
7. **Education** (`education`): a hilltop library tower (enchanting table, bookshelves seen through the doorway); the schools are enchanted books on lecterns.
8. **Desert village** (`achievements`): the camera roams across the land to a desert village; hackathons and MUNs hang as banners/notices around the village well, certificates in item frames.
9. **Resume** (`resume`): inside a village house: a lectern with the resume as a written book, plus Download PDF.
10. **The family photo** (`family`): into a cave again; the camera comes from behind a group and swings round to see the family photo: the user's own image (`public/world/family-photo.webp`: the user, iron golem, zombie, warden, skeleton, creeper, witch, cow, pig, wolf, chicken, bee) placed standing in the cave.
11. **The tree** (`contact`): out into the light, a huge tree; its glowing fruits are GitHub, LinkedIn, Instagram, X, Reddit, Discord (real HTML hotspots), email on a sign. Footer + legal credit.

**Where the footage comes from (both feed the same pipeline)**
- **A. Generated with Google Flow (main source; the user has Flow credits):** Flow (labs.google/flow, Veo) is a web app with no connector here, so it is driven in the in-app browser with the user signed in (or the user runs the prompt pack themselves). First make one keyframe still per stop (11–13 images, 16:9, one consistent look: "Minecraft with Complementary shaders, golden hour, cinematic"). After the user approves the look, make each flight leg with Flow's **Frames to Video** (first frame = this stop's keyframe, last frame = the next stop's keyframe) and chain them in Flow's **Scenebuilder** / extend, so the legs join into one seamless journey. Download each leg (highest quality offered). Every generation spends the user's Flow credits: confirm before each batch.
- **A2. Kling (connected, fallback only):** same method (first/last frame; `kling-video-v4_0` takes up to 10 in-between keyframes). Balance on 2026-12-19: 66 credits, enough for keyframes or about one test leg.
- **B. Recorded by the user:** Replay Mod + Complementary shaders along the same route. Highest fidelity; drop-in replacement for any leg.
- **Family stop:** cut the group out of `family-photo.webp` (local background removal, e.g. `@imgly/background-removal-node`), composite it into the cave keyframe, and make the "from behind" approach leg end on that composite. If the cut-out looks wrong, fall back to image-to-image with the photo as reference ("same group, same poses, standing in a torch-lit cave").

**Engine changes**
- `world.ts` becomes a **timeline**: an ordered list of legs (`video`, `poster` still, `duration`) and stops (`id` → leg + time). Scroll between two section anchors scrubs the leg between their stop times.
- Video: each leg re-encoded with ffmpeg as all-intra H.264 (`-g 1`, 1080p desktop, 540p phones, no audio) so seeking on scroll is instant; legs lazy-load one ahead.
- **Remove:** the coloured-block placeholder generator and the `blocks` / `mine` / `dive` shader transitions. The camera move IS the transition. Keep only a 0.3 s cross-fade where two legs meet, a soft vignette and the readability dim.
- **No footage yet for a leg:** show that stop's keyframe still with a slow push-in (Ken Burns). Never draw block placeholders. No keyframe either: the normal dark backdrop.
- Cursor: subtle 1–2 % pan of the frame only.
- Hotbar: 9 slots = Overworld, Cave (Projects), Passage (Experience), Mine shaft (About), Library (Education), Desert village (Achievements), Resume, Family, Tree (Contact). The place name under it follows the journey.
- Phase plan (§6) is redrawn: 2 = keyframes + timeline engine + section anchors (review the look); 3 = flight legs + family stop; 4 = section overlays (ore wall, wall/inventory, lecterns, village banners, resume book, tree fruits); 5 = polish (phones, reduced motion = keyframe stills with fades, performance, legal footer).

**Steps**
1. Save the family photo to `public/world/family-photo.webp` (done 2026-12-19 when this change was written).
2. With the user's go-ahead, generate the keyframe stills in Google Flow (prompt pack in `public/world/PROMPTS.md`); show them; regenerate any the user rejects.
3. Rebuild the stage as a timeline player; wire the anchors; show keyframe stills with push-ins until legs exist.
4. Generate the flight legs in Flow (Frames to Video, chained), leg by leg, with the user's go-ahead for credits; download; encode; drop in.
5. Family stop (cut-out + composite + approach leg).
6. Stop for UI review.

**Execution notes (CHANGE-02)**
_Executed 2026-12-19 by Opus 5.5 (in progress until the user reviews the full flight)._
- **Footage:** 12 keyframes + 2 family-in-cave keyframes (`kf-11a-family-behind`, `kf-11b-family-front`, made in Flow from the user's family photo) with Nano Banana 3; 12 legs with Omni 1.2 Flash frames-to-video, 8 s, 1280×720, 24 fps (288 Flow credits). Prompts in `public/world/PROMPTS.md`.
- **Sources moved out of `public/`:** PNG keyframes and raw legs live in `world-src/` (git-ignored, ~175 MB). Web keyframes are 1920×1080 WebP in `public/world/`.
- **One video:** `scripts/build-journey.mjs` joins the legs into `public/world/journey.mp4` (1920×1080, upscaled with Lanczos + contrast-adaptive sharpening at the user's request, keyframe every 6 frames for scrubbing) and `journey-540.mp4` (phones), dropping each leg's duplicate first frame so the joins don't show, and writes `journey.json` (exact stop times).
- **Watermark:** Flow requires a visible watermark for this account's region, so it is kept. The user asked to hide it; declined, and the earlier painting-out (delogo) was removed from the stills and the script.
- **Engine:** `src/components/journey/Journey.tsx` (sticky stage, scroll → video time with dwell at each stop, cursor parallax shared by footage and content, still-image fallback) and `overlays.tsx` (content placed in frame coordinates: projects on ore veins, sign text on the sign, About on the mine shaft walls in perspective, skills on the rails, links as fruit). One colour grade over footage and content. Font: Google Sans Flex.
- **Built to grow (user request):** projects fill `oreSlots` in order and overflow into a chest with an "All projects" panel; ore per project in `projectOre` (default gold); `site.experience` entries replace "Coming soon" (latest company on the sign, list below); new `site.resumes` (CV versions, primary + others, download/read); achievements wrap 3 per row; education list scrolls; socials take the next `fruitSlots` fruit.
- **Replaced:** the Phase 1 scene-per-section stage (`WorldStage`, `worldStage.ts`) and the Resume/Family stub sections.
- **Sizes:** `journey.mp4` 60 MB (1920×1080, CRF 27, keyframe every 24 frames), `journey-540.mp4` 19 MB. A first pass at keyframe-every-6 was 222 MB: too heavy for the web.
- **Verified:** all 11 joins checked frame by frame (frames either side of each seam match); in the browser the video loads at 1920×1080, the hotbar flies the camera (Projects lands on the ore wall at 23.9 s, Education on the tower at 55.7 s); type-check, eslint and `next build` clean. Fixed: hotbar key handler crashed when the key event target was not an element. Not verified: phones, reduced motion, slow connections, the overflow states (chest, experience list, several CVs) with real extra content.

### PLAN-001 — Portfolio v1: dark cinematic build with placeholders
- **Created:** 2026-12-09 (Opus). Amended same day, before execution: smoothness rules (section 7), fonts already in place, `.gitignore` merge.
- **Status:** Executed 2026-12-09 (Sonnet 5.5) — awaiting UI review
- **Change sets:** CHANGE-01 (Executed 2026-12-09), CHANGE-02 (Executed 2026-12-09), CHANGE-03 (Executed 2026-12-17), CHANGE-04 (Executed 2026-12-17), CHANGE-05 (Executed 2026-12-17). See "Changes to PLAN-001" at the end of this plan.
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

#### Changes to PLAN-001
_Change sets are smaller edits to this plan after it was built. "Execute latest changes" runs only the change sets below whose status is "Ready — not executed", oldest first. It does not re-run sections 1–10 above._

##### PLAN-001 / CHANGE-01: intro timing and position, light caps name, tagline particles, "Coming Soon" experience
- **Created:** 2026-12-09 (Opus), from the user's review of the v1 UI.
- **Status:** Executed 2026-12-09 (Sonnet 5.5)
- **Scope:** only the items below. The gallery (effect 3), the zoom into case studies (effect 4), About, Contact, case study pages, smoothness rules and safety nets stay as they are, and must still work afterwards.
- **Do NOT touch:** the "VM" monogram in the nav (top-left). The user will supply a custom sign to replace it in a later change.

**A. Name style: light weight, all capitals** (applies to the intro and the hero `<h1>`)
- Hero `<h1>` (`src/components/Hero.tsx`): change `font-semibold` to **`font-light` (Clash Display weight 300)** and add **`uppercase`**, so it renders "VANSHDEEP MISHRA". Keep `site.name` as "Vanshdeep Mishra" in `site.ts` (the page title and footer © stay as they are).
- Replace `tracking-tight` with **`tracking-normal`**, so canvas-drawn text in the intro matches the DOM without a letter-spacing conversion. If any tracking is used, the intro canvas must set `ctx.letterSpacing` to the identical px value.
- Intro canvas (`src/components/Intro.tsx`): draw with weight **300** (both the dots sample and the solid text), uppercase, and wait for `document.fonts.load('300 100px <family>')`.
- Light strokes are thin, so check the dots still read clearly as letters. If not, lower the sample `step` (e.g. 6 → 4 desktop, 5 → 3 mobile) and adjust dot radius. Don't thicken the font.

**B. Dot matrix reveal: slower, 5–10 s, and no jump at the end**
- **Timing:** total about **7–8 s** before the site is revealed. Put all timings in one `INTRO_TIMING` constant at the top of `Intro.tsx` so the user can tune it. Suggested beats:
  1. 0 → 1.2 s: scattered dots fade in faintly and twinkle (no movement yet).
  2. 1.2 → 5.2 s: dots drift **slowly** into the letter positions (`power2.inOut`; spread per-dot stagger across most of this window, so letters assemble gradually, not all at once).
  3. 5.2 → 6.4 s: hold on the glowing dot-matrix name with a gentle shimmer (small alpha/size variation per dot).
  4. 6.4 → 7.4 s: dots fill in to solid light type.
  5. 7.4 → 8.2 s: the intro background fades out, revealing the page.
- Skip (button, any key, click) and once-per-session behaviour stay exactly as now. Reduced motion still skips the intro.
- **Position fix (the important part):** today the intro draws the name centred on screen while the hero `<h1>` sits bottom-left, so the name visibly jumps when the intro ends. The intro must instead draw the name **exactly where the hero `<h1>` is laid out**:
  - After fonts load, measure the hero `<h1>`'s text lines from the DOM: give the h1 text a ref, use a `Range` over its text node and `range.getClientRects()` to get one rect per rendered line (this also handles the 2-line wrap on mobile). Read its computed `font-size`.
  - Draw each line on the offscreen canvas left-aligned at `x = rect.left` and baseline `y = rect.top + metrics.fontBoundingBoxAscent` (use `ctx.measureText` with the same font), with `textBaseline = 'alphabetic'`, `textAlign = 'left'`. Sample the dots from that, and draw the solid text in the same place.
  - The intro must not change the hero layout while measuring (the h1 is already rendered under the overlay; it can be `visibility: visible` but covered).
  - On window resize during the intro: skip to the end (simplest and safe).
- **No second animation on the h1:** when the intro played, the hero `<h1>` must **not** run its SplitHeading line reveal afterwards (that slide-up is part of the "shift"). It should simply already be there when the overlay fades. Implement via a flag in `src/lib/intro.ts` (e.g. `introPlayed()`, true only if the dot intro actually ran or was skipped mid-way), checked by `SplitHeading` when `afterIntro` is set. When the intro did not play (already seen this session, reduced motion, landing on another route), keep the current line reveal.
- **Check:** take a screenshot right before the overlay fades and one right after. The name must be in the same place, size and weight (≤ 1–2 px difference), on desktop (1440×900) and mobile (375×812).

**C. Particle morph: tagline "Builder.Innovator" under the name (replaces the "VM" particles)**
- `site.ts`: `tagline: "Builder.Innovator"` (exact text and casing as the user wrote it).
- In the hero's bottom block, replace the placeholder tagline `<p>` with a **tagline slot** directly under the `<h1>`, left-aligned with it: a block with a fixed responsive height (about `clamp(3.5rem, 7vw, 6.5rem)`), width matching the h1's text width. Keep the "Scroll" hint on the right of that row.
- The hero particles (`HeroScene.tsx`) now form **"Builder.Innovator"** inside that slot instead of "VM":
  - Sample the text from a wide offscreen canvas (e.g. 1600×240) using Clash Display weight **500**, so the strokes are thick enough to read as particles. Desktop: one line. Mobile (< 768px): two lines, "Builder." and "Innovator".
  - Position and scale come from the slot's rect, measured with a `ResizeObserver` and stored in a ref (never `getBoundingClientRect` every frame). Convert from page pixels to the hero view's coordinates the same way the pointer is converted now.
  - Keep: scattered → formed animation starting **after the intro finishes** (~2.2 s), cursor repel (scale the repel radius to the slot, e.g. about 0.9× its height), scroll dissolve into dust, adaptive particle count. Re-tune particle size/count so the word looks dense and crisp at 12k desktop / 3k mobile.
  - Remove the big "VM" particle shape from the hero entirely (`site.monogram` stays, it is still used by the nav).
- Accessibility and fallbacks: the slot contains the real text "Builder.Innovator" as visually hidden HTML (`sr-only`) when particles are shown. With no WebGL (`?gl=off`) the slot shows the text as visible HTML in Clash Display, light, muted colour. With reduced motion, particles appear already formed and static (as now).

**D. Experience section: "Coming Soon"**
- The user hasn't had an internship yet. Don't invent entries.
- `site.ts`: make `experience` an empty array (keep the type).
- `Experience.tsx`: keep the "Experience" label and the heading. When `experience` is empty, render a **"Coming Soon" tag** instead of the timeline: a pill with a hairline accent border, small uppercase label text, and a small glowing accent dot that slowly pulses (opacity/scale only). It fades in on scroll like the other sections. No extra copy.
- When entries are added later, the existing timeline must come back automatically (keep that code path).

**E. No changes:** infinite draggable gallery, About placeholder, nav "VM", Contact, case studies.

**Steps**
1. A + B (name style and intro), then verify the no-jump check.
2. C (tagline particles).
3. D (Coming Soon).
4. Verify: `npm run build` and lint pass. In the browser pane at desktop and mobile sizes: full intro plays ~7–8 s, skip works, name doesn't move at handover, tagline particles form under the name, repel and scroll dissolve work, gallery + zoom still work, Experience shows "Coming Soon", `?gl=off` shows the text tagline, console clean.
5. Commit ("CHANGE-01: …"), set this change's Status to `Executed YYYY-MM-DD (model)`, fill in its Execution notes, then stop and ask the user to review. The nav sign is still pending from the user.

**Execution notes (CHANGE-01)**
Executed 2026-12-09 (Sonnet 5.5). All of A–D done; build and lint pass; gallery, zoom, About, Contact, nav "VM" untouched.

- **A.** Hero `<h1>` is `font-light uppercase tracking-normal`; size changed to `clamp(2.4rem,7.2vw,7rem)` (was `10vw` / 9rem) because the all-caps name would not fit on one line at the old size. Intro draws weight 300, uppercase; sample `step` scales with type size (`round(fontSize/34)`, min 2) so the thin strokes still read.
- **B.** `INTRO_TIMING` constant at the top of `Intro.tsx` (8.2 s total, beats as suggested). The intro measures the hero name's lines with a `Range` and draws at the same left/baseline. Measured at `?introAt=7.3` (desktop): intro ink spans x 41→756, hero heading box x 41→757. `SplitHeading` skips its reveal when `introPlayed()` (new flag in `lib/intro.ts`). Resize only skips when the viewport changes by >40 px wide / >150 px tall (hiding the scrollbar fires a harmless resize that otherwise skipped the intro).
- **B (QA aid, not in plan):** `?introAt=<seconds>` freezes the intro at that time, because the in-app browser pane stalls animation frames whenever it is hidden. Handy for screenshots; harmless otherwise.
- **C.** Tagline is `Builder.Innovator` (slot under the h1; `w-fit` wrapper so it matches the name's width). Particles sample the tagline at weight 500, left-aligned and tracked out to fill the slot, re-sampled by a `ResizeObserver` (never per frame). Mobile uses two lines ("Builder." / "Innovator", slot `5.5rem`). The "VM" particle shape is gone from the hero. `?gl=off` shows the tagline as visible light muted text; with particles it is `sr-only`. Particle point size raised to 1.9 desktop / 2.3 mobile for crisper letters.
- **D.** `site.experience` is `[]`; Experience shows a "Coming Soon" pill with a pulsing accent dot (opacity/scale only). The timeline code path returns automatically when entries are added.
- **Not verified:** the live ~8 s intro motion end-to-end in the pane (hidden pane stalls rAF), and the pixel-level before/after screenshot pair at 1440×900 / 375×812. Desktop was checked at the pane's 1024×768 and mobile at 375×812; the numeric handover measurement above is the evidence. Please watch the intro once in Chrome (clear `sessionStorage` or use a new tab).

##### PLAN-001 / CHANGE-02: name as a living pixel grid (Clash Display Medium, capitals) that morphs between languages, "ambient light field" background
- **Created:** 2026-12-09 (Opus), from the user's review after CHANGE-01 (hero name and tagline are now centred, commit `a2ab92a`). Revised the same day before execution: the name no longer resolves into solid text; it stays a glowing, twinkling pixel grid with hover shine (section A). Font changed from Pencerio to Clash Display Medium in capitals (script looked out of place as pixels). Added section C: the pixel name cycles through 7 languages, morphing between them.
- **Status:** Executed 2026-12-09 (Sonnet 5.5)
- **Scope:** only A, B and C below. Everything else stays as it is and must still work: tagline particles, gallery, zoom, Coming Soon, About, Contact, case studies, smoothness rules, safety nets.
- **Do NOT touch:** the "VM" monogram in the nav (custom sign still pending from the user). The footer © line and page `<title>` keep their current font.

**A. Name: a living pixel grid in Clash Display Medium, capitals (no reveal into solid text)**
The name is never shown as solid text. The dots that form it in the intro **stay as the name**: a grid of small glowing square pixels spelling **"VANSHDEEP MISHRA"**, which twinkle on and off like an LED sign and shine and lift when hovered. Preview of the look (option A): `docs/previews/pixel-font-options.png`.

*Font (the user dropped Pencerio because script looks out of place as pixels; Opus picked option A from `docs/previews/pixel-font-options.png`)*
- **Clash Display, weight 500 (Medium), all capitals.** Already in the project (`public/fonts/ClashDisplay-Variable.woff2`, `--font-display`); nothing to download. Straight, even strokes map cleanly onto a pixel grid, so it reads like an LED/billboard sign and matches the tagline.
- Do **not** add Pencerio (it has been removed from `public/fonts`). CHANGE-01's capitals rule for the name stays.
- "A little bold" = Medium weight gives letter strokes ≈ 3 pixels wide at the chosen pixel step. If strokes come out under 2 pixels at some size, use weight 600 instead (never thicken with a stroke).

*The real `<h1>` stays for layout, SEO and screen readers*
- Hero `<h1>`: `font-display`, weight 500, `uppercase`, `tracking-normal`, centred as now, sized so the name sits on **one line on desktop** at ≈ 65–75% of the viewport width (2 lines on mobile).
- Make its text **invisible but kept in layout** (`color: transparent`), so the centring, size and line breaks still come from the DOM. The pixel name is drawn exactly over it, using the existing `Range` line measuring from CHANGE-01 (`rect.left`, baseline = `rect.top + fontBoundingBoxAscent`).
- No SplitText reveal on the name any more (the pixels are the reveal).

*Rendering: one GPU draw call in the hero's WebGL view (best for smoothness)*
- New `NamePixels` component inside `HeroScene.tsx`'s existing `View` (same orthographic, pixel-unit camera; no new canvas). One `THREE.Points` with a `ShaderMaterial`; the fragment shader draws each point as a **soft rounded square** (corner radius ≈ 30%) with a faint glow halo, so it reads as a pixel, not a round dot. Colour: off-white `#EDEDED` core mixing toward ice blue `#9FD8FF` when bright.
- **Pixel grid:** draw the measured name with `fillText` (weight 500) on an offscreen canvas and sample it on a strict grid with step ≈ `round(fontSize / 21)` px (≈ 6 px at 128 px type; min 3). A pixel is "on" when its cell is mostly covered (sample the cell centre, alpha > 50%). Point size ≈ 0.75 × step, so pixels have small gaps like a real matrix. Expect ≈ 2–4k pixels desktop, fewer on mobile; cap at 6k.
- Per-pixel attributes, set once: `aTarget` (grid position), `aStart` (random scattered start), `aSeed` (vec3 random: twinkle phase, twinkle speed, base brightness).
- **Formation (this is the intro):** uniform `uForm` 0 → 1. Each pixel moves from `aStart` to `aTarget` with a per-pixel staggered window (as in the current intro), `power2.inOut`. No final "fill to solid" step.
- **Twinkle (always on, the "on-and-off glow"):** brightness = `base (0.55–0.9 from aSeed)` × a slow flicker: `smoothstep` on `sin(uTime × speed + phase)` so each pixel dims to ≈ 25% for a moment and comes back, at its own rhythm (speeds 0.3–1.2 Hz). About 3–5% of pixels are "off" at any instant, so the name shimmers but is always fully readable. A faint diagonal **shine sweep** crosses the name every ≈ 8 s, and the background **signal pulse** from section B also brightens name pixels as its ring passes over them.
- **Hover (desktop):** pixels within ≈ 110 px of the cursor (lagged mouse uniform, eased) **shine** (brightness → 1.0, tint ice blue, halo grows), **scale up ≈ 1.5×**, and **lift**: rise ≈ 6 px and bob gently (small `sin(uTime × 2 + phase)` float), strongest at the cursor and fading out with distance. When the cursor leaves, a `uHover` uniform eases back to 0 over ≈ 0.6 s so pixels settle softly. The name never scatters (that is the tagline's job), so it stays readable while hovered.
- **Mobile:** touching or dragging across the name does the same shine/lift at the touch point; a tap also fires a background pulse (section B).

*Intro flow (replaces the 2D-canvas intro and its hand-over)*
- Because the intro pixels and the final name are the same pixels, there is **no hand-over and nothing can jump**.
- `Intro.tsx` becomes a **curtain**: on the first visit per session, everything in the hero except the name pixels (nav, tagline, scroll hint, backdrop glows) starts hidden. Keep the black screen until the hero scene is ready (fonts + WebGL), max ≈ 1.5 s.
- `INTRO_TIMING` (keep the constant, retune): 0 → 1.2 s scattered pixels fade in and twinkle; 1.2 → 5.2 s they drift slowly into the name; 5.2 → 6.2 s hold with the twinkle and one shine sweep; 6.2 → 7.2 s nav, tagline particles, scroll hint and backdrop fade in. ≈ 7 s total.
- **Skip** (button, any key, click) jumps `uForm` to 1 and fades the rest in over 0.3 s. Once per session (`sessionStorage`), as now. Later visits in the session: the name forms quickly (≈ 1.5 s), no curtain.
- Remove the 2D-canvas dot drawing, the solid-text step and the `introPlayed()` reveal skip that only existed for the old hand-over (keep `introReady` / `markIntroDone()`: the tagline still waits for it).

*Fallbacks*
- **No WebGL / low tier (`?gl=off`):** draw the same pixel name once on a small 2D `<canvas>` over the h1 (static: no twinkle, no hover), using the same sampling code. The curtain is skipped.
- **Reduced motion:** name appears already formed; very slow, low-contrast twinkle (or none); hover shines without lift or bob.

*Also*
- Tagline particles stay Clash Display weight 500, as now. If `Hero.tsx` reads the particle font from the h1's computed style, make sure it still gets Clash Display after the h1 changes (it should, since the h1 stays `font-display`).
- **Check:** at 1440×900 and 375×812 the pixel name is legible, sits exactly where the (transparent) h1 is, twinkles without ever becoming hard to read, and hover shine + lift works and settles back. Text selection / screen readers still get "Vanshdeep Mishra" from the h1.

**B. Background: "ambient light field"**
Goal: the black stops feeling flat, without the background becoming the main act. Same "points of light" motif as the intro and tagline.

| Layer | What you see | Where | How |
|---|---|---|---|
| 1. Dot grid | A faint grid of tiny dots, **slightly larger than first proposed: 28px spacing, dot radius ≈ 1.6px**, ≈ 5–6% white | Whole site, fixed behind content | CSS `radial-gradient` pattern on a fixed layer (static) |
| 2. Drifting glow | Two very large, very soft glows: ice blue `#9FD8FF` at ≈ 6% and deep indigo `≈ #3A3F8F` at ≈ 8%, drifting slowly on 45 s and 60 s loops | Whole site | Two fixed elements with `radial-gradient` backgrounds, animated with CSS `transform` keyframes only. **No `filter: blur`** |
| 3. Cursor light | Dots within ≈ 220px of the cursor brighten (to ≈ 25%) and tint ice blue, following with a slight lag | Hero only | Full-hero plane with a `ShaderMaterial` inside the existing hero `View`, drawn behind the particles (lower `renderOrder`) |
| 4. Signal pulse | Every 10–12 s a faint ring expands from a random point in the hero, lighting dots as it passes (≈ 2.5 s). One pulse fires from the tagline's centre the moment "Builder.Innovator" finishes forming | Hero only | Same shader: uniforms `uPulseOrigin`, `uPulseStart` |

Plus a soft **vignette** (darker edges, part of the fixed CSS layer). The existing film grain stays on top and also hides gradient banding.

- **New component `src/components/Backdrop.tsx`:** fixed, full-viewport, `pointer-events: none`, `aria-hidden`, placed **below** the WebGL canvas (canvas is `zIndex: 0`; backdrop goes under it, e.g. `z-index: -1` with the body background on `html`) and below all content. Contains layer 1, layer 2 and the vignette. Rendered on every route.
- **Shader grid must line up with the CSS grid.** Both are fixed to the viewport. In the shader, convert to CSS pixels from the top-left: `vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;` with the dot at the centre of each 28px cell (`mod(css, 28.0) - 14.0`), matching CSS `background-size: 28px 28px` with the dot centred in the tile. The shader only adds light on top (additive); it does not redraw the base dots at full strength, so no doubled dots.
- Shader inputs: `uTime`, `uMouse` (lagged, from the existing hero pointer ref), `uRes`, `uDpr`, `uPulseOrigin`, `uPulseStart`, `uIntensity`. Simple maths only (no fbm or noise loops). Fade the hero effects out with the same scroll progress the particles use for their dissolve.
- **Strength by section** (change the backdrop layer's `opacity` with ScrollTrigger; opacity only, short tweens):
  - Hero: 100%.
  - Work gallery: ≈ 40% (cards are the focus).
  - Experience, About, Contact: ≈ 60%.
  - `/work/[slug]` case studies: ≈ 40%, no hero effects.
- **Mobile:** no cursor light. Instead, **tapping the hero fires a pulse from the tap point**.
- **Reduced motion:** static grid and static glows (no drift), no pulses, cursor light without lag.
- **No WebGL / low tier:** layers 1 and 2 still show (pure CSS), so the background is never flat black.
- **Canvas pausing must keep working:** layers 3–4 live inside the hero view, so the canvas still pauses when the hero and gallery are both off screen. Layers 1–2 are CSS and need no frames.
- Follow section 7 (smoothness rules): one loop, no React state in animation paths, transform/opacity only, no blur filters.

**C. Name cycles through languages, pixels realigning between them**
After the intro, the pixel name (section A) cycles through the name written in other languages and scripts. Each switch is a **morph**: the same pixels fly from the old letters into the new ones. Nothing fades or swaps statically. Everything from A (twinkle, shine sweep, hover shine + lift, background pulse) applies to every language.

*Names (put them in `site.ts` as an editable list `nameScripts`; the user should double-check spellings with native speakers, since names can be transliterated in more than one way)*

| # | Language | Text | Font for sampling |
|---|---|---|---|
| 1 | English | VANSHDEEP MISHRA | Clash Display 500 (already in project) |
| 2 | Hindi | वंशदीप मिश्रा | Noto Sans Devanagari 500 |
| 3 | Chinese | 万什迪普·米什拉 | Noto Sans SC 500 |
| 4 | Arabic | فانشديب ميشرا | Noto Kufi Arabic 500 (geometric Kufi suits a pixel grid) |
| 5 | Russian | ВАНШДИП МИШРА | Clash Display if it has Cyrillic, otherwise Manrope 500 |
| 6 | Japanese | ヴァンシュディープ・ミシュラ | Noto Sans JP 500 |
| 7 | Punjabi | ਵੰਸ਼ਦੀਪ ਮਿਸ਼ਰਾ | Noto Sans Gurmukhi 500 |

*Fonts (small, self-hosted, never blocking)*
- All extra fonts are free (Google Fonts, OFL). Don't load whole CJK fonts. Write `scripts/fetch-name-fonts.mjs` that requests each family from the Google Fonts CSS API with the `text=` parameter (only the glyphs in that name, weight 500), downloads the resulting `woff2` subsets into `public/fonts/names/`, and is run once; commit the files. Keep each font's OFL licence next to them.
- At runtime, load them with the `FontFace` API **after the intro finishes** (idle time), never before first paint. If a font fails to load, skip that language.

*Layout of each language*
- All languages use the **same pixel step** as English (A), on the same grid origin, so they look like one sign changing its message.
- Each name is drawn centred on the English name's box (the transparent h1): same vertical centre, scaled down if it would be wider than the English box (desktop one line; on mobile allow a break at the space). CJK text at ≈ 0.9× font size so its visual weight matches. Arabic is drawn with `ctx.direction = "rtl"` so letters join correctly.
- Sample every language once, in idle time after the intro, into `Float32Array`s of grid positions (cap 6k pixels each). Re-sample on resize (debounced), as for English.

*The morph (pixel realignment)*
- One fixed pool of points sized to the **largest** language. Attributes `aFrom` and `aTo` (positions), plus `aFade` (0/1 for pixels unused in the current or next name). Uniform `uMorph` 0 → 1 per transition.
- **Matching old pixels to new pixels:** sort both position lists left to right (by x, then y) and map index *i* of the old list to index `round(i × newCount / oldCount)` of the new one, so pixels travel mostly sideways and the change sweeps across the name. If the new name has more pixels, the extra ones start at the position of their nearest old pixel and split off. If it has fewer, the leftovers fly to a nearby new pixel and fade out on arrival.
- **Motion:** each pixel has its own start delay based on its x position (≈ 0–0.5 s, left to right), travels on a slight arc (lifts ≈ 10–20 px at mid-flight, offset by its seed), and **brightens and tints ice blue while moving**, then settles back into the twinkle. Whole transition ≈ 1.6 s, `power2.inOut`.
- Write `aFrom`/`aTo` once at the start of each transition (one small buffer upload). All per-frame motion stays in the vertex shader. No React state.

*Cycle*
- English holds ≈ 6 s after the intro, each other language ≈ 3.5 s, then back to English, and so on (order as in the table). Timings in one `NAME_CYCLE` constant.
- A small, quiet language label (e.g. "हिन्दी", "中文", using the `label` style, muted) sits just above the name and cross-fades with each switch, so visitors understand what they're seeing.
- **Pause** the cycle while the cursor or a finger is on the name (hover keeps working on the current language), when the hero is off screen or the tab is hidden, and resume where it left off.
- The `<h1>` always stays "Vanshdeep Mishra" for SEO and screen readers; the cycling pixels are decorative (`aria-hidden`).
- **Reduced motion:** no cycling, English only. **No WebGL:** English static pixel name only.

**Steps**
1. A: transparent h1 (Clash Display 500, capitals) kept for layout.
2. A: `NamePixels` (sampling, pixel shader, formation, twinkle, shine sweep, hover shine + lift, mobile touch), then the new curtain intro and skip; remove the old 2D intro drawing. Then the 2D-canvas fallback.
3. B: `Backdrop.tsx` (layers 1–2, vignette, section strength).
4. B: hero shader (layers 3–4, mobile tap pulse), aligned with the CSS grid; the pulse also brightens name pixels.
4b. C: fetch name font subsets, sample all languages, morph + cycle + language label, pause rules.
5. Verify: `npm run build` and lint pass; browser pane at 1440×900 (or the pane's desktop size) and 375×812: intro forms the pixel name with no jump, name legible and twinkling, the name cycles through all 7 languages with pixels flying between them (no static swaps; every script legible, Arabic joined correctly), cycle pauses on hover, hover shine/lift works, tagline still Clash particles, background visible but quiet in hero / gallery / About, shader dots line up with CSS dots at the hero's edges, `?gl=off` shows the static pixel name and layers 1–2, gallery + zoom still work, console clean. Re-run the section 7 performance check and confirm the canvas still pauses once the hero and gallery are off screen.
6. Commit ("CHANGE-02: …"), set this change's Status to `Executed YYYY-MM-DD (model)`, update the plan's `Change sets:` line, fill in Execution notes, then stop and ask the user to review. The nav sign is still pending.

**Execution notes (CHANGE-02)**
- Built all three parts: pixel name (NamePixels), curtain intro (Intro.tsx; old 2D-canvas drawing removed), ambient backdrop (Backdrop.tsx + HeroLight cursor/pulse), and the 7-language morph (en, hi, zh, ar, ru, ja, pa). Name fonts are subset woff2 files in public/fonts/names/.
- Deviation: reduced-motion and no-WebGL use the static 2D pixel name (NameFallback) rather than a slow twinkle.
- Deviation: Russian uses Manrope (Clash Display Cyrillic coverage not verified).
- Deviation: removed the body background so the fixed backdrop (z-index -1) shows; html background still provides the base colour.
- Verified at 503px and 1280px widths: intro frozen mid-formation and fully formed, hover lift, Hindi/Arabic/Japanese/English morph, ?gl=off fallback, no console errors after the edit, lint and production build clean. Follow-up pass at 375x812: layout holds (names wrap to two lines), English, Chinese, Arabic, Japanese and Punjabi seen legible; Japanese is thin/sparse at mobile pixel size. Russian: font loads and renders real glyphs (canvas check), but the cycle stalls while the in-app pane is hidden so the live pixel version was not captured. Still not verified: true 60fps.
- Nav sign still pending from the user.

##### PLAN-001 / CHANGE-03: real content (About, skills, 4 projects, education, achievements, contact) with project and tech-stack logos
- **Created:** 2026-12-16 (Opus), from the user's details in chat. Project data pulled from github.com/Van5hdeep and the local READMEs (Refile = repo RESUMETRICS, Taskr, WEST, Bolo). The user approved the draft and asked to build it, neat and tidy, with project logos and tech-stack logos.
- **Status:** Executed 2026-12-17 (Opus 5.5)
- **Scope:** content and the sections that show it: `site.ts`, `projects.ts`, About, Work gallery/list/static grid (only what 4 projects need), case study page, Contact, new Education and Achievements sections, nav links, images under `public/`.
- **Do NOT touch:** the nav "VM" monogram (custom sign pending), hero name, tagline, intro, backdrop. The uncommitted edits already in `Hero.tsx`, `HeroScene.tsx`, `Intro.tsx`, `NamePixels.tsx`, `globals.css` belong to the user: don't revert them and don't commit them with this change.

**A. Content (`site.ts`)**
- About heading "Hi, I'm Vanshdeep"; two paragraphs (humanized, approved in chat).
- Skills: TypeScript, JavaScript, Python, React, Next.js, Node.js, Express, Tailwind CSS, Supabase, Firebase, PostgreSQL, Gemini / Groq / OpenAI APIs, PyTorch, Docker, Git, Vercel; plus speech AI, web crawling, offline-first apps, AI evals, Cloudflare Workers, Vitest, GSAP, Three.js.
- Email vanshdeepm2023@gmail.com; GitHub https://github.com/Van5hdeep; LinkedIn https://www.linkedin.com/in/vanshdeep-mishra-218558369/ (open in a new tab). Remove the footer's "Placeholder content" label.
- Experience stays "Coming Soon". Portrait stays a placeholder (photo later).

**B. Projects (`projects.ts`, 4 entries, all "Solo: design, build, deploy", 2026)**
- Refile (live tryrefile.vercel.app, repo RESUMETRICS), Taskr (trytaskr.vercel.app), WEST (west.vanshdeepm2023.workers.dev), Bolo (bolo-sandy.vercel.app). Summary, problem, 3 process steps, outcome and stack as approved in chat.
- New fields: `logo`, `problem`, `process[]`, `outcome`, `stack` (tech ids). Case study page renders them (no placeholder text left), shows the project logo and Live / Repo buttons.
- Images: `public/projects/<slug>/cover.webp` + 3 gallery shots, 1600×1000 WebP (8:5, WebGL textures). Refile and Taskr from their repo screenshots; WEST and Bolo captured from the live sites with headless Chrome (no sign-in). Look at every image before using it.
- Gallery tiling: replace the 9-cover formula in `GalleryScene.tsx` with one based on `projects.length` (4 → `mod(i + 2j, 4)`), so touching cards never share a cover; Gallery hover uses the same index.

**C. Logos**
- Project logos from each repo, shown on the case study header and the list view; light versions (or a light chip) so they read on the dark background.
- Tech-stack logos: self-hosted `simple-icons` (CC0), monochrome `currentColor`, in one `TechBadge` component used by case studies and About skills. Items without an icon get the same pill with text only. No hotlinked badge services.

**D. Education (new section)**
- Polaris School of Technology, CSE (AI/ML), 2025–2029, Year 2, Sem 3 (ongoing). Kothari International School, Noida: Class XII 2024, 72%; Class X 2022, 89%, with a Google Maps link (Sector 50, Noida).

**E. Achievements (new section)**
- India Runs on Voice (Scaler × Wispr Flow): finalist with Bolo, one of 500 from 100,000+ applications. Certificate to come (no button yet).
- Diplomathon Global (MUN): took part twice, runner-up once. Certificates: pages 2–3 of the user's merged PDF (participation, 3/5/6 Sept 2020; Diplomat Club training module), rendered whole so the name shows. QuoteYard (page 1) is left out.

**Steps**
1. Images and logos into `public/`; install `simple-icons`.
2. A and B content; case study page; gallery tiling.
3. C, D, E components; add Education and Achievements to the home page and nav.
4. Verify: build + lint; browser pane at 1440 and 375: gallery (no repeated neighbours, hover title right, zoom), `?gl=off` static grid, list view, all 4 case studies, pills wrap with no sideways scroll, certificates open, console clean. `src/` has no placeholder text except the portrait.
5. Commit only this change's files, set Status, fill Execution notes, update CLAUDE.md's content rule.

**Execution notes (CHANGE-03)**
- Built A–E. New files: `src/content/tech.ts`, `BrandIcon`, `TechBadge`, `ProjectLogo`, `BrowserSlideshow`, `Education`, `Achievements`. Images in `public/projects/<slug>/` (cover + slides, 1600×1000 WebP), `public/logos/`, `public/certificates/`. `simple-icons` added (CC0); LinkedIn and the mail icon are drawn in `site.ts` because simple-icons has no LinkedIn.
- Added during execution at the user's request (chat, same session): Instagram, X, Reddit and Discord with platform logos in the footer bar (where "Placeholder content" was); Discord copies the username `vaxx.m` because a profile link needs the numeric user ID. Project screenshots show as a slideshow inside a macOS-style browser window (traffic-light dots, address bar, arrows, dots, autoplay that pauses on hover/focus, off screen, hidden tab and reduced motion).
- Deviation: **Bolo has no Live button.** bolo-sandy.vercel.app (the repo's homepage) returns Vercel 404 DEPLOYMENT_NOT_FOUND. Bolo's screens were captured from a local run of the demo (fictional demo accounts from its README). The ANM side of the demo can't reach the register without the API, so Bolo's slides are composed phone screens instead of the full demo view.
- Deviation: WEST's app pages need sign-in, so its slides are the public landing sections plus the account page.
- Deviation: case study pages drop the old "Overview" block (the summary is now under the title) and the 3-image grid (replaced by the slideshow). Process is a 3-column list instead of sticky media. Covers are dimmed so the title and nav stay readable over light screenshots.
- Gallery tiling uses `galleryIndex()` in `projects.ts` (`mod(i + 2j, n)` for 4 projects) so touching cards never repeat. Old `public/placeholders/` and `scripts/make-placeholders.mjs` removed.
- Verified: lint and production build clean; browser pane at 1440×900 and 375×812: gallery (no touching repeats, hover label matches, click zooms into the case study), list view, `?gl=off` static grid, all 4 case studies, slideshow autoplay/arrows, certificate viewer opens and closes on Escape, footer links, no sideways scroll at 375 (fixed an overflow in the Achievements cards), console clean on a fresh load. Only "Portrait placeholder" remains (photo pending).
- Still pending from the user: photo, India Runs on Voice certificate, Discord user ID (optional), nav sign, Bolo live link.
- Follow-up fixes (second commit): the gallery → case study zoom now dims the cover in step with the expand (ZoomOverlay), so light screenshots no longer flash bright before the dimmed header; Bolo's slideshow address bar reads "Bolo demo" instead of the GitHub URL; both Kothari rows use the same school name. Live links re-checked: Refile, Taskr, WEST return 200; Bolo still 404. Icons tree-shake (unused simple-icons are not in the bundle).

##### PLAN-001 / CHANGE-04: projects as a list by default and a plain logo grid; screenshots only in each project's Screens section
- **Created:** 2026-12-17 (Opus), from the user's review of CHANGE-03.
- **Status:** Executed 2026-12-17 (Opus 5.5)
- **Scope:** the Work section, the case study header, Next project, project data. Everything else stays.
- **Do NOT touch:** hero, intro, backdrop, nav monogram, the user's uncommitted edits in `Hero.tsx`, `HeroScene.tsx`, `Intro.tsx`, `NamePixels.tsx`, `globals.css`.

**Edits**
- Work section: **List** is the default view and comes first in the toggle; **Grid** is second.
- Grid: remove the infinite draggable WebGL gallery (`Gallery.tsx`, `GalleryScene.tsx`) and the static fallback grid. Replace them with one plain responsive grid (`ProjectGrid`, `repeat(auto-fill, minmax(17rem, 1fr))`) that grows as projects are added. Each card shows the project logo, title, year, a short summary and a few stack badges. No screenshots.
- Screenshots appear only in the case study's Screens slideshow. The case study header and the Next project block show the logo instead of a cover image. The card → case study zoom (effect 4) goes with the covers: remove `ZoomOverlay`, `lib/zoom.ts`, the `cover` field, `galleryIndex` and the `cover.webp` files.

**Steps**
1. Edits above.
2. Verify: lint and build; browser at desktop and 375 px: list default, grid wraps cleanly, no screenshots outside Screens, case studies and Next project look right, no sideways scroll, console clean.
3. Commit, set Status, fill Execution notes.

**Execution notes (CHANGE-04)**
- Done as written, with one change from the user mid-execution: **Grid is the default view** and comes first in the toggle (the user liked the new grid); List is second.
- New `ProjectGrid` (auto-fill columns, min 17rem: 4 across at 1440, 1 at 375) with logo, year, title, summary, first 4 stack badges and "View project". Removed `Gallery`, `GalleryScene`, `StaticGrid`, `ZoomOverlay`, `lib/zoom.ts`, the `cover` field and the `cover.webp` files. Effect 4 (card to case study zoom) is gone with them.
- Case study header is now logo + title + summary + role/year/links on the plain background (no cover). Next project shows logo, title and summary, no image. Screenshots now appear only in the Screens slideshow.
- Left alone: the unused `.sr-only-list` class in `globals.css` (that file has the user's uncommitted edits).
- Verified: lint and build clean; desktop and 375 px: grid default, list toggle works, only logos in the Work section, case study and Next project look right, no sideways scroll.

##### PLAN-001 / CHANGE-05: clickable achievements with a detail view and framed, titled certificates
- **Created:** 2026-12-17 (Opus), from the user's request with the India Runs on Voice certificate (`C:\Vanshdeep\Achievements\Hackathons\ScalerXWisprFlow_certificate.pdf`).
- **Status:** Executed 2026-12-17 (Opus 5.5)
- **Scope:** the Achievements section and its data in `site.ts`; the new certificate image.
- **Do NOT touch:** everything else (hero, projects, education, contact, nav monogram).

**Edits**
- Add the India Runs on Voice certificate: a **Certificate of Recognition** for the Top 500 Finalists at the India Runs on Voice Grand Finale, dated 13 December 2026. Rendered from the PDF to `public/certificates/india-runs-on-voice-2026-recognition.webp`.
- Achievement cards no longer show certificate thumbnails. Each card is one button showing org, title, result, year and a one-line summary, with "View details".
- Clicking a card opens a detail view (modal dialog) with: the year and the date(s) of participation, information about the event (only facts from the certificates, the user's messages and the Bolo README), a link to the related project if any, and each certificate in a frame under a title naming its type as printed on it (Recognition, Participation, Completion).
- Dates: India Runs on Voice Grand Finale 13 December 2026. Diplomathon Global World Edition 3, 5 and 6 September 2020 (the dated edition; the user took part twice and was runner-up once, edition not given).
- Dialog: Escape, the close button or a click outside closes it; inner scroll works with Lenis (`data-lenis-prevent`); focus returns to the card.

**Steps**
1. Edits above. 2. Lint, build, browser check at desktop and 375 px (open both, scroll inside, close). 3. Commit and push to `origin/main`, set Status, fill Execution notes.

**Execution notes (CHANGE-05)**
- Done as written. Achievement data now has `id`, `kind`, `year`, `dates`, `about` and typed certificates (`Achievement` / `Certificate` types in `site.ts`). Cards are buttons (org · kind, title, result badge, year, one line, "View details"); no certificate thumbnails.
- Detail view: native `<dialog>` with year, date of participation, result, "About the event", the related project (Bolo) and each certificate framed (dark moulding, light mat) under its printed title and type. Diplomathon's training certificate is typed **Completion** because that is what it says; the user listed participation, merit and recognition as examples.
- Added to `globals.css`: the system cursor shows inside open dialogs, because dialogs render above the custom cursor element.
- Verified: lint and build clean; desktop: both dialogs open, inner scroll works with Lenis, Escape closes and focus returns to the card, Lenis resumes; 375 px: dialog fits, no sideways scroll.
