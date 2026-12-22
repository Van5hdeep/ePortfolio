"use client";
import dynamic from "next/dynamic";
import { Component, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { getMode, setMode, useMode, type Mode } from "@/lib/mode";

// Each version is its own download, fetched only when it is opened.
const PAGES: Partial<Record<Mode, () => Promise<{ default: React.ComponentType }>>> = {
  // Minecraft (branch minecraft-mode)
  block: () => import("./mc/Minecraft"),
  // Windows 11 (branch windows-11)
  win: () => import("./win/Windows"),
};
const VIEWS = Object.fromEntries(Object.entries(PAGES).map(([id, load]) => [id, dynamic(load, { ssr: false })])) as Partial<Record<Mode, React.ComponentType>>;

/** If a version fails to load or crashes, go back to the normal site rather than a dead page. */
class Safe extends Component<{ children: React.ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error("This version could not start:", e); setMode("normal"); }
  render() { return this.state.bad ? null : this.props.children; }
}

export default function Versions() {
  const mode = useMode();
  const View = VIEWS[mode];
  return View ? <Safe key={mode}><View /></Safe> : null;
}

/** Keeps <html data-mode> right across page changes, and stops the music on the normal site. */
export function ModeSync() {
  const path = usePathname();
  const mode = useMode();
  useLayoutEffect(() => {
    const m = getMode(), root = document.documentElement;
    root.dataset.mode = m;
    if (m === "normal") { delete root.dataset.ready; window.dispatchEvent(new Event("vm-normal")); } // music.ts listens for this
  }, [path, mode]);
  return null;
}

/** Shown over everything from the first paint until the chosen version is ready (CSS decides from data-mode). */
export function Cover() {
  return (
    <div className="ver-cover">
      <div className="ver-cover-win" />
      <div className="ver-cover-block"><p>Loading world</p><span aria-hidden="true"><i /></span></div>
      <button type="button" onClick={() => setMode("normal")}>Taking too long? Open the normal site</button>
    </div>
  );
}
