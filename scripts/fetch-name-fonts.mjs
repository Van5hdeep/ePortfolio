// Downloads tiny woff2 subsets (only the glyphs of each name, weight 500) from Google Fonts into public/fonts/names/.
// Run once: node scripts/fetch-name-fonts.mjs. All families are SIL OFL 1.1.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const scripts = JSON.parse(await readFile("src/content/name-scripts.json", "utf8"));
const OUT = path.resolve("public/fonts/names");
await mkdir(OUT, { recursive: true });
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

for (const s of scripts) {
  if (!s.font) continue;
  const text = [...new Set(s.text)].join("");
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(s.font.google).replace(/%20/g, "+")}:wght@500&text=${encodeURIComponent(text)}`;
  const css = await (await fetch(url, { headers: { "User-Agent": UA } })).text();
  const urls = [...css.matchAll(/src:\s*url\(([^)]+)\)\s*format\('woff2'\)/g)].map((m) => m[1]);
  if (urls.length !== 1) throw new Error(`${s.id}: expected 1 woff2 in CSS, got ${urls.length}\n${css}`);
  const buf = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
  await writeFile(path.join(OUT, s.font.file), buf);
  console.log(`${s.id}: ${s.font.google} -> ${s.font.file} (${buf.length} bytes)`);
}
await writeFile(
  path.join(OUT, "LICENSE-OFL.txt"),
  "The name-subset fonts in this folder (Noto Sans Devanagari / SC / JP / Gurmukhi, Noto Kufi Arabic, Manrope) are\nlicensed under the SIL Open Font License 1.1: https://openfontlicense.org\nSource: Google Fonts (https://fonts.google.com). Each file contains only the glyphs of one name.\n",
);
