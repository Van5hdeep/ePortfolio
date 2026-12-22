// Rebuild the CV: edit cv.html, then run `node resume-src/build.mjs`. Uses the installed Chrome; no packages needed.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found. Set CHROME_PATH.");
const out = resolve(here, "../public/resume/vanshdeep-mishra-cv.pdf");
const r = spawnSync(chrome, ["--headless", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cv-"))}`, `--print-to-pdf=${out}`, pathToFileURL(join(here, "cv.html")).href], { timeout: 45000 });
if (r.status !== 0) throw new Error(String(r.stderr || r.error));
console.log(out, statSync(out).size, "bytes");

// Phones, Minecraft and Windows show the CV as a picture: make it from the same page so the two never drift apart.
const png = join(mkdtempSync(join(tmpdir(), "cv-")), "cv.png");
const shot = spawnSync(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1.7", "--window-size=794,1123", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cv-"))}`, `--screenshot=${png}`, pathToFileURL(join(here, "cv.html")).href], { timeout: 45000 });
if (shot.status !== 0) throw new Error(String(shot.stderr || shot.error));
const { default: sharp } = await import("sharp");
const pic = resolve(here, "../public/resume/cv-1.webp");
await sharp(png).webp({ quality: 60, effort: 6 }).toFile(pic);
console.log(pic, statSync(pic).size, "bytes");
