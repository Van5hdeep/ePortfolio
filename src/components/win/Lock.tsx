"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/**
 * Lock screen: one progress value from 0 to 1, moved by wheel, swipe or keys. 0 to .4 lifts the lock screen,
 * .42 to .95 types the (decorative) password, .985 shows Welcome, then the desktop.
 */
export default function Lock({ now, wall, sky, phone, onDone }: { now: Date; wall: string; sky: string; phone: boolean; onDone: () => void }) {
  const [p, setP] = useState(0);
  const [welcome, setWelcome] = useState(false);
  const box = useRef<HTMLElement>(null);
  const live = useRef({ p: 0, target: 0, raf: 0, done: false, ty: 0 });

  const push = useCallback((d: number) => {
    const l = live.current;
    if (l.done) return;
    l.target = clamp(l.target + d);
    if (l.raf) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = () => {
      const gap = l.target - l.p;
      l.p = calm || Math.abs(gap) < 0.002 ? l.target : l.p + gap * 0.16;
      l.raf = 0;
      setP(l.p);
      if (l.p >= 0.985) { l.done = true; setWelcome(true); return; }
      if (l.p !== l.target) l.raf = requestAnimationFrame(step);
    };
    l.raf = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const el = box.current!, l = live.current;
    const wheel = (e: WheelEvent) => { e.preventDefault(); push((Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY * (e.deltaMode ? 33 : 1)))) / 1700); };
    const start = (e: TouchEvent) => { l.ty = e.touches[0].clientY; };
    const move = (e: TouchEvent) => { e.preventDefault(); const y = e.touches[0].clientY; push((l.ty - y) / 900); l.ty = y; };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(l.raf); l.raf = 0;
      el.removeEventListener("wheel", wheel); el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move);
    };
  }, [push]);
  useEffect(() => {
    if (!welcome) return;
    const t = setTimeout(onDone, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 2000);
    return () => clearTimeout(t);
  }, [welcome, onDone]);

  const a = Math.min(1, p / 0.4), ease = a * a * (3 - 2 * a), dots = clamp(Math.floor(((p - 0.42) / 0.53) * 8 + 0.001), 0, 8);
  const keys = (e: React.KeyboardEvent) => {
    const d = ({ ArrowDown: 0.09, PageDown: 0.25, " ": 0.25, Enter: 0.25, ArrowUp: -0.09, PageUp: -0.25 } as Record<string, number>)[e.key];
    if (d && e.target === e.currentTarget) { e.preventDefault(); push(d); }
  };
  return (
    <section ref={box} className="lock" tabIndex={0} aria-label="Lock screen. Scroll or press the down arrow to unlock." onKeyDown={keys} style={{ background: sky }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={wall} alt="" draggable={false} className="lock-wall" style={{ filter: `blur(${(ease * 26).toFixed(1)}px)`, transform: `scale(${(1.02 + ease * 0.08).toFixed(3)})` }} />
      <div className="fill" style={{ background: `linear-gradient(rgba(4,14,46,0) 76%, rgba(4,14,46,.62)), rgba(4,14,46,${(0.05 + ease * 0.3).toFixed(2)})` }} />
      <div className="fill lock-front" style={{ transform: `translateY(${(-ease * 100).toFixed(1)}%)`, opacity: 1 - ease * 0.6 }}>
        <div className="disp lock-time">{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
        <div className="disp lock-date">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div>
        <div className="lock-hint">
          <svg className="bob" width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 16l8-8 8 8" /></svg>
          <span>{phone ? "Swipe up to unlock" : "Scroll to unlock"}</span>
        </div>
      </div>
      {p > 0.12 && (
        <div className="fill lock-sign" style={{ opacity: clamp((a - 0.45) / 0.5), transform: `translateY(${((1 - ease) * 70).toFixed(1)}px)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win/vm.svg" alt="" className="lock-face" />
          <div className="disp lock-name">{site.name}</div>
          {welcome ? (
            <div role="status" className="lock-welcome">
              <span aria-hidden="true" className="spin">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ animationDelay: `${-i * 0.11}s` }}><b /></i>)}</span>
              <span className="disp">Welcome</span>
            </div>
          ) : (
            <>
              <div aria-hidden="true" className="lock-field" style={{ borderBottomColor: dots ? "#6cc9ff" : "rgba(255,255,255,.7)" }}>
                {dots ? <span className="lock-dots">{Array.from({ length: dots }, (_, i) => <i key={i} />)}</span> : <span className="lock-dots">Password</span>}
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.5"><path d="M1 8h13M9 3l5 5-5 5" /></svg>
              </div>
              <div className="lock-keep">Keep {phone ? "swiping" : "scrolling"}</div>
              <div className="lock-note">No password needed. It types itself.</div>
            </>
          )}
        </div>
      )}
      {!welcome && <button type="button" className="lock-skip" onClick={onDone}>Skip</button>}
    </section>
  );
}
