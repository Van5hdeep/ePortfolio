"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { VERSIONS, setMode, useSavedMode, type Mode } from "@/lib/mode";
import VersionIcon from "./VersionIcon";

/** "Switch Version" menu on the normal site, beside the VM mark. */
export default function VersionSwitch() {
  const [open, setOpen] = useState(false);
  const saved = useSavedMode();
  const router = useRouter();
  const home = usePathname() === "/";
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    box.current?.querySelector<HTMLElement>("[role=menuitemradio]")?.focus();
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const choose = (id: Mode) => {
    setOpen(false);
    if (id === "normal" && home) { btn.current?.focus(); return; }
    setMode(id);
    if (!home) router.push("/");
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); btn.current?.focus(); return; }
    if (e.key === "Tab") { setOpen(false); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !open) return;
    e.preventDefault();
    const items = [...box.current!.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length].focus();
  };

  if (VERSIONS.length < 2) return null; // nothing to switch to on this branch
  return (
    <div ref={box} data-intro-hide onKeyDown={keys} className="fixed top-3 left-1/2 z-[60] -translate-x-1/2 md:top-4 md:left-[calc(clamp(1.25rem,4vw,4rem)+4.25rem)] md:translate-x-0">
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2.5 whitespace-nowrap rounded-full border border-white/15 bg-[#101012]/85 px-4 text-sm text-fg transition-colors hover:border-accent/60 aria-expanded:border-accent/60">
        Switch version
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}><path d="M2 4l4 4 4-4" /></svg>
      </button>
      {open && (
        <div role="menu" aria-label="Site version" className="version-menu absolute left-1/2 top-[54px] w-[min(316px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#141416] p-2 shadow-[0_24px_60px_rgba(0,0,0,.6)] md:left-0 md:translate-x-0">
          {VERSIONS.map((v) => {
            const here = v.id === "normal"; // this menu only exists on the normal site
            return (
              <button key={v.id} type="button" role="menuitemradio" aria-checked={here} onClick={() => choose(v.id)}
                className="flex min-h-16 w-full items-center gap-3.5 rounded-[10px] px-3 py-2 text-left transition-colors hover:bg-white/[.07]">
                <VersionIcon id={v.id} />
                <span className="flex-1">
                  <span className="block text-sm font-bold">{v.name}</span>
                  <span className="text-[13px] text-[#a0a0a6]">{here ? "You're here" : v.line}{!home && saved === v.id && !here ? " (last used)" : ""}</span>
                </span>
                {here && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9fd8ff" strokeWidth="2" aria-hidden="true"><path d="M2 8.5l4 4 8-9" /></svg>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
