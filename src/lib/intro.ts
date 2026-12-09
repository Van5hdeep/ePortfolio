// Resolves when the intro has finished or was never going to play. Hero animations wait on it.
let resolve!: () => void;
export const introReady: Promise<void> = new Promise<void>((r) => { resolve = r; });
let done = false;
let played = false;
export const markIntroDone = () => {
  if (done) return;
  done = true;
  resolve();
  window.dispatchEvent(new Event("intro:done"));
};
export const isIntroDone = () => done;
/** True only if the dot intro actually ran (or was skipped mid-way). The hero name must not re-animate then. */
export const markIntroPlayed = () => { played = true; };
export const introPlayed = () => played;
