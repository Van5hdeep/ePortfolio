// Joins the Flow legs into ONE continuous journey video for Minecraft mode (PLAN-002 / CHANGE-02).
//   node scripts/build-journey.mjs
// In:  world-src/legs/leg-01.mp4 … leg-12.mp4 (source footage, not deployed)   (leg k flies from keyframe k to keyframe k+1)
// Out: public/world/journey.mp4      1920×1080 (upscaled + sharpened from Flow's 720p), keyframe every 24 frames (1 s) so scrubbing seeks fast
//      public/world/journey-540.mp4  960×540 for phones
//      public/world/journey.json     { duration, times[] }: the time of every keyframe in the joined video
// Each leg ends on the exact frame the next one starts with, so the first frame of every leg after the first is
// dropped: the joins are invisible. Flow's visible watermark is kept (required for this account's region).
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "public", "world");
const legs = Array.from({ length: 12 }, (_, i) => join(process.cwd(), "world-src", "legs", `leg-${String(i + 1).padStart(2, "0")}.mp4`));
const missing = legs.filter((f) => !existsSync(f));
if (missing.length) { console.error("Missing legs:\n" + missing.join("\n")); process.exit(1); }

const probe = (f, what) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", what, "-of", "default=nw=1:nk=1", f]).toString().trim();
const fpsOf = (f) => { const [a, b] = probe(f, "stream=r_frame_rate").split("/").map(Number); return a / (b || 1); };
const fps = fpsOf(legs[0]);
const frames = legs.map((f) => Number(probe(f, "stream=nb_frames")) || Math.round(Number(probe(f, "format=duration")) * fps));

const parts = legs.map((_, i) =>
  `[${i}:v]fps=${fps},scale=1920:1080:flags=lanczos,cas=0.55,unsharp=5:5:0.35:5:5:0,eq=contrast=1.03:saturation=1.06,setsar=1,` +
  (i > 0 ? "trim=start_frame=1,setpts=PTS-STARTPTS" : "setpts=PTS-STARTPTS") + `[v${i}]`);
const filter = parts.join(";") + ";" + legs.map((_, i) => `[v${i}]`).join("") + `concat=n=${legs.length}:v=1:a=0[out]`;

const inputs = legs.flatMap((f) => ["-i", f]);
const enc = (out, extra) => execFileSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", filter, "-map", "[out]", ...extra, "-an", "-movflags", "+faststart", out], { stdio: "inherit" });

console.log(`Joining ${legs.length} legs at ${fps.toFixed(2)} fps…`);
enc(join(dir, "journey.mp4"), ["-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-g", "24", "-keyint_min", "24", "-tune", "film", "-x264-params", "aq-mode=3", "-sc_threshold", "0"]);
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", join(dir, "journey.mp4"), "-vf", "scale=960:540:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-g", "12", "-keyint_min", "12", "-sc_threshold", "0", "-an", "-movflags", "+faststart", join(dir, "journey-540.mp4")], { stdio: "inherit" });

// keyframe k is the first frame of leg k (k = 0…11) and the last frame of leg 12 (k = 12)
const times = [0];
let acc = 0; // frames in the joined video so far
frames.forEach((n, i) => { acc += i === 0 ? n : n - 1; times.push((acc - 1) / fps); });
const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", join(dir, "journey.mp4")]).toString());
writeFileSync(join(dir, "journey.json"), JSON.stringify({ duration, times: times.map((t) => Math.max(0, +t.toFixed(3))) }, null, 2));
console.log("Done:", { duration, times });
