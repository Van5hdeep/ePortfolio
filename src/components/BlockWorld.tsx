"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useMode } from "@/lib/mode";
import { useCaps } from "@/lib/caps";

// Loaded only after the switch is first turned on: normal visitors never download the Minecraft-mode code.
const World = dynamic(() => import("./mc/World"), { ssr: false });
const MobileWorld = dynamic(() => import("./mc/MobileWorld"), { ssr: false });
const Hotbar = dynamic(() => import("./Hotbar"), { ssr: false });
const AudioControls = dynamic(() => import("./AudioControls"), { ssr: false });

export default function BlockWorld() {
  const mode = useMode();
  const caps = useCaps();
  const home = usePathname() === "/";
  if (mode !== "block" || !home) return null;
  return (
    <div className="world-enter-wrap">
      {caps.mobile ? <MobileWorld /> : <World />}
      <Hotbar />
      <AudioControls />
    </div>
  );
}
