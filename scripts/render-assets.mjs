/**
 * Regenerates product renders (public/renders) and optionally the 15 s promo video.
 * Requires: the app running (npm run build && npm start), plus `playwright` and, for --video, `ffmpeg-static`.
 *   node scripts/render-assets.mjs [--url=http://localhost:3000] [--video] [--only=dk13733-4]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(process.env.TOOLS_DIR ? `${process.env.TOOLS_DIR}/x.js` : import.meta.url);
const { chromium } = require("playwright");
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const url = arg("url", "http://localhost:3000");
const only = arg("only", "");
const data = (s) => Buffer.from(s.split(",")[1], "base64");

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
page.on("pageerror", (e) => console.error("PAGE", e.message));
page.on("console", (m) => m.type() === "error" && console.error("CONSOLE", m.text()));
await page.goto(`${url}/studio`);
await page.waitForFunction(() => window.studio, null, { timeout: 60000 });

if (!process.argv.includes("--video-only")) {
  mkdirSync("public/renders", { recursive: true });
  const ids = await page.evaluate(() => window.studio.ids);
  const views = { front: [750, 1000], hero: [900, 1100], dial: [900, 900], crown: [900, 900], bracelet: [900, 900] };
  for (const id of ids) {
    if (only && !only.split(",").includes(id)) continue;
    for (const [view, [w, h]] of Object.entries(views)) {
      const out = await page.evaluate((a) => window.studio.still(...a), [id, view, w, h]);
      writeFileSync(`public/renders/${id}-${view}.webp`, data(out));
    }
    console.log("rendered", id);
  }
}

if (process.argv.includes("--video") || process.argv.includes("--video-only")) {
  const ffmpeg = require("ffmpeg-static");
  const dir = "/tmp/promo-frames";
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  mkdirSync("public/livrables", { recursive: true });
  const fps = Number(arg("fps", "30"));
  for (let i = 0; i < 15 * fps; i++) {
    const out = await page.evaluate((t) => window.studio.promo(t), i / fps);
    writeFileSync(`${dir}/${String(i).padStart(4, "0")}.jpg`, data(out));
    if (i % 90 === 0) console.log("frame", i);
  }
  execFileSync(ffmpeg, ["-y", "-framerate", String(fps), "-i", `${dir}/%04d.jpg`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", "-an", "public/livrables/lemeraude-promo-15s.mp4"], { stdio: "ignore" });
  console.log("video ok");
}
await browser.close();
