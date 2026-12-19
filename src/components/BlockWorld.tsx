"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useMode } from "@/lib/mode";

// Loaded only after the switch is first turned on: normal visitors never download the Minecraft-mode code.
const Journey = dynamic(() => import("./journey/Journey"), { ssr: false });
const Hotbar = dynamic(() => import("./Hotbar"), { ssr: false });

export default function BlockWorld() {
  const mode = useMode();
  const home = usePathname() === "/";
  if (mode !== "block" || !home) return null;
  return (
    <div className="world-enter-wrap">
      <Journey />
      <Hotbar />
    </div>
  );
}
