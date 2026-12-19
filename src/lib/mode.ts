"use client";
import { useSyncExternalStore } from "react";

/** Site mode: the normal portfolio (default) or the block-world version (PLAN-002 / CHANGE-01). */
export type Mode = "normal" | "block";
const KEY = "vm-mode";
const subs = new Set<() => void>();
let mode: Mode = "normal";
let read = false;

function current(): Mode {
  if (!read && typeof window !== "undefined") {
    read = true;
    try { mode = localStorage.getItem(KEY) === "block" ? "block" : "normal"; } catch { mode = "normal"; }
  }
  return mode;
}

export function setMode(next: Mode) {
  mode = next;
  read = true;
  try { localStorage.setItem(KEY, next); } catch {}
  document.documentElement.dataset.mode = next;
  subs.forEach((s) => s());
}

export function useMode(): Mode {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    current,
    () => "normal",
  );
}

/** Runs before hydration (inline in <head>) so the saved mode never flashes the wrong look. */
export const modeBootScript = `try{if(localStorage.getItem("${KEY}")==="block")document.documentElement.dataset.mode="block"}catch(e){}`;
