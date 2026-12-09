# Portfolio 1 — Vanshdeep Mishra

Personal portfolio (dark cinematic, effects-led, project showcase). This folder is one of several portfolio experiments under `C:\Vanshdeep\PORTFOLIO\`.

## Plan → execute workflow (always follow)

Plans live in `planning.md`. Opus is used for planning, Sonnet (or another model) for coding, often in separate sessions, so `planning.md` is the shared source of truth.

**When the user asks for a plan:**
1. Write the plan in chat. Do not build anything.
2. End by asking: "Save this as the latest plan in planning.md?"
3. Only if the user says yes: give it the next ID (`PLAN-00N`), put it under `## Latest plan` with `Status: Ready — not executed`, and move the previous latest plan, unchanged, to the top of `## Plan history`.

**When the user says "execute latest plan" (in this or any other session):**
1. Read `planning.md` and execute ONLY the plan under `## Latest plan`. Never execute plans in `## Plan history`.
2. If its status already says Executed, ask the user before running it again.
3. Follow its steps in order. Don't rewrite the plan itself; record deviations and why under its `Execution notes`.
4. When finished, set its `Status:` to `Executed YYYY-MM-DD (model)` and fill in `Execution notes`.
5. Stop where the plan says to stop (e.g. hand over for UI review). Don't start new work that isn't in the plan.

## Content rule (until the user provides details)
Use placeholders for all content except the name "Vanshdeep Mishra". Don't invent projects, employers, bios or links.
