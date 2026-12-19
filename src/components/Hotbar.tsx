"use client";
import { useEffect, useState } from "react";
import { stops as scenes } from "@/content/world";
import { flyTo, useActivePlace } from "@/lib/worldNav";
import PixelIcon, { type PixelArt } from "./PixelIcon";

// Original 8×8 pixel icons, one per place.
const ICONS: Record<string, PixelArt> = {
  hero: { rows: ["....yy..", "...yyyy.", "....yy..", "........", "..gg....", ".gGGg.gg", "gGGGGgGG", "dddddddd"], palette: { y: "#ffd25a", g: "#6cc04a", G: "#4c9a36", d: "#8a5a34" } },
  work: { rows: ["........", "..cccc..", ".cCccCc.", "cCccccCc", ".cccccc.", "..cccc..", "...cc...", "........"], palette: { c: "#5ee7e0", C: "#c9fffb" } },
  experience: { rows: ["...ff...", "..fFFf..", "...ff...", "...ww...", "...ww...", "...ww...", "...ww...", "...ww..."], palette: { f: "#ffb33a", F: "#fff2a8", w: "#8a6236" } },
  about: { rows: ["..hhhh..", ".hhhhhh.", ".hssssh.", ".skssks.", ".ssssss.", "..sMMs..", ".bbbbbb.", "bbBbbBbb"], palette: { h: "#2b1a12", s: "#c98d5e", k: "#1a1010", M: "#8a5a40", b: "#16161c", B: "#3f63d8" } },
  education: { rows: [".pppppp.", "pPPPPPpr", "pPwwwPpr", "pPPPPPpr", "pPwwwPpr", "pPPPPPpr", "pppppppr", ".rrrrrr."], palette: { p: "#6b3fa0", P: "#8f5ccc", w: "#e6d6ff", r: "#3a2258" } },
  achievements: { rows: ["yyyyyyyy", "yYyyyyYy", ".yyyyyy.", "..yyyy..", "...yy...", "...yy...", "..yyyy..", ".dddddd."], palette: { y: "#ffcf3a", Y: "#fff2a8", d: "#7a5a2a" } },
  resume: { rows: ["wwwwwwww", "wpwpwpww", "wwwwwwww", "wpwpwpww", "wwwwwwww", "wpwpwPww", "wwwwwwww", "dddddddd"], palette: { w: "#b07a44", p: "#6b4422", P: "#f2f2f2", d: "#5a3a1c" } },
  family: { rows: ["........", ".kkkkkk.", "kgggGggk", "kgllllgk", "kglLLlgk", "kgllllgk", "kggggggk", ".kkkkkk."], palette: { k: "#1b1b1b", g: "#555", G: "#e33", l: "#7ab8ff", L: "#cfe6ff" } },
  contact: { rows: ["...b....", "...bl...", ".rrrrr..", "rRrrrrr.", "rRrrrrr.", "rrrrrrr.", ".rrrrr..", "..r.r..."], palette: { b: "#6b4422", l: "#4caf50", r: "#e0342b", R: "#ff9a8a" } },
};

/** Block-world navigation: 9 slots, click or press 1–9. Fades while scrolling. */
export default function Hotbar() {
  const active = useActivePlace();
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onScroll = () => { setQuiet(true); clearTimeout(t); t = setTimeout(() => setQuiet(false), 650); };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (e.ctrlKey || e.metaKey || e.altKey || el?.closest("input, textarea, [contenteditable], dialog, [role=dialog]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= scenes.length) flyTo(scenes[n - 1].id);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); clearTimeout(t); };
  }, []);

  return (
    <nav aria-label="Sections" className={`hotbar ${quiet ? "hotbar-quiet" : ""}`}>
      <ol className="flex">
        {scenes.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => { e.preventDefault(); flyTo(s.id); }}
              className={`hotbar-slot ${i === active ? "hotbar-slot-on" : ""}`}
              aria-current={i === active ? "location" : undefined}
              title={`${i + 1} · ${s.slot}`}
            >
              <PixelIcon art={ICONS[s.id]} size={28} />
              <span className="hotbar-key" aria-hidden="true">{i + 1}</span>
              <span className="sr-only">{s.slot}</span>
            </a>
          </li>
        ))}
      </ol>
      <p className="hotbar-label" aria-hidden="true">{scenes[active].place}</p>
    </nav>
  );
}
