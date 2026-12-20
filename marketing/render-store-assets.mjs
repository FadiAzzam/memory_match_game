// Renders the CrazyGames store assets from code, so they can be regenerated
// after any visual change:
//   covers  1920x1080, 800x1200, 800x800 (PNG)   -> marketing/covers/
//   videos  1920x1080 and 1080x1620 (MP4, H.264,  -> marketing/out/
//           silent, ~18 s, cover as first frame)
//
// Usage: npm run build && npm run store-assets
// Needs: Playwright's Chromium (npx playwright install chromium) and ffmpeg.
//
// Cover rules followed (CrazyGames docs): only the game title as text, no
// borders, no icons or store logos, no screenshots, a stylised font, and the
// same look across all three sizes. Emoji glyphs are drawn by the system's
// emoji font; on Linux that is Noto Color Emoji (SIL Open Font License).

import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const coversDir = join(root, "marketing", "covers");
const outDir = join(root, "marketing", "out");
const PORT = 4180;
const GAME_URL = `http://localhost:${PORT}/`;

const fontBase64 = readFileSync(join(root, "node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2")).toString("base64");

// ---------------------------------------------------------------- covers

const card = ({ x, y, w, rot, face, hue = 168, glow = false, z = 1 }) => {
  const h = Math.round(w * 1.25);
  const radius = Math.round(w * 0.14);
  const common = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${radius}px;transform:rotate(${rot}deg);z-index:${z};`;
  if (!face) {
    return `<div style="${common}background:radial-gradient(circle at 50% 50%, rgb(255 255 255 / .25) 0 18%, transparent 19%),linear-gradient(150deg,hsl(${hue} 52% 62%),hsl(${hue + 28} 48% 46%));box-shadow:inset 0 0 0 ${Math.round(w * 0.025)}px rgb(255 255 255 / .35),0 ${Math.round(w * 0.06)}px ${Math.round(w * 0.12)}px rgb(30 40 50 / .28);"></div>`;
  }
  const shadow = glow
    ? `0 0 0 ${Math.round(w * 0.03)}px rgb(255 255 255 / .9),0 0 ${Math.round(w * 0.22)}px rgb(255 214 120 / .95),0 ${Math.round(w * 0.06)}px ${Math.round(w * 0.12)}px rgb(30 40 50 / .25)`
    : `0 ${Math.round(w * 0.06)}px ${Math.round(w * 0.12)}px rgb(30 40 50 / .25)`;
  return `<div style="${common}background:#fffdf9;border:${Math.max(2, Math.round(w * 0.012))}px solid #f1e6d6;box-shadow:${shadow};display:grid;place-items:center;font-size:${Math.round(w * 0.56)}px;line-height:1;font-family:'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif;">${face}</div>`;
};

const sparkle = (x, y, s, o = 0.9) =>
  `<svg style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;opacity:${o}" viewBox="0 0 24 24"><path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z" fill="#fff"/></svg>`;

function coverHtml(width, height) {
  const landscape = width / height > 1.3;
  const square = !landscape && Math.abs(width - height) < 10;
  const u = Math.min(width, height) / 100; // layout unit

  // Title block and card cluster positions per format.
  let titleCss, cluster;
  if (landscape) {
    titleCss = `left:${6 * u}px;top:${height * 0.5 - 11 * u}px;font-size:${19 * u}px;`;
    const w = 25 * u;
    const cx = width * 0.74 - w / 2; // left edge of the centre card
    const cy = height * 0.5 - w * 0.68;
    cluster = [
      card({ x: cx - 0.78 * w, y: cy - 0.3 * w, w, rot: -16, hue: 160 }),
      card({ x: cx + 0.78 * w, y: cy - 0.34 * w, w, rot: 14, hue: 205 }),
      card({ x: cx, y: cy - 0.5 * w, w: w * 0.92, rot: 2, hue: 330, z: 2 }),
      card({ x: cx - 0.56 * w, y: cy + 0.3 * w, w, rot: -9, face: "🦋", glow: true, z: 3 }),
      card({ x: cx + 0.56 * w, y: cy + 0.26 * w, w, rot: 9, face: "🦋", glow: true, z: 3 }),
    ].join("");
    cluster += sparkle(cx + 1.75 * w, cy + 0.2 * w, 6 * u) + sparkle(cx - 0.85 * w, cy + 1.75 * w, 4 * u, 0.8) + sparkle(cx + 0.4 * w, cy - 0.75 * w, 3.5 * u, 0.85);
  } else {
    titleCss = `left:0;right:0;text-align:center;top:${(square ? 7 : 8) * u}px;font-size:${(square ? 19 : 21) * u}px;`;
    const w = (square ? 28 : 33) * u;
    const cx = width / 2 - w / 2;
    const cy = square ? height * 0.43 : height * 0.36;
    cluster = [
      card({ x: cx - 0.72 * w, y: cy - 0.08 * w, w, rot: -15, hue: 160 }),
      card({ x: cx + 0.72 * w, y: cy - 0.12 * w, w, rot: 15, hue: 205 }),
      card({ x: cx, y: cy - 0.2 * w, w: w * 0.92, rot: 2, hue: 330, z: 2 }),
      card({ x: cx - 0.56 * w, y: cy + 0.42 * w, w, rot: -8, face: "🦋", glow: true, z: 3 }),
      card({ x: cx + 0.56 * w, y: cy + 0.38 * w, w, rot: 9, face: "🦋", glow: true, z: 3 }),
    ].join("");
    cluster += sparkle(cx + 1.45 * w, cy + 0.15 * w, 6 * u) + sparkle(cx - 0.75 * w, cy + 1.7 * w, 4.5 * u, 0.8);
  }

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Fredoka; font-weight: 700; src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }
    html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
    body {
      position: relative;
      background:
        radial-gradient(circle at ${landscape ? "70% 30%" : "50% 30%"}, rgb(255 246 214 / .95) 0, rgb(255 246 214 / 0) ${28 * u}px),
        linear-gradient(165deg, #fff1dc 0%, #ffdcc6 34%, #b9e6da 72%, #4fae9e 100%);
    }
    .bokeh { position: absolute; border-radius: 50%; background: rgb(255 255 255 / .28); filter: blur(${0.6 * u}px); }
    .title {
      position: absolute; ${titleCss}
      font-family: Fredoka, sans-serif; font-weight: 700; letter-spacing: -0.01em; line-height: 1;
      color: #1b5f56;
      text-shadow: 0 ${0.35 * u}px 0 rgb(255 255 255 / .85), 0 ${1.2 * u}px ${3 * u}px rgb(27 95 86 / .25);
    }
  </style></head><body>
    <div class="bokeh" style="left:${8 * u}px;top:${70 * u}px;width:${14 * u}px;height:${14 * u}px"></div>
    <div class="bokeh" style="right:${6 * u}px;top:${6 * u}px;width:${9 * u}px;height:${9 * u}px"></div>
    <div class="bokeh" style="left:${45 * u}px;bottom:${-6 * u}px;width:${20 * u}px;height:${20 * u}px"></div>
    ${cluster}
    <div class="title">Pairadise</div>
  </body></html>`;
}

async function renderCovers(browser) {
  mkdirSync(coversDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  const formats = [
    ["landscape-1920x1080.png", 1920, 1080, coversDir],
    ["portrait-800x1200.png", 800, 1200, coversDir],
    ["square-800x800.png", 800, 800, coversDir],
    // Opening frames for the videos (same design, video resolution).
    ["video-first-frame-1920x1080.png", 1920, 1080, outDir],
    ["video-first-frame-1080x1620.png", 1080, 1620, outDir],
  ];
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const [file, width, height, dir] of formats) {
    await page.setViewportSize({ width, height });
    await page.setContent(coverHtml(width, height), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(dir, file) });
    console.log(`cover   ${join(dir, file)}`);
  }
  await page.close();
}

// ---------------------------------------------------------------- videos

const UNLOCK_LEVELS = 8; // level 2-3 (6 pairs, Friendly Animals) becomes playable
const LEVEL_BUTTON = /^Level 2-3/;

function seedScript() {
  const decks = ["fruits", "animals", "ocean", "nature", "food", "travel", "games", "studio"];
  const ids = decks.flatMap((d) => [1, 2, 3, 4, 5, 6].map((n) => `${d}-${n}`));
  const levels = Object.fromEntries(ids.slice(0, UNLOCK_LEVELS).map((id) => [id, { stars: 3, bestMoves: 8, bestTimeMs: 20000 }]));
  const save = { version: 1, levels, daily: { results: {}, inProgress: null }, challenge: { bestScore: 0, bestRound: 0, runs: 0 }, settings: { sound: false, haptics: false, theme: "light" } };
  return `localStorage.setItem("pairs-game.save", ${JSON.stringify(JSON.stringify(save))});`;
}

const pause = (page, ms) => page.waitForTimeout(ms);

/** Plays the board like a calm human: a couple of wrong guesses, one hint, then a clean finish. */
async function playBoard(page) {
  const cards = page.locator("button.card");
  const read = () => page.$$eval("button.card", (els) => els.map((e) => ({ state: e.dataset.state, name: (e.getAttribute("aria-label") ?? "").split(", ")[1] })));
  const known = new Map();
  let mistakesLeft = 2;
  let hintUsed = false;
  for (let guard = 0; guard < 200; guard++) {
    const list = await read();
    if (list.every((c) => c.state === "matched")) return;
    if (list.some((c) => c.state === "revealed")) {
      await pause(page, 120); // a mismatch is still turning back over
      continue;
    }
    const matchedCount = list.filter((c) => c.state === "matched").length;
    if (!hintUsed && matchedCount >= 4) {
      hintUsed = true;
      await page.getByRole("button", { name: /^Hint: show one pair/ }).click();
      await pause(page, 1700);
      continue;
    }
    const hidden = list.map((c, i) => ({ ...c, i })).filter((c) => c.state === "hidden");
    const seen = new Map();
    let pair = null;
    for (const c of hidden) {
      const name = known.get(c.i);
      if (!name) continue;
      if (seen.has(name)) { pair = [seen.get(name), c.i]; break; }
      seen.set(name, c.i);
    }
    if (pair && mistakesLeft <= 0) {
      await cards.nth(pair[0]).click(); await pause(page, 420);
      await cards.nth(pair[1]).click(); await pause(page, 650);
      continue;
    }
    const unknown = hidden.filter((c) => !known.has(c.i));
    const first = (unknown[0] ?? hidden[0]).i;
    await cards.nth(first).click(); await pause(page, 420);
    known.set(first, (await read())[first].name);
    const partner = hidden.find((c) => c.i !== first && known.get(c.i) === known.get(first));
    const second = partner && mistakesLeft <= 0 ? partner.i : (unknown.find((c) => c.i !== first) ?? hidden.find((c) => c.i !== first)).i;
    await cards.nth(second).click(); await pause(page, 650);
    known.set(second, (await read())[second].name);
    if (known.get(first) !== known.get(second)) {
      mistakesLeft--;
      await pause(page, 500);
    }
  }
  throw new Error("board not solved");
}

/**
 * Records with Chrome's screencast at device-pixel resolution (Playwright's
 * recordVideo captures CSS pixels only). Frames carry timestamps, so the
 * result plays back in real time.
 */
async function recordVideo(browser, { name, viewport }) {
  const framesDir = join(outDir, `frames-${name}`);
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await context.addInitScript(seedScript());
  const page = await context.newPage();
  await page.goto(GAME_URL);
  await page.getByRole("button", { name: /All levels/ }).click();
  await page.getByRole("button", { name: LEVEL_BUTTON }).click();
  await page.locator("button.card").first().waitFor();
  await pause(page, 400);

  const client = await context.newCDPSession(page);
  const frames = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ data, time: metadata.timestamp });
    client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await client.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: viewport.width * 2, maxHeight: viewport.height * 2 });
  await pause(page, 700);
  await playBoard(page);
  await page.getByRole("heading", { name: "Level complete!" }).waitFor();
  await pause(page, 2300); // let the stars land
  const endTime = Date.now() / 1000;
  await client.send("Page.stopScreencast");
  await context.close();

  // ffmpeg concat list with each frame shown until the next one arrived.
  const lines = [];
  frames.forEach((frame, i) => {
    const file = join(framesDir, `f${String(i).padStart(5, "0")}.jpg`);
    writeFileSync(file, Buffer.from(frame.data, "base64"));
    const next = frames[i + 1]?.time ?? Math.max(frame.time + 0.04, endTime);
    lines.push(`file '${file}'`, `duration ${Math.max(0.001, next - frame.time).toFixed(4)}`);
  });
  lines.push(`file '${join(framesDir, `f${String(frames.length - 1).padStart(5, "0")}.jpg`)}'`);
  const list = join(framesDir, "list.txt");
  writeFileSync(list, lines.join("\n"));
  const seconds = frames.length ? Math.max(0, endTime - frames[0].time) : 0;
  return { list, seconds };
}

function encode({ list, seconds }, { firstFrame, width, height, file }) {
  const coverSeconds = 0.9;
  const fade = 0.4;
  const gameplay = Math.min(seconds, 19.5 - coverSeconds);
  const out = join(outDir, file);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-loop", "1", "-t", String(coverSeconds + fade), "-i", firstFrame,
    "-f", "concat", "-safe", "0", "-i", list,
    "-filter_complex",
    `[0:v]scale=${width}:${height},setsar=1,fps=30,format=yuv420p[c];` +
      `[1:v]scale=${width}:${height}:flags=lanczos,setsar=1,fps=30,trim=duration=${gameplay.toFixed(2)},setpts=PTS-STARTPTS,format=yuv420p[g];` +
      `[c][g]xfade=transition=fade:duration=${fade}:offset=${coverSeconds}[v]`,
    "-map", "[v]", "-an",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    out,
  ]);
  const duration = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).toString().trim();
  console.log(`video   ${out} (${Number(duration).toFixed(1)} s)`);
}

// ---------------------------------------------------------------- main

async function withPreviewServer(run) {
  // Start Vite itself (not via npx), so stopping the child really stops the server.
  const vite = join(root, "node_modules", "vite", "bin", "vite.js");
  const server = spawn(process.execPath, [vite, "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch(GAME_URL)).ok) break;
      } catch {
        // not up yet
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return await run();
  } finally {
    server.kill();
  }
}

const browser = await chromium.launch();
try {
  await renderCovers(browser);
  await withPreviewServer(async () => {
    const landscape = await recordVideo(browser, { name: "landscape", viewport: { width: 960, height: 540 } });
    encode(landscape, { firstFrame: join(outDir, "video-first-frame-1920x1080.png"), width: 1920, height: 1080, file: "preview-landscape-1920x1080.mp4" });
    const portrait = await recordVideo(browser, { name: "portrait", viewport: { width: 540, height: 810 } });
    encode(portrait, { firstFrame: join(outDir, "video-first-frame-1080x1620.png"), width: 1080, height: 1620, file: "preview-portrait-1080x1620.mp4" });
  });
} finally {
  await browser.close();
  for (const dir of ["frames-landscape", "frames-portrait"]) rmSync(join(outDir, dir), { recursive: true, force: true });
}
