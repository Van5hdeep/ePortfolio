"use client";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { canUseGL, useCaps } from "@/lib/caps";

const CanvasScene = dynamic(() => import("./CanvasScene"), { ssr: false });

export default function CanvasHost() {
  const caps = useCaps();
  useEffect(() => {
    // Start fetching the 3D bundle right away (e.g. while the intro plays).
    import("./CanvasScene");
  }, []);
  return canUseGL(caps) ? <CanvasScene /> : null;
}
