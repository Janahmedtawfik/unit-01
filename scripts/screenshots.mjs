// Takes screenshots and checks for errors. Uses the Edge browser already on Windows.
// Start the site first (npm run build, then npm run preview), then: npm run shots
// Test the live site with: npm run shots -- https://janahmedtawfik.github.io/unit-01/
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/unit-01/';
const channel = process.env.BROWSER_CHANNEL || 'msedge';
const sizes = [
  { name: '390', width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: '768', width: 768, height: 1024, deviceScaleFactor: 2 },
  { name: '1440', width: 1440, height: 900, deviceScaleFactor: 1 },
  { name: 'small-phone', width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'landscape', width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch({ channel });
const problems = [];

async function open({ name, width, height, ...rest }, options = {}, query = '') {
  const context = await browser.newContext({ viewport: { width, height }, ...rest, ...options });
  const page = await context.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${name} console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${name} error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`${name} failed: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${name} ${r.status()}: ${r.url()}`));
  await page.goto(url + query, { waitUntil: 'networkidle' });
  return { page, context };
}

for (const size of sizes) {
  const { page, context } = await open(size);
  await page.waitForSelector('.loader.done', { state: 'attached', timeout: 60000 });
  const pin = size.height * 5; // the scene is pinned for 500% of the screen height
  const shot = async (label, y) => {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `screenshots/${size.name}-${label}.png` });
  };
  await shot('1-top', 0);
  await shot('2-opening', pin * 0.2);
  await shot('3-open', pin * 0.54);
  await shot('4-closing', pin * 0.82);
  await shot('5-end', 1e6);

  // Is any label cut off, and is there sideways scrolling?
  await page.evaluate((top) => window.scrollTo(0, top), pin * 0.54);
  await page.waitForTimeout(700);
  const report = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    cut: [...document.querySelectorAll('.scene .labels li')]
      .map((li) => ({ text: li.textContent, box: li.getBoundingClientRect() }))
      .filter(({ box }) => box.right > window.innerWidth || box.left < 0 || box.top < 0 || box.bottom > window.innerHeight)
      .map(({ text }) => text),
  }));
  console.log(size.name, JSON.stringify(report));
  await context.close();
}

// Reduced motion
{
  const { page, context } = await open(sizes[0], { reducedMotion: 'reduce' });
  await page.screenshot({ path: 'screenshots/390-reduced-motion.png', fullPage: true });
  await context.close();
}

// Recording mode
{
  const { page, context } = await open(sizes[0], {}, '?record=1');
  const start = Date.now();
  await page.waitForSelector('html[data-recorded="done"]', { timeout: 60000 });
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
  console.log(`record: finished after ${((Date.now() - start) / 1000).toFixed(1)} s, ${Math.round(end)} px from the bottom, hint visible: ${await page.isVisible('.hint')}`);
  await context.close();
}

// Keyboard: the button must be reachable with Tab and show focus
{
  const { page, context } = await open(sizes.find((s) => s.name === '1440'));
  await page.keyboard.press('Tab');
  await page.waitForTimeout(800);
  console.log('tab focus:', await page.evaluate(() => `${document.activeElement.textContent.trim()} | outline ${getComputedStyle(document.activeElement).outlineStyle}`));
  await page.screenshot({ path: 'screenshots/1440-focus.png' });
  await context.close();
}

await browser.close();
console.log(problems.length ? problems.join('\n') : 'No console errors, warnings or missing files.');
