# Portfolio 1 — Vanshdeep Mishra

Personal portfolio (dark cinematic, effects-led, project showcase). This folder is one of several portfolio experiments under `C:\Vanshdeep\PORTFOLIO\`.

## Plan → execute workflow (always follow)

Plans live in `planning.md`. Opus is used for planning, Sonnet (or another model) for coding, often in separate sessions, so `planning.md` is the shared source of truth.

**When the user asks for a plan:**
1. Write the plan in chat. Do not build anything.
2. End by asking: "Save this as the latest plan in planning.md?"
3. Only if the user says yes: give it the next ID (`PLAN-00N`), put it under `## Latest plan` with `Status: Ready — not executed`, and move the previous latest plan, unchanged, to the top of `## Plan history`.

**When the user asks for changes to the current plan (after reviewing what was built):**
1. Write them as a change set under the latest plan's `#### Changes to PLAN-00N` section, named `PLAN-00N / CHANGE-NN` (next number), with `Status: Ready — not executed`, a scope line, what must NOT be touched, the concrete edits, steps, and an empty `Execution notes`.
2. If the user asked to save/add the changes, write them straight away. Otherwise draft them in chat and ask: "Save this as the latest change to PLAN-00N in planning.md?"
3. Add the change set's ID to the plan's `Change sets:` line.

There are two execution commands. Each works in this or any other session.

**"Execute latest plan":** run the whole plan.
1. Read `planning.md`. If there is no plan under `## Latest plan`, execute nothing and say so. Never execute plans in `## Plan history`.
2. Execute the whole latest plan: its sections, then any of its change sets still marked "Ready — not executed", oldest first.
3. If the plan's status already says Executed, ask the user before running it again.

**"Execute latest changes"** (also "execute latest change"): run only the pending change sets.
1. Read `planning.md`. Execute ONLY the change sets under the latest plan's `Changes` section whose status is "Ready — not executed", oldest first. Don't redo or alter anything else in the plan.
2. If there are no pending change sets, execute nothing and say so.

**For both commands:**
- Follow the steps in order. Don't rewrite the plan or change set itself; record deviations and why under its `Execution notes`.
- When finished, set the `Status:` of what you ran to `Executed YYYY-MM-DD (model)`, update the plan's `Change sets:` line, and fill in `Execution notes`.
- Stop where the plan or change set says to stop (e.g. hand over for UI review). Don't start new work that isn't in it.

## Branches (user, 2026-12-22)
`main` = normal version only (live on Vercel). `minecraft-mode` = normal + Minecraft. `windows-11` = normal + Windows 11. Shared or normal-site changes go to `main` first, then into the other two. `three-versions` (local) = all three merged. Each version plugs in at two places: `src/lib/mode.ts` (VERSIONS) and `src/components/Versions.tsx` (PAGES).

## Content rule
Real content is in `src/content/site.ts` and `src/content/projects.ts` (from CHANGE-03): About, skills, 4 projects (Refile, Taskr, WEST, Bolo, all built solo), education, achievements, contact and socials. Only use details the user gave or that come from their repos. Don't invent projects, employers, scores, bios or links. Experience shows "Open to internships" in the normal version (confirmed by the user 2026-12-22; no internship yet).

## Pending from the user
- A custom sign to replace the "VM" monogram in the nav (top-left). Don't change the nav monogram until it's provided. The browser tab icon (`src/app/favicon.ico`, `icon.png`, `apple-icon.png`) also shows "VM" in Clash Display; replace it with the sign at the same time.
- A photo for the About portrait (still a placeholder).
- Optional: Discord numeric user ID, to turn the copy-username button into a profile link.
