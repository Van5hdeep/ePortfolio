/**
 * Minecraft mode (PLAN-003): a scroll journey through high-quality stills.
 *
 * Each scene is a 2K still (public/mc/<file>.webp, plus @2x) and a depth map (public/mc/d-<file>.webp,
 * white = near). Scenes declare SURFACES: the 4 corners (percent of the 16:9 frame: top-left, top-right,
 * bottom-right, bottom-left) of an empty surface in the picture. Content is mapped onto them in perspective.
 *
 * To grow: content comes from site.ts / projects.ts. Capacity and overflow rules live with each section;
 * a new section is one entry here + one component in src/components/mc/sections.
 */
export type Pt = [number, number];
export type Quad = [Pt, Pt, Pt, Pt];

export type SceneId = "hero" | "work" | "experience" | "about" | "education" | "achievements" | "resume" | "contact" | "family";

export type Scene = {
  id: SceneId;
  file: string; // base name in public/mc
  place: string; // shown under the hotbar
  slot: string; // hotbar label
  /** Scroll length of the section, in viewport heights (sections with more content grow, see sections). */
  length: number;
  /** Where the camera pushes in when leaving this scene (percent of frame). */
  focus: Pt;
  /** Camera while you scroll through the scene: [zoom, pan x, pan y] at the start and end (pan in frame fractions, + = image moves right/down). */
  cam: { from: [number, number, number]; to: [number, number, number] };
  /** Scene light (r,g,b) used to tint glows and highlights on the content. */
  light: string;
  /** Click-to-zoom: the point (percent of frame) to centre on and the camera zoom to reach. */
  zoom?: Record<string, { at: Pt; scale: number }>;
  /** Empty surfaces in the picture, by name. */
  surfaces: Record<string, Quad>;
};

export const scenes: Scene[] = [
  {
    id: "hero", file: "kf-01-overworld", place: "Overworld at sunrise", slot: "Overworld", length: 1.6,
    focus: [52, 55], light: "255,214,160", cam: { from: [1.02, 0, 0], to: [1.12, 0, 0.02] },
    surfaces: { sky: [[18, 10], [82, 10], [82, 44], [18, 44]] },
  },
  {
    id: "work", file: "sc-projects-wall", place: "The cave gallery", slot: "Projects", length: 2.4,
    focus: [50, 47], light: "255,180,110", cam: { from: [1.05, 0, 0.04], to: [1.32, 0, 0.06] },
    surfaces: { wall: [[32.5, 20], [67.5, 20], [69.5, 74], [30.5, 74]] },
  },
  {
    id: "experience", file: "sc-experience-board", place: "The workshop", slot: "Experience", length: 1.8,
    focus: [50, 50], light: "255,190,120", cam: { from: [1.04, 0, 0], to: [1.28, 0, 0.03] },
    surfaces: { board: [[33.5, 37.5], [66.5, 37.5], [66.5, 62.5], [33.5, 62.5]] },
  },
  {
    id: "about", file: "sc-about-wall", place: "The great wall", slot: "About", length: 2.2,
    focus: [50, 52], light: "235,220,200", cam: { from: [1.02, 0, 0], to: [1.1, 0, 0.02] },
    zoom: { text: { at: [62.7, 54.1], scale: 2.5 }, stack: { at: [31, 54.9], scale: 2.5 } }, // each panel can fill the screen
    // corners measured on the 2000×1125 picture, just inside the stone frames (the pillars lean a little with the camera)
    surfaces: {
      portrait: [[27.6, 41.1], [35.3, 41.1], [34.75, 68.8], [26.3, 68.8]],
      text: [[49.8, 41.2], [74.65, 41.2], [76.4, 66.2], [49.8, 66.2]],
    },
  },
  {
    id: "education", file: "sc-education-map", place: "The map room", slot: "Education", length: 1.9,
    focus: [50, 50], light: "255,205,140", cam: { from: [1.03, 0, 0], to: [1.12, 0, 0.02] },
    surfaces: { map: [[18.8, 21], [86, 21], [91.6, 77.6], [6, 77.6]] },
  },
  {
    id: "achievements", file: "sc-achievements-hall", place: "The achievements hall", slot: "Achievements", length: 2.0,
    focus: [50, 45], light: "255,200,120", cam: { from: [1.04, 0, 0], to: [1.26, 0, 0.04] },
    surfaces: { wall: [[35.2, 23], [64.8, 23], [64.8, 67], [35.2, 67]] },
  },
  {
    id: "resume", file: "kf-10-resume-room", place: "A village house", slot: "Resume", length: 1.6,
    focus: [34, 60], light: "255,200,140", cam: { from: [1.03, 0, 0], to: [1.14, 0.02, 0] },
    surfaces: { book: [[28, 57], [40, 55], [41, 63], [29, 66]], wall: [[46, 22], [60, 22], [60, 41], [46, 41]] },
  },
  {
    id: "contact", file: "kf-12-tree", place: "The giant tree", slot: "Contact", length: 1.8,
    focus: [40, 35], light: "255,210,140", cam: { from: [1.03, 0, 0], to: [1.1, 0, 0.03] },
    surfaces: {},
  },
  {
    id: "family", file: "sc-family-2k", place: "The family", slot: "Family", length: 1.6,
    focus: [50, 55], light: "255,200,140", cam: { from: [1.1, 0, 0], to: [1.0, 0, 0] },
    surfaces: {},
  },
];

/** Ore per project on the cave wall (presentation only). Not listed = gold. */
export const projectOre: Record<string, "diamond" | "gold" | "emerald"> = { bolo: "diamond" };

/** Hanging fruit in the giant tree (kf-12), in the order social links take them. Overflow goes on the sign. */
export const fruitSlots: Pt[] = [
  [20, 15], [39, 19], [51, 15], [59, 31], [81, 22], [64, 41], [29, 33], [72, 12], [46, 38],
];

export const sceneSrc = (s: Scene) => ({
  small: `/mc/${s.file}.webp`,
  large: `/mc/${s.file}@2x.webp`,
  depth: `/mc/d-${s.file}.webp`,
});
