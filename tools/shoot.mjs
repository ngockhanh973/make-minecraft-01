// Development helper: renders the four staged TILT scenes in headless Chrome and saves them under
// screenshots/. Every scene is selected by the page's own ?shot= query, so this script never pokes
// at game internals — it only opens a page, waits for window.__shotReady, and takes the picture.
//
//   1. terminal one:  node serve.ts
//   2. terminal two:  node tools/shoot.mjs
//
// Both CHROME_PATH and BASE_URL can be pointed elsewhere if Chrome lives in a different place or
// the server was started with --port. SCENES=play re-shoots just the cover while it is being tuned.
import puppeteer from 'puppeteer-core';
import { mkdirSync, statSync } from 'node:fs';

const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const origin = process.env.BASE_URL ?? 'http://localhost:8080';

// The page query, the file it lands in. 1-play.jpg sorts first, so it is the cover.
const PLATES = [
  { scene: 'play', file: 'screenshots/1-play.jpg' },
  { scene: 'title', file: 'screenshots/2-title.jpg' },
  { scene: 'upgrade', file: 'screenshots/3-upgrade.jpg' },
  { scene: 'end', file: 'screenshots/4-debrief.jpg' },
];

// make.fun allows 262144 bytes per still; aim a little under it.
const BYTE_LIMIT = 250 * 1024;

// SCENES=play,title limits the run to the named stills; with it unset every plate is shot.
const only = (process.env.SCENES ?? '').split(',').map((name) => name.trim()).filter(Boolean);

mkdirSync('screenshots', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: 'new',
  // SwiftShader gives WebGL without a display; 1280x720 keeps the long edge at the cap and the
  // short edge (720) comfortably above the 480 floor.
  args: ['--no-sandbox', '--hide-scrollbars', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
});

let bad = false;

for (const plate of PLATES) {
  if (only.length && !only.includes(plate.scene)) continue;
  const page = await browser.newPage();
  const trouble = [];
  page.on('pageerror', (error) => trouble.push(`page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      trouble.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('requestfailed', (request) => trouble.push(`request failed: ${request.url()}`));

  await page.goto(`${origin}/?shot=${plate.scene}`, { waitUntil: 'load', timeout: 30000 });
  try {
    await page.waitForFunction('window.__shotReady === true', { timeout: 20000 });
  } catch {
    trouble.push('window.__shotReady never appeared');
  }
  // A short settle so sprites, the tilt dial's first draw and the web font are all on screen.
  await new Promise((done) => setTimeout(done, 400));
  await page.screenshot({ path: plate.file, type: 'jpeg', quality: 90, optimizeForSpeed: false });

  const size = statSync(plate.file).size;
  console.log(`${plate.scene.padEnd(8)} ${plate.file}  ${(size / 1024).toFixed(0)} KiB`);
  if (size > BYTE_LIMIT) {
    bad = true;
    console.log(`  over the 256 KiB cap`);
  }
  for (const line of trouble) console.log(`  ${line}`);
  if (!trouble.length) console.log('  clean console');
  bad ||= trouble.length > 0;
  await page.close();
}

await browser.close();
if (bad) process.exitCode = 1;
