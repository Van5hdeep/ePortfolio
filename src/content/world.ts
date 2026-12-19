/**
 * The Minecraft-mode journey (PLAN-002 / CHANGE-02): ONE continuous flight, scrubbed by scroll.
 *
 * Footage: 12 Flow legs (public/world/legs/leg-01.mp4 … leg-12.mp4) are joined by scripts/build-journey.sh into
 * public/world/journey.mp4 (+ journey-540.mp4 for phones) and public/world/journey.json (real stop times).
 * Until that exists the journey plays the keyframe stills with slow camera moves.
 *
 * Keyframe k sits at the START of leg k (leg k flies from keyframe k to keyframe k+1), so with 8 s legs
 * keyframe k is at (k - 1) × 8 s. Every leg ends on the exact frame the next one starts with: no visible cuts.
 */
export const LEG_SECONDS = 8;

export type Keyframe = { id: string; file: string };
export const keyframes: Keyframe[] = [
  { id: "kf-01", file: "/world/kf-01-overworld.webp" },
  { id: "kf-02", file: "/world/kf-02-cave-mouth.webp" },
  { id: "kf-03", file: "/world/kf-03-cave-mobs.webp" },
  { id: "kf-04", file: "/world/kf-04-ore-wall.webp" },
  { id: "kf-05", file: "/world/kf-05-passage.webp" },
  { id: "kf-06", file: "/world/kf-06-mineshaft.webp" },
  { id: "kf-07", file: "/world/kf-07-ravine-exit.webp" },
  { id: "kf-08", file: "/world/kf-08-library.webp" },
  { id: "kf-09", file: "/world/kf-09-desert-village.webp" },
  { id: "kf-10", file: "/world/kf-10-resume-room.webp" },
  { id: "kf-11a", file: "/world/kf-11a-family-behind.webp" },
  { id: "kf-11b", file: "/world/kf-11b-family-front.webp" },
  { id: "kf-12", file: "/world/kf-12-tree.webp" },
];

/** A stop: where the camera rests and a section lives. `kf` = the keyframe index the camera rests on. */
export type Stop = {
  id: "hero" | "work" | "experience" | "about" | "education" | "achievements" | "resume" | "family" | "contact";
  kf: number;
  place: string; // shown under the hotbar
  slot: string; // hotbar tooltip
  /** Light that falls on this stop's content, so it is lit like the scene around it. */
  light: string;
};

export const stops: Stop[] = [
  { id: "hero", kf: 0, place: "Overworld at sunrise", slot: "Overworld", light: "255,214,160" },
  { id: "work", kf: 3, place: "The ore cave", slot: "Projects", light: "255,176,96" },
  { id: "experience", kf: 4, place: "Side passage", slot: "Experience", light: "255,168,80" },
  { id: "about", kf: 5, place: "The mine shaft", slot: "About", light: "255,190,120" },
  { id: "education", kf: 7, place: "The library tower", slot: "Education", light: "255,220,170" },
  { id: "achievements", kf: 8, place: "Desert village", slot: "Achievements", light: "255,196,130" },
  { id: "resume", kf: 9, place: "A village house", slot: "Resume", light: "255,200,140" },
  { id: "family", kf: 11, place: "The family", slot: "Family", light: "214,160,255" },
  { id: "contact", kf: 12, place: "The giant tree", slot: "Contact", light: "255,210,140" },
];

/**
 * Places in the scenes where content can sit (percent of the 16:9 frame), in the order they fill up.
 * Add content in site.ts / projects.ts and it takes the next free place; overflow goes into a chest.
 */
export const oreSlots = [ // kf-04: veins on the cave wall
  { x: 38, y: 27 }, { x: 66, y: 24 }, { x: 25, y: 62 }, { x: 74, y: 64 }, { x: 50, y: 47 },
];
/** Ore per project (presentation only). Anything not listed is gold; the hackathon finalist is diamond. */
export const projectOre: Record<string, "diamond" | "gold" | "emerald"> = { bolo: "diamond" };
export const fruitSlots = [ // kf-12: hanging fruit in the canopy
  { x: 20, y: 15 }, { x: 39, y: 19 }, { x: 51, y: 15 }, { x: 59, y: 31 }, { x: 81, y: 22 }, { x: 64, y: 41 },
  { x: 29, y: 33 }, { x: 72, y: 12 }, { x: 46, y: 38 },
];

/** Scroll lengths, in viewport heights. */
export const DWELL_VH = 110; // resting at a stop
export const VH_PER_SECOND = 13; // travelling: scroll per second of flight

export type Timeline = { duration: number; times: number[] }; // times[k] = time of keyframe k in the video
export const defaultTimeline: Timeline = {
  duration: (keyframes.length - 1) * LEG_SECONDS,
  times: keyframes.map((_, k) => k * LEG_SECONDS),
};
