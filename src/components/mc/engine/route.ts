/** The walk: camera keys between and at the nine stops. s = progress (whole numbers are stops). `tall` is used on portrait screens. */
type V = [number, number, number];
export type Key = { s: number; at: V; look: V; tall?: V; tallLook?: V; tallFov?: number };
export const KEYS: Key[] = [
  { s: 0, at: [49, 17, 226], look: [48.5, 28, 176], tall: [49, 17, 229], tallLook: [48.5, 31, 176], tallFov: 100 },
  { s: 0.4, at: [48.5, 15.7, 206], look: [48.5, 20, 186] },
  { s: 0.65, at: [48.5, 15.7, 190], look: [48.5, 16.2, 172] },
  { s: 0.85, at: [48.5, 15.8, 175], look: [44, 16.8, 164] },
  { s: 1, at: [47, 16.9, 165], look: [36, 17.4, 165], tall: [57, 17.4, 165], tallLook: [36, 18, 165] },
  { s: 1.25, at: [48.5, 15.8, 153], look: [48.5, 16, 136] },
  { s: 1.6, at: [48.5, 15.8, 136], look: [51, 16, 122] },
  { s: 2, at: [50, 16.2, 123.5], look: [66, 16.8, 123.5], tall: [47, 16.4, 123.5] },
  { s: 2.4, at: [48.5, 15.8, 114], look: [45, 17, 105] },
  { s: 3, at: [50, 18, 105.5], look: [36, 18.8, 105.5], tall: [54, 18, 105.5] },
  { s: 3.35, at: [48.5, 15.8, 93], look: [48.5, 16.6, 82] },
  { s: 3.6, at: [48.5, 15.8, 87], look: [49, 16.6, 78] },
  { s: 4, at: [45.5, 17, 79.5], look: [57, 17.8, 79.5], tall: [42, 17, 79.5] },
  { s: 4.4, at: [48.5, 15.8, 73.5], look: [47, 16.8, 64] },
  { s: 5, at: [51, 17.2, 66], look: [39, 18.2, 66], tall: [56.6, 17.2, 66] },
  { s: 5.35, at: [48.5, 15.8, 57], look: [49, 16, 47] },
  { s: 6, at: [52, 16.4, 48.5], look: [66, 15.6, 48.5], tall: [48.5, 16.6, 48.5] },
  { s: 6.45, at: [48.5, 15.8, 42], look: [42, 19, 34] },
  { s: 7, at: [56, 17.5, 38], look: [32, 27, 34], tall: [55, 17.5, 38], tallLook: [31, 27, 34], tallFov: 92 },
  { s: 7.5, at: [48.5, 16.4, 34], look: [48.5, 17, 18] },
  { s: 8, at: [48.5, 17.9, 26.5], look: [48.5, 17.95, 14], tall: [48.5, 18, 28], tallLook: [48.5, 17.9, 14] },
];
export const STOPS = 9;
export const NAMES = ["Overworld", "Cave gallery", "Workshop", "Great wall", "Map room", "Achievements hall", "Village house", "Giant tree", "Campfire"];
/** Where each stop sits on the map (x, z), for waypoints. */
export const SPOTS: [number, number][] = [[48, 222], [40, 165], [62, 123], [35, 105], [53, 80], [43, 65], [63, 48], [31, 34], [48, 18]];
