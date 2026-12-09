import type { NameScript } from "@/content/site";

/** Where the (transparent) hero h1 is laid out, in px relative to a reference element (the hero section). */
export type NameLayout = {
  lines: { text: string; left: number; top: number }[];
  fontSize: number;
  family: string;
  box: { cx: number; cy: number; w: number; h: number };
  step: number; // pixel grid step in px
  mobile: boolean;
};

export const MAX_PIXELS = 6000;

/** Measure the h1's rendered lines (one rect per line) so pixels can be drawn exactly over it. */
export function measureName(el: HTMLElement, ref: HTMLElement, mobile: boolean): NameLayout | null {
  const node = el.firstChild;
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const rr = ref.getBoundingClientRect();
  const text = (node as Text).data;
  const range = document.createRange();
  const lines: NameLayout["lines"] = [];
  for (const m of text.matchAll(/\S+/g)) {
    range.setStart(node, m.index!);
    range.setEnd(node, m.index! + m[0].length);
    const r = range.getBoundingClientRect();
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - (r.top - rr.top)) < r.height / 2) last.text += " " + m[0];
    else lines.push({ text: m[0], left: r.left - rr.left, top: r.top - rr.top });
  }
  range.selectNodeContents(el);
  let l = Infinity, t = Infinity, r2 = -Infinity, b = -Infinity;
  for (const r of Array.from(range.getClientRects())) {
    l = Math.min(l, r.left); t = Math.min(t, r.top); r2 = Math.max(r2, r.right); b = Math.max(b, r.bottom);
  }
  if (!isFinite(l)) return null;
  const cs = getComputedStyle(el);
  const fontSize = parseFloat(cs.fontSize);
  return {
    lines: lines.map((x) => ({ ...x, text: x.text.toUpperCase() })),
    fontSize,
    family: cs.fontFamily,
    box: { cx: (l + r2) / 2 - rr.left, cy: (t + b) / 2 - rr.top, w: r2 - l, h: b - t },
    step: Math.max(3, Math.round(fontSize / 22)),
    mobile,
  };
}

/** Load a name font subset with the FontFace API (never blocks first paint). Resolves to its CSS family or null. */
export async function loadScriptFont(s: NameScript): Promise<string | null> {
  if (!s.font) return null;
  try {
    const face = new FontFace(s.font.family, `url(/fonts/names/${s.font.file}) format("woff2")`, { weight: "500" });
    await face.load();
    document.fonts.add(face);
    return s.font.family;
  } catch {
    return null;
  }
}

const splitTwo = (t: string) => {
  const m = t.match(/[ ·・]/);
  if (!m || m.index === undefined) return [t];
  return [t.slice(0, m.index + (m[0] === " " ? 0 : 1)).trim(), t.slice(m.index + 1).trim()];
};

/**
 * Sample a name onto a strict grid. Cell centres sit at the box centre + integer steps, the same for every
 * language, so switching language looks like one sign changing its message.
 * Returns x,y pairs relative to the box centre (y up), sorted by x then y.
 */
export function samplePixels(layout: NameLayout, script: NameScript, family: string): Float32Array {
  const { box, step, fontSize, mobile } = layout;
  const pad = step * 2;
  const W = Math.ceil(box.w + pad * 2);
  const H = Math.ceil(box.h + pad * 2);
  const ox = box.cx - W / 2;
  const oy = box.cy - H / 2;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff";
  x.letterSpacing = "0px";

  if (script.id === "en") {
    x.font = `500 ${fontSize}px ${family}`;
    x.textAlign = "left"; x.textBaseline = "alphabetic";
    for (const l of layout.lines) {
      const asc = x.measureText(l.text).fontBoundingBoxAscent;
      x.fillText(l.text, l.left - ox, l.top - oy + asc);
    }
  } else {
    let fs = fontSize * (script.id === "zh" || script.id === "ja" ? 0.9 : 1);
    const fam = `"${family}", sans-serif`;
    x.direction = script.rtl ? "rtl" : "ltr";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `500 ${fs}px ${fam}`;
    let lines = [script.text];
    let widest = x.measureText(script.text).width;
    if (widest > box.w && mobile) {
      lines = splitTwo(script.text);
      widest = Math.max(...lines.map((l) => x.measureText(l).width));
    }
    if (widest > box.w) {
      fs *= box.w / widest;
      x.font = `500 ${fs}px ${fam}`;
    }
    const lh = fs * 1.05;
    lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lh));
  }

  const data = x.getImageData(0, 0, W, H).data;
  const nx = Math.floor(W / 2 / step) - 1;
  const ny = Math.floor(H / 2 / step) - 1;
  const pts: number[] = [];
  for (let j = -ny; j <= ny; j++)
    for (let i = -nx; i <= nx; i++) {
      const px = Math.round(W / 2 + i * step);
      const py = Math.round(H / 2 + j * step);
      if (data[(py * W + px) * 4 + 3] > 128) pts.push(i * step, -j * step);
    }
  // sort by x then y
  const n = pts.length / 2;
  const idx = Array.from({ length: n }, (_, k) => k).sort((a, b) => pts[a * 2] - pts[b * 2] || pts[a * 2 + 1] - pts[b * 2 + 1]);
  const keepEvery = n > MAX_PIXELS ? n / MAX_PIXELS : 1;
  const out: number[] = [];
  for (let k = 0; k < n; k += keepEvery) {
    const s = idx[Math.floor(k)];
    out.push(pts[s * 2], pts[s * 2 + 1]);
  }
  return new Float32Array(out);
}
