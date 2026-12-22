import type { Mode } from "@/lib/mode";
import PixelIcon, { creeper } from "./PixelIcon";

/** The mark of each site version. */
export default function VersionIcon({ id, size = 40 }: { id: Mode; size?: number }) {
  if (id === "block") return <span className="grid shrink-0 overflow-hidden rounded-[22%]" style={{ width: size, height: size }}><PixelIcon art={creeper} size={size} /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  if (id === "win") return <img src="/win/i-start.svg" alt="" width={size} height={size} className="shrink-0" />;
  return <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-[22%] border border-white/15 bg-[#0a0a0b] font-display font-semibold leading-none text-[#ededed]" style={{ width: size, height: size, fontSize: size * 0.35 }}>VM</span>;
}
