// node record.mjs <google|site> <16x9|9x16> [url]
// Drives the installed Chrome and saves every screen frame with its real time.
// frames/<take>/ holds the JPEGs and frames.json; raw.mp4 is built from them at 60fps.
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const LIVE = 'humbeaniket2006-max.github.io/my-portfolio';
const [part = 'site', format = '16x9', url = 'http://127.0.0.1:8080/'] = process.argv.slice(2);
const phone = format === '9x16';
// SCREEN=1 only drives the site, for recording with the computer's own screen recorder.
const screenOnly = !!process.env.SCREEN;
// Phone frames are 390x844 at 2.77x, taller than 9:16.
// Slow computer? VIEW=1280x720 records a smaller window.
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const size = phone ? { width: 1080, height: 2338 } : { width: vw, height: vh };
const context = phone
  // On screen, 390x693 fits a laptop display and is exactly 9:16.
  ? { viewport: { width: 390, height: screenOnly ? 693 : 844 }, deviceScaleFactor: screenOnly ? 2 : 2.77, isMobile: true, hasTouch: true }
  : { viewport: { width: vw, height: vh }, deviceScaleFactor: screenOnly ? 2 : 1 };

const take = join(HERE, 'frames', `${part}-${format}`);
rmSync(take, { recursive: true, force: true });
mkdirSync(take, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--hide-scrollbars', '--window-position=0,0'] });
const ctx = await browser.newContext(context);
// Rehearsals and takes should not count as visitors in the site's analytics.
await ctx.route(/google-analytics\.com|googletagmanager\.com/, r => r.abort());
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const sleep = ms => page.waitForTimeout(ms);

const frames = [], marks = [], writes = [];
const mark = name => { marks.push({ name, t: Date.now() / 1000 }); console.log(name); };
cdp.on('Page.screencastFrame', f => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  const file = String(frames.length).padStart(6, '0') + '.jpg';
  frames.push({ file, t: f.metadata.timestamp });
  writes.push(writeFile(join(take, file), Buffer.from(f.data, 'base64')));
});
const start = async () => {
  if (!screenOnly) return capture();
  // Where the page sits on the screen, so the recording can be cropped to it.
  const area = await page.evaluate(() => ({ x: screenX, y: screenY + outerHeight - innerHeight, w: innerWidth, h: innerHeight, screen: [screen.width, screen.height], dpr: devicePixelRatio }));
  writeFileSync(join(take, 'screen.json'), JSON.stringify(area)); console.log(area);
  await sleep(3000);
};
const capture = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: size.width, maxHeight: size.height });

let failed = '';
try { await (part === 'google' ? google() : site()); } catch (e) { failed = e.message; }
mark('end');
if (screenOnly) { writeFileSync(join(take, 'marks.json'), JSON.stringify(marks)); await browser.close(); if (failed) console.error('STOPPED: ' + failed); process.exit(failed ? 2 : 0); }
await cdp.send('Page.stopScreencast').catch(() => {});
await Promise.all(writes);
await browser.close();
if (failed) { console.error('STOPPED: ' + failed); process.exit(2); }
save();

async function google() {
  await page.goto('https://www.google.com/', { waitUntil: 'load' });
  await blocked();
  await start();
  mark('google');
  await sleep(700);
  const box = page.locator('textarea[name=q], input[name=q]').first();
  if (phone) await box.tap(); else await box.click();
  await page.keyboard.type('Aniket Humbe portfolio', { delay: 90 });
  await sleep(400);
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/search|\/sorry/, { timeout: 20000 });
  await page.waitForLoadState('load');
  await blocked();
  mark('results');
  const hit = page.locator(`a[href*="${LIVE}"]:visible`).first();
  if (!await hit.count()) throw new Error('the site is not on the first page of results');
  await hit.scrollIntoViewIfNeeded();
  const b = await hit.boundingBox();
  await sleep(900);
  await page.mouse.move(b.x + Math.min(b.width / 2, 160), b.y + b.height / 2, { steps: 36 });
  await sleep(600);
  mark('click');
  await sleep(150);
}

// A CAPTCHA, consent page or "unusual traffic" page is never worked around: the take stops.
async function blocked() {
  const text = await page.evaluate(() => document.body.innerText.slice(0, 3000));
  if (/\/sorry|consent\./.test(page.url()) || /unusual traffic|not a robot|Before you continue/i.test(text)) throw new Error('Google showed a check page at ' + new URL(page.url()).pathname);
}

async function site() {
  await start();
  mark('open');
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.getElementById('plfilm')?.classList.contains('on'), null, { timeout: 10000 });
  mark('film');
  await page.waitForFunction(() => document.getElementById('preloader').style.display === 'none', null, { timeout: 30000, polling: 50 });
  mark('hero');
  await sleep(2000);
  if (!phone) {
    await page.mouse.move(700, 620);
    await page.mouse.move(1250, 380, { steps: 60 });
    await page.mouse.move(960, 540, { steps: 40 });
  }
  await sleep(1500);

  await go('#about', 'about'); await sleep(phone ? 1800 : 2400);
  if (phone) { await go('.abt-grid', ''); await sleep(1500); }

  await go('#proj-wrapper', 'work'); await sleep(1200);
  if (phone) {
    await go('#zgCards', ''); await sleep(900);
    await page.locator('.zg-card').first().tap();
  } else {
    // Hover the posters that are nearest the viewer, then open the front one.
    const pick = () => page.evaluate(() => [...document.querySelectorAll('.zg-card')]
      .map((e, i) => ({ i, z: +e.style.zIndex, r: e.getBoundingClientRect() }))
      .filter(c => c.r.top > 90 && c.r.bottom < innerHeight - 10)
      .sort((a, b) => b.z - a.z).slice(0, 3).map(c => [c.r.x + c.r.width / 2, c.r.y + c.r.height / 2]));
    for (let n = 0; n < 3; n++) {
      const spot = (await pick())[n]; if (!spot) continue;
      await page.mouse.move(...spot, { steps: 25 }); await sleep(800);
    }
    await page.locator('#zgView').click();
  }
  mark('project');
  await page.waitForSelector('#projModal.open'); await sleep(2400);
  if (phone) await page.locator('#projModalClose').tap(); else await page.locator('#projModalClose').click();
  await sleep(500);

  await go('#journey', 'journey'); await sleep(2200);
  await go('#skills', 'skills'); await sleep(2000);
  await go('#awards', 'awards'); await sleep(900);
  if (!phone) { await page.mouse.move(960, 480, { steps: 30 }); }
  await sleep(1400);
  await go('#contact', 'contact', true); await sleep(2600);
}

// Eased scroll on the page's own clock: 1.2 to 1.6s, easeInOutCubic.
async function go(selector, name, toEnd = false) {
  if (name) mark(name);
  await page.evaluate(([sel, end]) => new Promise(done => {
    document.documentElement.style.scrollBehavior = 'auto';
    const el = document.querySelector(sel); if (!el) return done();
    const from = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const to = end ? max : Math.min(max, Math.max(0, el.getBoundingClientRect().top + from - 40));
    const ms = Math.min(1600, 1200 + Math.abs(to - from) / 8);
    let t0 = 0;
    requestAnimationFrame(function step(now) {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      scrollTo(0, from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step); else done();
    });
  }), [selector, toEnd]);
}

function save() {
  const end = marks.at(-1).t, t0 = frames[0].t;
  const gaps = frames.map((f, i) => (i + 1 < frames.length ? frames[i + 1].t : end) - f.t);
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, gaps[i]).toFixed(5)}`).join('\n') + `\nfile '${frames.at(-1).file}'\n`;
  writeFileSync(join(take, 'list.txt'), list);
  // Achieved fps per shot. Still shots send no frames, so judge film and scrolls only.
  const shots = marks.slice(0, -1).map((m, i) => {
    const to = marks[i + 1].t, n = frames.filter(f => f.t >= m.t && f.t < to).length;
    const worst = Math.max(0, ...frames.map((f, j) => f.t >= m.t && f.t < to ? gaps[j] : 0));
    return { name: m.name, at: +(m.t - t0).toFixed(2), seconds: +(to - m.t).toFixed(2), fps: +(n / (to - m.t)).toFixed(1), worstGapMs: Math.round(worst * 1000) };
  });
  writeFileSync(join(take, 'frames.json'), JSON.stringify({ format, part, shots, frames }));
  console.table(shots);
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-vf', `scale=${size.width}:${size.height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${size.width}:${size.height}:(ow-iw)/2:(oh-ih)/2`, '-fps_mode', 'cfr', '-r', '60', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', 'raw.mp4'], { cwd: take, stdio: 'inherit' });
  if (r.status) process.exit(r.status ?? 1);
  console.log(join(take, 'raw.mp4'));
}
