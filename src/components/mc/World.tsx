"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { scenes, sceneSrc, type Quad } from "@/content/world";
import { useCaps } from "@/lib/caps";
import { quadMatrix } from "@/lib/quad";
import { getZoomScene, setActivePlace, setStopTargets } from "@/lib/worldNav";
import { SECTIONS, sceneLength } from "./sections";

/**
 * Minecraft mode (PLAN-003): a pinned stage of 2K stills. Scroll moves through the scenes; each scene's camera
 * slowly dollies; the cursor turns the camera a little (near things move more, from the depth map); scenes
 * hand over with a depth-aware push (src/lib/mcStage.ts). Each scene's HTML content sits in the picture's own
 * coordinates and moves with the same camera, so it stays on its wall.
 */

type Frame = { w: number; h: number };
const FrameCtx = createContext<Frame>({ w: 1600, h: 900 });
export const useFrame = () => useContext(FrameCtx);

/** Scroll progress of a scene, 0 → 1, for content that unfolds as you scroll (pages, reveals). */
const ProgressCtx = createContext<number>(0);
export const useSceneProgress = () => useContext(ProgressCtx);

/** Content laid on a surface of the picture, in its perspective. Size text in `cqw` so it scales with the wall. */
export function Surface({ quad, className = "", children, label, onClick }: { quad: Quad; className?: string; children: React.ReactNode; label?: string; onClick?: () => void }) {
  const { w, h } = useFrame();
  const pts = quad.map(([x, y]) => [(x / 100) * w, (y / 100) * h]) as [number, number][];
  const bw = Math.max(Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), Math.hypot(pts[2][0] - pts[3][0], pts[2][1] - pts[3][1]));
  const bh = Math.max(Math.hypot(pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]), Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]));
  return (
    <div
      aria-label={label}
      className={`mc-surface ${onClick ? "cursor-zoom-in" : ""}`}
      onClick={onClick}
      style={{ width: bw, height: bh, transform: quadMatrix(bw, bh, pts as [[number, number], [number, number], [number, number], [number, number]]) }}
    >
      {/* inner box: its cqw units (padding, type) measure the surface, which is the container */}
      <div className={`absolute inset-0 ${className}`}>{children}</div>
    </div>
  );
}

const smooth = (a: number, b: number, v: number) => { const x = Math.min(Math.max((v - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function World() {
  const caps = useCaps();
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const [frame, setFrame] = useState<Frame & { left: number; top: number }>({ w: 1600, h: 900, left: 0, top: 0 });
  const [progress, setProgress] = useState<number[]>(() => scenes.map(() => 0));
  const lengths = useMemo(() => scenes.map(sceneLength), []);

  useEffect(() => {
    if (!caps.ready) return;
    const reduced = caps.reduced;
    let raf = 0, alive = true, dispose = () => {};
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const prog = scenes.map(() => 0);
    let lastSent = prog.join();
    let zoomV = 0, zoomLast: { scene: string; key: string } | null = null;

    const fit = () => {
      const W = window.innerWidth, H = window.innerHeight, A = 16 / 9;
      const w = W / H > A ? W : H * A, h = W / H > A ? W / A : H;
      setFrame({ w, h, left: (W - w) / 2, top: (H - h) / 2 });
    };
    fit();

    import("@/lib/mcStage").then(({ createMcStage }) => {
      if (!alive || !canvas.current) return;
      const stage = createMcStage(canvas.current, scenes.map((s) => ({ ...sceneSrc(s), focus: s.focus, light: s.light })), { reduced, hiDpi: !caps.mobile && caps.tier >= 2 });
      const onResize = () => { fit(); stage.resize(); };
      window.addEventListener("resize", onResize);

      const t0 = performance.now();
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (document.hidden || !track.current) return;
        const vh = window.innerHeight;
        const top = track.current.getBoundingClientRect().top + window.scrollY;
        const y = window.scrollY - top;
        // section spans (px)
        let acc = 0;
        const spans = lengths.map((l) => { const s = acc; acc += l * vh; return [s, acc]; });
        setStopTargets(Object.fromEntries(scenes.map((s, i) => [s.id, top + (i === 0 ? 0 : spans[i][0] + 0.45 * vh)])));

        // which scene, and the hand-over to the next one around each boundary
        let a = 0;
        for (let i = 0; i < spans.length; i++) if (y >= spans[i][0]) a = i;
        let b = a, mix = 0;
        if (a + 1 < scenes.length) {
          const B = spans[a][1];
          mix = smooth(B - 0.6 * vh, B + 0.15 * vh, y);
          if (mix > 0) b = a + 1;
        }
        if (a > 0 && y < spans[a][0] + 0.15 * vh) { // finishing the hand-over that started in the previous scene
          const B = spans[a][0];
          const m = smooth(B - 0.6 * vh, B + 0.15 * vh, y);
          if (m < 1) { b = a; a = a - 1; mix = m; }
        }

        mouse.sx += (mouse.x - mouse.sx) * (reduced ? 1 : 0.06);
        mouse.sy += (mouse.y - mouse.sy) * (reduced ? 1 : 0.06);
        // click-to-zoom eases in and out
        const zs = getZoomScene();
        const zTarget = zs ? 1 : 0;
        zoomV += (zTarget - zoomV) * (reduced ? 1 : 0.1);
        if (Math.abs(zTarget - zoomV) < 0.001) zoomV = zTarget;
        const cam = (i: number, p: number): [number, number, number] => {
          const c = scenes[i].cam, e = reduced ? 0 : p * p * (3 - 2 * p);
          const base: [number, number, number] = [
            reduced ? 1.02 : lerp(c.from[0], c.to[0], e),
            lerp(c.from[1], c.to[1], e) + mouse.sx * 0.014,
            lerp(c.from[2], c.to[2], e) + mouse.sy * 0.01,
          ];
          const target = zs ?? zoomLast;
          const z = target && scenes[i].id === target.scene ? scenes[i].zoom?.[target.key] : undefined;
          if (!z || zoomV === 0) return base;
          // keep the target point at the middle of the screen: pan = -zoom × (target − centre)
          const s = z.scale, dx = z.at[0] / 100 - 0.5, dy = z.at[1] / 100 - 0.5;
          return [lerp(base[0], s, zoomV), lerp(base[1], -s * dx, zoomV), lerp(base[2], -s * dy, zoomV)];
        };
        if (zs) zoomLast = zs;
        scenes.forEach((_, i) => { prog[i] = Math.min(Math.max((y - spans[i][0]) / (spans[i][1] - spans[i][0] - 0.6 * vh), 0), 1); });
        const camA = cam(a, prog[a]), camB = cam(b, 0);
        stage.render({ a, b, mix, camA, camB, mouse: [mouse.sx, mouse.sy], time: (performance.now() - t0) / 1000, sharp: 0.25 + 0.75 * zoomV });

        // content: arrives after the hand-over settles, leaves before the next one starts
        scenes.forEach((_, i) => {
          const el = layers.current[i];
          if (!el) return;
          const [s, e] = spans[i];
          const fin = i === 0 ? 1 : smooth(s + 0.05 * vh, s + 0.4 * vh, y);
          const fout = i === scenes.length - 1 ? 1 : 1 - smooth(e - 0.85 * vh, e - 0.6 * vh, y);
          const o = fin * fout;
          el.style.opacity = o.toFixed(3);
          el.style.visibility = o < 0.01 ? "hidden" : "visible";
          el.inert = o < 0.6;
          const c = cam(i, prog[i]);
          const rise = reduced ? 0 : (1 - fin) * 0.04 + (1 - fout) * -0.03; // settles into the wall as it fades in
          el.style.transform = `translate3d(${(c[1] * 100).toFixed(3)}%, ${((c[2] + rise) * 100).toFixed(3)}%, 0) scale(${c[0].toFixed(4)})`;
        });
        const active = mix > 0.5 ? b : a;
        setActivePlace(active);
        const sent = prog.map((p) => p.toFixed(2)).join();
        if (sent !== lastSent) { lastSent = sent; setProgress([...prog]); }
      };
      raf = requestAnimationFrame(loop);
      dispose = () => { window.removeEventListener("resize", onResize); stage.dispose(); };
    });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); dispose(); };
  }, [caps.ready, caps.reduced, caps.mobile, caps.tier, lengths]);

  const total = lengths.reduce((a, b) => a + b, 0);
  return (
    <div className="mc relative">
      <div className="world-in fixed inset-0 pointer-events-none" style={{ zIndex: -1 }} aria-hidden="true">
        <canvas ref={canvas} className="h-full w-full" />
      </div>
      <div className="fixed inset-0 overflow-hidden" style={{ zIndex: 1, pointerEvents: "none" }}>
        <FrameCtx.Provider value={frame}>
          {scenes.map((s, i) => {
            const C = SECTIONS[s.id];
            return (
              <div
                key={s.id}
                ref={(el) => { layers.current[i] = el; }}
                className="mc-layer absolute will-change-transform"
                style={{ width: frame.w, height: frame.h, left: frame.left, top: frame.top, opacity: i === 0 ? 1 : 0, ["--light" as string]: s.light }}
              >
                <ProgressCtx.Provider value={progress[i]}>
                  <section id={`mc-${s.id}`} aria-label={s.slot} className="absolute inset-0"><C scene={s} /></section>
                </ProgressCtx.Provider>
              </div>
            );
          })}
        </FrameCtx.Provider>
      </div>
      {/* scroll length: one spacer for the whole journey */}
      <div ref={track} style={{ height: `${total * 100}vh` }} />
    </div>
  );
}
