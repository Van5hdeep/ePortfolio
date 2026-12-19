"use client";
import { setMode, useMode } from "@/lib/mode";
import PixelIcon, { creeper } from "./PixelIcon";

/**
 * Top-centre switch between the normal portfolio and the block-world version. Keeps the scroll position.
 * Turning it on loads the world in (blur → sharp, see .world-in); turning it off lets the world fade away first.
 */
export default function ModeSwitch() {
  const on = useMode() === "block";

  const flip = () => {
    if (!on) { setMode("block"); return; }
    const world = document.querySelector<HTMLElement>(".world-in");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!world || reduced) { setMode("normal"); return; }
    world.classList.add("world-leave");
    world.addEventListener("animationend", () => setMode("normal"), { once: true });
  };

  return (
    <div className="fixed top-3 md:top-4 left-1/2 -translate-x-1/2 z-[60]">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={flip}
        className={`flex items-center gap-2.5 rounded-full border pl-4 pr-1.5 py-1.5 text-xs md:text-sm backdrop-blur-md transition-colors duration-500 ${
          on ? "border-[#5dbb46]/70 bg-black/55 text-white" : "border-line bg-bg/70 text-fg hover:border-[#5dbb46]/60"
        }`}
      >
        <span className="whitespace-nowrap">
          <span className="hidden sm:inline">{on ? "Back to normal" : "Switch to Minecraft"}</span>
          <span className="sm:hidden">{on ? "Normal" : "Minecraft"}</span>
        </span>
        <span aria-hidden="true" className={`relative h-7 w-[52px] rounded-full transition-colors duration-300 ${on ? "bg-[#5dbb46]/80" : "bg-white/15"}`}>
          {/* the knob is the creeper */}
          <span className={`absolute top-[3px] left-[3px] grid size-[22px] place-items-center overflow-hidden rounded-[5px] shadow-[0_2px_6px_rgba(0,0,0,.45)] transition-transform duration-300 ${on ? "translate-x-6" : "translate-x-0"}`}>
            <PixelIcon art={creeper} size={22} />
          </span>
        </span>
      </button>
    </div>
  );
}
