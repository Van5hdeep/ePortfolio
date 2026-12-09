// Resolves when the intro has revealed the page (or was never going to play). The tagline particles wait on it.
let resolve!: () => void;
export const introReady: Promise<void> = new Promise<void>((r) => { resolve = r; });
let done = false;
export const markIntroDone = () => {
  if (done) return;
  done = true;
  resolve();
  window.dispatchEvent(new Event("intro:done"));
};
export const isIntroDone = () => done;
