/* Makes the two pictures of the readme from an invented home: docs/home.webp and docs/drawings.png.
   Run "npm run pictures" after a change to the drawings. It needs Playwright and ffmpeg. */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), frames = mkdtempSync(join(tmpdir(), 'picturebook-'));
const server = createServer((q, r) => {
  const f = q.url.split('?')[0];
  try { const d = readFileSync(join(root, f)); r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); }
});
await new Promise((ok) => server.listen(0, ok));
const base = `http://localhost:${server.address().port}/demo/index.html`, browser = await chromium.launch();

/* ---- docs/drawings.png: one room for each file in src/drawings/ ---- */
{
  const names = readdirSync(join(root, 'src/drawings')).map((f) => f.slice(0, -3)).sort(), rows = [];
  /* At most four in a row, and the rows are equally full. */
  const all = Math.ceil(names.length / 4);
  for (let i = 0; i < all; i += 1) rows.push(names.slice(Math.round(i * names.length / all), Math.round((i + 1) * names.length / all)));
  const page = await browser.newPage({ viewport: { width: 1200, height: 170 + rows.length * 250 }, reducedMotion: 'reduce', deviceScaleFactor: 1.5 });
  await page.goto(`${base}?home=4&layout=computer`);
  await page.evaluate(([names, rows]) => {
    const areas = {}, entities = {}, states = {};
    names.forEach((n) => { const id = `light.${n}_lamp`; areas[n] = { area_id: n, name: n, aliases: [] }; entities[id] = { entity_id: id, area_id: n }; states[id] = { entity_id: id, state: 'on', attributes: { friendly_name: 'Lamp' } }; });
    card.setConfig({ layout: 'computer', rows, rooms: Object.fromEntries(names.map((n) => [n, { picture: n }])) }); card.hass = { states, entities, areas, devices: {}, language: 'en' };
  }, [names, rows]);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  const box = await page.evaluate(() => { const all = [...card.shadowRoot.querySelectorAll('.room')].map((r) => r.getBoundingClientRect()), side = (k, f) => f(...all.map((b) => b[k])); const x = side('left', Math.min), y = side('top', Math.min); return { x, y, width: side('right', Math.max) - x, height: side('bottom', Math.max) - y }; });
  await page.screenshot({ path: join(root, 'docs/drawings.png'), clip: box }); await page.close();
}

/* ---- docs/home.webp: a day and an evening in the invented home with 8 rooms ---- */
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await page.clock.install({ time: new Date('2027-05-14T17:40:00') }); await page.goto(`${base}?home=8&layout=wall`);
  await page.addStyleTag({ content: '#dot{position:fixed;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(40,30,20,.35);border:3px solid rgba(255,255,255,.9);box-sizing:border-box;z-index:9;pointer-events:none;opacity:0}' });
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'dot'; document.body.append(d); });
  await page.clock.pauseAt(new Date('2027-05-14T17:40:01'));
  /* Time stands still. Each frame moves it 100 ms, so the movement is even on a slow computer too. */
  let n = 0;
  /* All doors and windows are closed at first. Some open during the day and close in the evening. */
  const turn = async (names, state) => { await page.evaluate(([names, state]) => { names.forEach((id) => home.put('binary_sensor.' + id, state)); push(); }, [names, state]); };
  const sensors = await page.evaluate(() => Object.keys(home.states).filter((id) => id.startsWith('binary_sensor.')).map((id) => id.slice(14))); await turn(sensors, 'off'); await page.clock.runFor(3000); await page.waitForTimeout(1600); /* the style changes use real time here */
  const run = async (ms) => {
    for (let t = 0; t < ms; t += 100) {
      await page.clock.runFor(100);
      await page.evaluate(() => { for (const r of [document, card.shadowRoot]) for (const a of r.getAnimations()) { if (!a.held) { a.held = true; a.pause(); } a.currentTime = (a.currentTime || 0) + 100; } });
      await page.screenshot({ path: join(frames, String(n++).padStart(4, '0') + '.png') });
    }
  };
  const tap = async (name) => {
    const b = await page.getByRole('button', { name, exact: true }).locator('visible=true').first().boundingBox(), room = name.startsWith('Open '), x = b.x + b.width * (room ? 0.4 : 0.5), y = b.y + b.height * (room ? 0.55 : 0.5);
    await page.evaluate(([x, y]) => { dot.style.left = x + 'px'; dot.style.top = y + 'px'; dot.style.opacity = 1; }, [x, y]); await run(300);
    await page.mouse.click(x, y); await run(200); await page.evaluate(() => { dot.style.opacity = 0; });
  };
  await run(1200); await tap('Open Living Room'); await run(900); await tap('Ceiling'); await run(500); await tap('Closed'); await run(1000); await tap('Back to home'); await run(700);
  for (const id of ['bathroom_window', 'living_room_right_window', 'laundry_side_door', 'office_window']) { await turn([id], 'on'); await run(400); }
  await run(1800); await turn(sensors, 'off'); await run(1500);
  await page.clock.setSystemTime(new Date('2027-05-14T21:10:00'));
  await page.evaluate(() => { home.put('sun.sun', 'below_horizon'); home.put('weather.home', 'clear-night', { temperature: 12 }); push(); }); await run(1400);
  await tap('Bedroom lights'); await run(700); await tap('Dining Room lights'); await run(700); await tap('Living Room lights'); await run(1800);
  /* WebP without loss: a GIF has only 256 colors, and WebP with loss leaves marks where the light changes. */
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', join(frames, '%04d.png'), '-vf', 'scale=1600:-1:flags=area', '-c:v', 'libwebp_anim', '-lossless', '1', '-quality', '75', '-loop', '0', join(root, 'docs/home.webp')]);
}
await browser.close(); server.close(); rmSync(frames, { recursive: true, force: true });
