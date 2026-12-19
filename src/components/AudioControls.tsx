"use client";
import { useEffect } from "react";
import { playClick, setMusic, setSfx, silence, unlockAudio, useAudioState } from "@/lib/audio";

/**
 * Minecraft mode only: the background music, the button-click sound, and two mute buttons at the top right.
 * Any click on a button, link or switch plays the click; the first click or key press also starts the music.
 */
const CLICKABLE = "button, a[href], [role='button'], [role='switch'], summary, label, input";

function Icon({ kind, off }: { kind: "music" | "sound"; off: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="20" height="20" shapeRendering="crispEdges" aria-hidden="true">
      {kind === "music" ? (
        <path fill="#1e1e1e" d="M6 2h8v2H8v7H6zM3 10h4v4H3zM11 8h4v4h-4zM12 4h2v5h-2z" />
      ) : (
        <path fill="#1e1e1e" d="M2 6h3l4-3v10l-4-3H2zM11 5h1v6h-1zM13 3h1v10h-1z" />
      )}
      {off && <path fill="#c0392b" d="M1 2l1-1 13 13-1 1z" />}
    </svg>
  );
}

export default function AudioControls() {
  const { music, sfx } = useAudioState();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      unlockAudio();
      if ((e.target as Element | null)?.closest?.(CLICKABLE)) playClick();
    };
    const onKey = () => unlockAudio();
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerdown", onKey, true);
    document.addEventListener("touchend", onKey, true);
    window.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("click", onClick, true); document.removeEventListener("pointerdown", onKey, true); document.removeEventListener("touchend", onKey, true); window.removeEventListener("keydown", onKey, true); silence(); };
  }, []);

  return (
    <div className="mc-audio fixed right-3 top-3 z-[60] flex gap-2 md:right-4 md:top-4" role="group" aria-label="Sound">
      <button type="button" className="mc-btn !p-2" aria-pressed={!music} aria-label={music ? "Mute music" : "Unmute music"} title={music ? "Mute music" : "Unmute music"} onClick={() => setMusic(!music)}>
        <Icon kind="music" off={!music} />
      </button>
      <button type="button" className="mc-btn !p-2" aria-pressed={!sfx} aria-label={sfx ? "Mute sounds" : "Unmute sounds"} title={sfx ? "Mute sounds" : "Unmute sounds"} onClick={() => setSfx(!sfx)}>
        <Icon kind="sound" off={!sfx} />
      </button>
    </div>
  );
}
