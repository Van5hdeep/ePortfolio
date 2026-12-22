"use client";
import { useMode } from "@/lib/mode";

/** Parts that belong to the normal site: not mounted at all in the other versions. */
export default function NormalOnly({ children }: { children: React.ReactNode }) {
  return useMode() === "normal" ? <div data-normal-only className="contents">{children}</div> : null;
}
