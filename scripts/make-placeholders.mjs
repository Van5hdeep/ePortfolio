// Generates placeholder cover + gallery images (WebP 1600x1000) for each project.
// Run: node scripts/make-placeholders.mjs
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const W = 1600;
const H = 1000;
const OUT = path.resolve("public/placeholders");
await mkdir(OUT, { recursive: true });

function svg(hue, label, variant) {
  const h2 = (hue + 40 + variant * 18) % 360;
  const cx = 30 + ((variant * 23) % 50);
  const cy = 35 + ((variant * 31) % 40);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="g" cx="${cx}%" cy="${cy}%" r="85%">
      <stop offset="0" stop-color="hsl(${hue},55%,28%)"/>
      <stop offset="0.55" stop-color="hsl(${h2},45%,11%)"/>
      <stop offset="1" stop-color="#0a0a0b"/>
    </radialGradient>
    <pattern id="d" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="16" cy="16" r="1.8" fill="#ffffff" fill-opacity="0.16"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect width="${W}" height="${H}" fill="url(#d)"/>
  <circle cx="${W * cx / 100}" cy="${H * cy / 100}" r="${180 + variant * 30}" fill="hsl(${hue},70%,60%)" fill-opacity="0.10"/>
  <text x="80" y="${H - 80}" font-family="Arial, Helvetica, sans-serif" font-size="46" letter-spacing="10" fill="#ffffff" fill-opacity="0.38">${label}</text>
</svg>`;
}

const files = [];
for (let i = 1; i <= 9; i++) {
  const n = String(i).padStart(2, "0");
  const hue = Math.round((i * 41 + 200) % 360);
  const jobs = [
    [`project-${n}.webp`, `PROJECT ${n}`, 0],
    [`project-${n}-1.webp`, `PROJECT ${n} / 01`, 1],
    [`project-${n}-2.webp`, `PROJECT ${n} / 02`, 2],
    [`project-${n}-3.webp`, `PROJECT ${n} / 03`, 3],
  ];
  for (const [file, label, v] of jobs) {
    const buf = await sharp(Buffer.from(svg(hue, label, v))).webp({ quality: 80 }).toBuffer();
    await writeFile(path.join(OUT, file), buf);
    files.push(file);
  }
}
console.log(`Wrote ${files.length} placeholders to ${OUT}`);
