// Card -> case study zoom: a tiny pub/sub between triggers (gallery, grid) and <ZoomOverlay/>.
export type ZoomRect = { x: number; y: number; w: number; h: number };
export type ZoomRequest = { src: string; rect: ZoomRect; href: string };

let listener: ((r: ZoomRequest) => void) | null = null;
export const onZoom = (fn: ((r: ZoomRequest) => void) | null) => { listener = fn; };
export const startZoom = (r: ZoomRequest) => {
  if (!listener) return false;
  listener(r);
  return true;
};
