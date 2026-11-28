// Dev-only: open each staged TILT scene in headless Chrome, print any console or page error, and
// write the four JPEG stills the hand-in wants. The page's own ?shot=... scenes do the staging, so
// nothing here touches game state. `node serve.ts` first, then `node tools/shoot.mjs`.
//
// Override the defaults with CHROME_PATH (browser binary) and BASE_URL (server origin).
import puppeteer from 'puppeteer-core';
import { mkdirSync, statSync } from 'node:fs';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE_URL ?? 'http://localhost:8080';

// Name -> staged query. The name decides the filename, so the cover is always 1-play.jpg.
const scenes = [
  ['play', 'screenshots/1-play.jpg'],
  ['title', 'screenshots/2-title.jpg'],
  ['upgrade', 'screenshots/3-upgrade.jpg'],
  ['end', 'screenshots/4-debrief.jpg'],
];

const CAP_BYTES = 256 * 1024;

mkdirSync('screenshots', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'],
  // 1280x720: the long edge is at the cap and the short edge is well over 480.
  defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
});

let failed = false;

for (const [shot, file] of scenes) {
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') errors.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()} ${req.failure()?.errorText}`));

  await page.goto(`${BASE}/?shot=${shot}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction('window.__shotReady === true', { timeout: 20000 });
  } catch {
    errors.push('timed out waiting for __shotReady');
  }
  // One more beat so the dust sprites and the HUD's first paint are on screen.
  await new Promise((resolve) => setTimeout(resolve, 350));
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });

  const bytes = statSync(file).size;
  console.log(`${shot.padEnd(8)} -> ${file}  ${(bytes / 1024).toFixed(0)} KiB`);
  if (bytes > CAP_BYTES) {
    failed = true;
    console.log(`  too large: ${bytes} bytes (cap ${CAP_BYTES})`);
  }
  if (errors.length) {
    failed = true;
    console.log(errors.map((line) => `  ${line}`).join('\n'));
  } else {
    console.log('  no console or page errors');
  }
  await page.close();
}

await browser.close();
if (failed) process.exitCode = 1;
