// Renders the nine still pictures of the block world into public/world/.
// Needs the site running (npm run dev) and Chrome installed: node scripts/render-world-stills.mjs [path to puppeteer-core]
import sharp from "sharp";
const { default: puppeteer } = await import(process.argv[2] ?? "puppeteer-core");
const br = await puppeteer.launch({ channel: "chrome", headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await br.newPage();
await p.setViewport({ width: 1600, height: 900 });
await p.evaluateOnNewDocument(() => { localStorage.setItem("vm-mode", "block"); });
await p.goto(process.env.BASE ?? "http://localhost:3000", { waitUntil: "domcontentloaded" });
await p.waitForSelector(".mc-title", { timeout: 40000 });
await p.addStyleTag({ content: ".mcw > :not(.mc-stage), nextjs-portal { display: none !important }" });
for (let i = 0; i < 9; i++) {
  await p.evaluate((n) => { const e = document.querySelector(".mc-stage canvas").engine; e.watchSpeed(false); e.setQuality(true); e.jump(n); e.setPanel(0.3, 0); }, i);
  await new Promise((r) => setTimeout(r, 2200)); // pictures load, view settles
  const out = await sharp(await p.screenshot({ type: "png" })).webp({ quality: 74 }).toFile(`public/world/${i}.webp`);
  console.log(i, Math.round(out.size / 1024), "KB");
}
await br.close();
