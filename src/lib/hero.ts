// Plain shared state between the intro (DOM) and the hero WebGL scene. No three.js import here, so the
// main bundle stays light. The scene reads these `{ value }` objects directly as shader uniforms.
export const nameU = {
  uForm: { value: 0 }, // 0 -> 1: pixels drift from scatter into the name
  uAppear: { value: 0 }, // 0 -> 1: scattered pixels fade in
  uReveal: { value: 0 }, // 0 -> 1: backdrop light effects fade in
  uSweep: { value: 0 }, // 0 -> 1: diagonal shine sweep across the name
};

let ready = false;
let resolveReady!: () => void;
export const sceneReady: Promise<void> = new Promise<void>((r) => { resolveReady = r; });
export const markSceneReady = () => { ready = true; resolveReady(); };
export const isSceneReady = () => ready;
