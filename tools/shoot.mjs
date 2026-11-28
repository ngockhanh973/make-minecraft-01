// Dev-only: loads each staged scene in headless Chrome, reports console/page errors, and writes the
// four JPEG screenshots with the size caps the bounty asks for.
import puppeteer from 'puppeteer-core';
import { mkdirSync, statSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE_URL ?? 'http://localhost:8123';
const scenes = [
  ['play', 'screenshots/1-play.jpg'],
  ['title', 'screenshots/2-title.jpg'],
  ['upgrade', 'screenshots/3-upgrade.jpg'],
  ['end', 'screenshots/4-debrief.jpg'],
];

mkdirSync('screenshots', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars'],
  defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
});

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
  await new Promise((r) => setTimeout(r, 350));
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  const size = statSync(file).size;
  console.log(`${shot.padEnd(8)} -> ${file} ${(size / 1024).toFixed(0)} KiB`);
  if (errors.length) console.log(errors.join('\n'));
  else console.log('  no console or page errors');
  await page.close();
}

await browser.close();
