"use client";
import { useEffect, useRef } from "react";
import { getLenis } from "@/lib/lenis";

/**
 * The Minecraft window (PLAN-003 §4): opened by every click in Minecraft mode. A native modal <dialog> (focus
 * trap, Escape, screen readers) in an original pixel-bevel frame. Close: button, Escape or a click outside.
 */
export default function McWindow({ open, onClose, title, kicker, children, wide = false }: {
  open: boolean; onClose: () => void; title: string; kicker?: string; children: React.ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); d.scrollTo({ top: 0 }); getLenis()?.stop(); }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => () => { getLenis()?.start(); }, []);

  return (
    <dialog
      ref={ref}
      onClose={() => { getLenis()?.start(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      aria-labelledby="mcw-title"
      className={`mc-window ${wide ? "mc-window-wide" : ""}`}
      data-lenis-prevent
    >
      <div className="mc-window-inner">
        <header className="mc-window-bar">
          <div className="min-w-0">
            {kicker && <p className="mc-window-kicker">{kicker}</p>}
            <h2 id="mcw-title" className="mc-window-title">{title}</h2>
          </div>
          <button type="button" onClick={() => ref.current?.close()} className="mc-btn" aria-label="Close">✕</button>
        </header>
        <div className="mc-window-body">{children}</div>
      </div>
    </dialog>
  );
}
