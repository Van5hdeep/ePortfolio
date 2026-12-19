"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { DWELL_VH, VH_PER_SECOND, defaultTimeline, keyframes, stops, type Timeline } from "@/content/world";
import { useCaps } from "@/lib/caps";
import { setActivePlace, setStopTargets } from "@/lib/worldNav";
import StopOverlay from "./overlays";

/**
 * Minecraft mode (PLAN-002 / CHANGE-02): one continuous camera flight through the world, scrubbed by scroll.
 * The stage is sticky; scrolling moves the camera. At each stop the camera rests (dwell) and that section's
 * content lives in the scene: it is laid out in the frame's own coordinates and moves, scales and is lit with it.
 */

type Seg = { y0: number; y1: number; t0: number; t1: number };
const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

function build(tl: Timeline) {
  const segs: Seg[] = [];
  const centers: number[] = [];
  let y = 0;
  stops.forEach((s, i) => {
    const t = tl.times[s.kf];
    segs.push({ y0: y, y1: y + DWELL_VH, t0: t, t1: t });
    centers.push(y + (i === 0 ? 0 : DWELL_VH / 2)); // the hero is already "arrived" at the top
    y += DWELL_VH;
    const next = stops[i + 1];
    if (next) {
      const t1 = tl.times[next.kf];
      const len = (t1 - t) * VH_PER_SECOND;
      segs.push({ y0: y, y1: y + len, t0: t, t1 });
      y += len;
    }
  });
  return { segs, centers, total: y };
}

export default function Journey() {
  const caps = useCaps();
  const [tl, setTl] = useState<Timeline>(defaultTimeline);
  const [hasVideo, setHasVideo] = useState(false);
  const { segs, centers, total } = useMemo(() => build(tl), [tl]);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const imgA = useRef<HTMLImageElement>(null);
  const imgB = useRef<HTMLImageElement>(null);
  const overlays = useRef<(HTMLDivElement | null)[]>([]);

  // Real stop times from the built journey, if it exists.
  useEffect(() => {
    fetch("/world/journey.json").then((r) => (r.ok ? r.json() : null)).then((j: Timeline | null) => {
      if (j?.times?.length === keyframes.length) { setTl(j); setHasVideo(true); }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const reduced = caps.reduced;
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    let shownT = 0, raf = 0, lastA = -1;
    const vhPx = () => window.innerHeight / 100;

    const layout = () => {
      // the scene rect = how a 16:9 frame covers the stage; overlays use its coordinates
      const st = stage.current, sc = scene.current;
      if (!st || !sc) return;
      const W = st.clientWidth, H = st.clientHeight, A = 16 / 9;
      const w = W / H > A ? W : H * A, h = W / H > A ? W / A : H;
      Object.assign(sc.style, { width: `${w}px`, height: `${h}px`, left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px` });
      const top = track.current ? track.current.getBoundingClientRect().top + window.scrollY : 0;
      setStopTargets(Object.fromEntries(stops.map((s, i) => [s.id, top + centers[i] * vhPx()])));
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !track.current) return;
      const y = (window.scrollY - (track.current.getBoundingClientRect().top + window.scrollY)) / vhPx();
      // scroll → time
      let t = 0;
      for (const s of segs) if (y >= s.y0) t = s.t0 + (s.t1 - s.t0) * smooth(0, 1, clamp((y - s.y0) / (s.y1 - s.y0)));
      shownT += (t - shownT) * (reduced ? 1 : 0.14);

      // camera breathing + cursor parallax, shared by the footage and everything placed in it
      mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
      const drift = reduced ? 0 : Math.sin(performance.now() / 4200) * 0.006;
      if (scene.current) scene.current.style.transform = `translate3d(${-mouse.sx * 10}px, ${-mouse.sy * 7}px, 0) scale(${1.035 + drift})`;

      // footage
      const v = video.current;
      if (hasVideo && v && v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - shownT) > 1 / 60) v.currentTime = shownT;
      if (!hasVideo) {
        // stills: keyframe A dollies forward and dissolves into keyframe B
        const k = shownT / (tl.times[1] - tl.times[0]);
        const a = Math.min(Math.floor(k), keyframes.length - 1), f = reduced ? Math.round(k - a) : k - a;
        if (a !== lastA && imgA.current && imgB.current) {
          lastA = a;
          imgA.current.src = keyframes[a].file;
          imgB.current.src = keyframes[Math.min(a + 1, keyframes.length - 1)].file;
        }
        if (imgA.current && imgB.current) {
          imgA.current.style.transform = `scale(${1 + (reduced ? 0 : f * 0.35)})`;
          imgA.current.style.opacity = String(1 - smooth(0.45, 0.95, f));
          imgB.current.style.transform = `scale(${reduced ? 1 : 1.06 - f * 0.06})`;
        }
      }

      // content: arrives with the camera (small, soft) and is passed by it (grows, fades)
      let active = 0, best = Infinity;
      stops.forEach((s, i) => {
        const el = overlays.current[i];
        const half = DWELL_VH / 2 + 40;
        const d = (y - centers[i]) / half;
        if (Math.abs(y - centers[i]) < best) { best = Math.abs(y - centers[i]); active = i; }
        if (!el) return;
        const ad = i === 0 ? Math.max(d, 0) : Math.abs(d);
        const o = 1 - smooth(0.5, 1, ad);
        el.style.opacity = String(o);
        el.style.visibility = o < 0.01 ? "hidden" : "visible";
        if (!reduced) {
          const sc = d < 0 ? 1 - 0.14 * smooth(0.25, 1, -d) : 1 + 0.22 * smooth(0.25, 1, d);
          el.style.transform = `translate3d(${-mouse.sx * 6}px, ${-mouse.sy * 4}px, 0) scale(${sc})`;
          el.style.filter = ad > 0.55 ? `blur(${(smooth(0.55, 1, ad) * 6).toFixed(2)}px)` : "none";
        }
        el.inert = o < 0.5;
      });
      setActivePlace(active);
    };

    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } };
    layout();
    window.addEventListener("resize", layout);
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", layout); window.removeEventListener("pointermove", onMove); };
  }, [segs, centers, tl, hasVideo, caps.reduced]);

  const src = caps.mobile ? "/world/journey-540.mp4" : "/world/journey.mp4";
  return (
    <div ref={track} className="journey relative" style={{ height: `${total + 100}vh` }}>
      <div ref={stage} className="world-in sticky top-0 h-[100svh] w-full overflow-hidden bg-black">
        <div ref={scene} className="absolute will-change-transform" style={{ transformOrigin: "50% 50%" }}>
          {hasVideo ? (
            <video ref={video} src={src} muted playsInline preload="auto" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" onError={() => setHasVideo(false)} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={imgB} alt="" aria-hidden="true" src={keyframes[1].file} className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} onLoad={(e) => { e.currentTarget.style.visibility = "visible"; }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={imgA} alt="" aria-hidden="true" src={keyframes[0].file} className="absolute inset-0 h-full w-full object-cover will-change-transform" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} onLoad={(e) => { e.currentTarget.style.visibility = "visible"; }} />
            </>
          )}
          {stops.map((s, i) => (
            <div key={s.id} ref={(el) => { overlays.current[i] = el; }} className="absolute inset-0 will-change-transform" style={{ opacity: i === 0 ? 1 : 0, ["--light" as string]: s.light }}>
              <StopOverlay id={s.id} />
            </div>
          ))}
          {/* one grade over footage AND content, so both share the same lens */}
          <div aria-hidden="true" className="journey-grade pointer-events-none absolute inset-0" />
        </div>
      </div>
    </div>
  );
}
