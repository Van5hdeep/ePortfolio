"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

/**
 * Site versions (PLAN-005). The saved choice applies to the home page only: /work/... and /resume are always
 * the normal site. So there are two values: the *saved* version and the version *in effect* on this page.
 */
export type Mode = "normal" | "block" | "win";
export const VERSIONS: { id: Mode; name: string; line: string }[] = [
  { id: "normal", name: "Normal", line: "The original dark portfolio" },
  // Minecraft (branch minecraft-mode)
  { id: "block", name: "Minecraft", line: "Walk through a block world" },
  // Windows 11 (branch windows-11)
  { id: "win", name: "Windows 11", line: "A working desktop" },
];

const KEY = "vm-mode";
const subs = new Set<() => void>();
let saved: Mode = "normal";
let read = false;

const valid = (v: string | null): Mode => (VERSIONS.some((x) => x.id === v) ? (v as Mode) : "normal");

export function getSavedMode(): Mode {
  if (!read && typeof window !== "undefined") {
    read = true;
    try { saved = valid(localStorage.getItem(KEY)); } catch { saved = "normal"; }
  }
  return saved;
}
/** The version in effect right now (safe in effects: the first hydration pass always renders the normal site). */
export const getMode = (): Mode => (typeof window !== "undefined" && location.pathname === "/" ? getSavedMode() : "normal");

export function setMode(next: Mode) {
  const before = getSavedMode();
  if (before === next) return;
  // Coming back from another version: the short intro, not the long first-visit one.
  // Entering Windows always starts at its lock screen.
  try { sessionStorage.setItem("intro-played", "1"); sessionStorage.removeItem("vm-win-unlocked"); localStorage.setItem(KEY, next); } catch {}
  saved = next;
  const root = document.documentElement;
  delete root.dataset.ready; // the new version's cover shows until it reports ready
  root.dataset.mode = getMode();
  window.scrollTo(0, 0);
  subs.forEach((s) => s());
}

/** Called by a version once its first picture is on screen: lifts the cover. */
export const markReady = () => { document.documentElement.dataset.ready = "1"; };

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export const useSavedMode = () => useSyncExternalStore(subscribe, getSavedMode, () => "normal" as Mode);
export function useMode(): Mode {
  const s = useSavedMode();
  return usePathname() === "/" ? s : "normal";
}

/** Runs before hydration (inline in <head>) so the saved version never flashes the wrong look. */
export const modeBootScript = `try{var m=localStorage.getItem("${KEY}");if(location.pathname==="/"&&${JSON.stringify(VERSIONS.map((v) => v.id).filter((v) => v !== "normal"))}.indexOf(m)>-1)document.documentElement.dataset.mode=m}catch(e){}`;
