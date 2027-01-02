/* Runs the built card in a real browser with the invented homes. It needs Playwright; without it these tests are skipped. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { PICTURES } from '../src/home.js';

let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { /* skipped below */ }
const skip = chromium ? false : 'Playwright is not installed';
const SIZE = { wall: { width: 1280, height: 800 }, phone: { width: 390, height: 844 }, computer: { width: 1440, height: 900 } };
let server, browser, base;
before(async () => {
  if (skip) return;
  server = createServer(async (q, r) => { const f = q.url.split('?')[0]; try { const d = await readFile(new URL('..' + f, import.meta.url)); r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } });
  await new Promise((ok) => server.listen(0, ok)); base = `http://localhost:${server.address().port}/demo/index.html`; browser = await chromium.launch();
});
after(async () => { if (browser) await browser.close(); if (server) server.close(); });

async function open(home, layout, query = '', options = {}) {
  const page = await browser.newPage({ viewport: SIZE[layout], ...options }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()));
  await page.goto(`${base}?home=${home}${query}`); await page.waitForFunction(() => window.card && card.shadowRoot.querySelector('.room')); await page.waitForTimeout(150);
  return { page, errors, calls: () => page.evaluate(() => home.calls.map((c) => ({ ...c }))), kind: () => page.evaluate(() => card.kind) };
}
const roomButton = (page, name) => page.getByRole('button', { name: 'Open ' + name, exact: true });

for (const home of [4, 5, 8, 14]) for (const layout of ['wall', 'phone', 'computer']) {
  test(`${home} rooms on the ${layout}: each room opens, no command is sent, nothing is wider than the screen`, { skip }, async () => {
    const { page, errors, calls } = await open(home, layout, '&layout=' + layout);
    const keys = await page.evaluate(() => card.rooms.map((r) => r.key)); assert.equal(keys.length, home);
    for (const key of keys) {
      const name = await page.evaluate((k) => card.rooms.find((r) => r.key === k).name, key);
      await roomButton(page, name).click({ position: { x: 20, y: 40 } });
      await page.waitForFunction((n) => { const h = card.shadowRoot.querySelector('.page h2'); return h && h.textContent === n; }, name);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'too wide: ' + key);
      await page.getByRole('button', { name: 'Back to home' }).locator('visible=true').click(); await page.waitForFunction(() => !card.shadowRoot.querySelector('.page'));
    }
    assert.deepEqual(await calls(), []); assert.deepEqual(errors, []); await page.close();
  });
}

/* What must never touch: a name and a fan, a name and a button, a button and the furniture. */
const faults = () => {
  const out = [], box = (e) => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  card.shadowRoot.querySelectorAll('.room').forEach((room) => {
    const name = room.querySelector('.name'), words = name.textContent, text = document.createRange(); text.selectNodeContents(name); const at = box(text), buttons = [...room.querySelectorAll('.sw')].map(box), still = room.querySelector('.art .still');
    if (name.scrollWidth > name.clientWidth) out.push(words + ': the name is cut');
    room.querySelectorAll('.blades').forEach((f) => { if (hit(at, box(f))) out.push(words + ': the fan touches the name'); if (box(f).width < 30) out.push(words + ': the fan is too small'); });
    room.querySelectorAll('.chip,.temp').forEach((c) => room.querySelectorAll('.blades').forEach((f) => { if (hit(box(c), box(f))) out.push(words + ': the fan touches the temperature'); }));
    if (buttons.some((b) => hit(at, b))) out.push(words + ': a button touches the name');
    /* Furniture stands on the floor line, at 222 of 276. */
    const floor = box(still).top + box(still).height * 222 / 276; if (buttons.some((b) => b.top + 4 < floor)) out.push(words + ': a button covers the furniture');
    /* Open windows and doors stay inside the room, and do not touch the name. */
    room.querySelectorAll('.art > .sash, .art > .swing').forEach((l) => { if (getComputedStyle(l).opacity === '0') return; const s = box(l), r = box(room); if (s.left + 2 < r.left || s.right - 2 > r.right) out.push(words + ': an open window or door is cut'); if (hit(at, s)) out.push(words + ': an open window or door touches the name'); });
    if (box(still).height * 168 / 276 < 60) out.push(words + ': the furniture is too small');
    if (box(room).right > box(room.parentElement).right + 1) out.push(words + ': the room is outside its row');
  });
  return out;
};
for (const home of [4, 5, 8, 14]) for (const layout of ['wall', 'phone', 'computer']) {
  test(`${home} rooms on the ${layout}: names, fans, buttons and furniture do not touch`, { skip }, async () => {
    const { page } = await open(home, layout, '&layout=' + layout, { reducedMotion: 'reduce' }); await page.evaluate(() => document.fonts.ready); assert.deepEqual(await page.evaluate(faults), []);
    for (const [width, height] of { wall: [[1280, 744], [1920, 1200], [1024, 600]], phone: [[360, 740], [430, 932]], computer: [[1280, 720], [1920, 1080]] }[layout]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(80); assert.deepEqual(await page.evaluate(faults), [], `${width} x ${height}`);
    }
    await page.close();
  });
}
test('on the wall all controls of a room fit without a scroll', { skip }, async () => {
  for (const home of [4, 5, 8, 14]) {
    const { page } = await open(home, 'wall', '&layout=wall');
    for (const height of [800, 744]) {
      await page.setViewportSize({ width: 1280, height });
      for (const key of await page.evaluate(() => card.rooms.map((r) => r.key))) {
        await page.evaluate((k) => card.go(k), key); await page.waitForTimeout(60);
        assert.ok(await page.evaluate(() => { const b = card.shadowRoot.querySelector('.body'); return b.scrollHeight <= b.clientHeight + 1; }), `${home} rooms, ${key}, ${height} high`);
      }
    }
    await page.close();
  }
});

test('the bulb button turns on the entry light only, and turns off every light', { skip }, async () => {
  const { page, calls } = await open(8, 'computer', '&layout=computer&lights=off'), bulb = page.getByRole('button', { name: 'Living Room lights' });
  await bulb.click(); assert.equal(await bulb.getAttribute('aria-pressed').then(async () => { await page.waitForTimeout(50); return bulb.getAttribute('aria-pressed'); }), 'true');
  assert.deepEqual(await calls(), [{ domain: 'light', service: 'turn_on', data: {}, target: { entity_id: ['light.living_room_ceiling'] } }]);
  await page.evaluate(() => { home.put('light.living_room_track', 'on'); home.put('light.living_room_ceiling', 'on'); push(); }); await page.waitForTimeout(80);
  await bulb.click(); const last = (await calls()).pop();
  assert.equal(last.service, 'turn_off'); assert.deepEqual(last.target.entity_id.sort(), ['light.living_room_ceiling', 'light.living_room_track']); await page.close();
});
test('everything off: nothing moves. Something on: it moves', { skip }, async () => {
  const { page } = await open(14, 'wall', '&layout=wall'), moving = () => page.evaluate(() => card.shadowRoot.getAnimations().filter((a) => a.constructor.name === 'CSSAnimation').length);
  assert.ok(await moving() > 0);
  await page.evaluate(() => { for (const id in home.states) if (!/^(sun|weather|sensor|cover)/.test(id)) home.put(id, 'off'); push(); }); await page.waitForTimeout(700);
  assert.equal(await moving(), 0); await page.close();
});
test('moving parts use only transform and opacity', { skip }, async () => {
  const { page } = await open(14, 'wall', '&layout=wall');
  const used = await page.evaluate(() => [...new Set(card.shadowRoot.getAnimations().flatMap((a) => a.effect.getKeyframes().flatMap(Object.keys)))].filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)));
  assert.deepEqual(used.sort(), ['opacity', 'transform']); await page.close();
});
test('the motion follows the device state', { skip }, async () => {
  const { page } = await open(8, 'wall', '&layout=wall');
  /* The names of the animations and the style of one room, after a change. */
  const after = async (id, state, attributes = {}) => {
    await page.evaluate(([id, state, attributes]) => { home.put(id, state, attributes); push(); }, [id, state, attributes]); await page.waitForTimeout(80);
    return page.evaluate(() => { const room = [...card.shadowRoot.querySelectorAll('.room')].find((r) => r.querySelector('.name').textContent === 'Living Room'); return { moves: [...new Set(card.shadowRoot.getAnimations().filter((a) => room.contains(a.effect.target)).map((a) => a.animationName).filter(Boolean))], look: room.className, style: room.getAttribute('style') }; });
  };
  const num = (x, name) => parseFloat(x.style.match(new RegExp(`--${name}:([\\d.]+)`))[1]), fan = 'fan.living_room_ceiling_fan', tv = 'media_player.living_room_tv', curtain = 'cover.living_room_curtain', ac = 'climate.living_room_ac', speaker = 'media_player.living_room_speaker', lamp = 'light.living_room_floor_lamp';
  const pane = 'binary_sensor.living_room_right_window'; assert.ok((await after(fan, 'off')).moves.includes('billow'), 'the curtain moves at an open window'); await after(pane, 'off');
  const slow = await after(fan, 'on', { percentage: 20 }), quick = await after(fan, 'on', { percentage: 100 });
  for (const m of ['leaves', 'billow', 'blade']) assert.ok(quick.moves.includes(m), m);
  assert.ok(num(quick, 'turn') < num(slow, 'turn'));
  const off = await after(fan, 'off'); for (const m of ['leaves', 'billow', 'blade']) assert.ok(!off.moves.includes(m), m);
  assert.ok((await after(tv, 'playing')).moves.includes('flicker')); const paused = (await after(tv, 'paused')).moves; assert.ok(!paused.includes('flicker') && !paused.includes('evening'));
  assert.match((await after(curtain, 'closing', { current_position: 60 })).look, /gliding/); assert.doesNotMatch((await after(curtain, 'closed', { current_position: 0 })).look, /gliding/);
  assert.ok(num(await after(lamp, 'on', { brightness: 255 }), 'bright') > num(await after(lamp, 'on', { brightness: 20 }), 'bright'));
  await after(ac, 'cool', { temperature: 23, current_temperature: 24 }); const near = await after(ac, 'cool'), far = await after(ac, 'cool', { current_temperature: 29 }); assert.ok(num(far, 'work') < num(near, 'work'));
  assert.ok(num(await after(speaker, 'playing', { volume_level: 0.8 }), 'beat') < num(await after(speaker, 'playing', { volume_level: 0.1 }), 'beat'));
  await page.close();
});
test('"reduce motion" stops the moving parts', { skip }, async () => {
  const { page } = await open(14, 'wall', '&layout=wall', { reducedMotion: 'reduce' }); assert.equal(await page.evaluate(() => card.shadowRoot.getAnimations().length), 0); await page.close();
});
test('an open door or window is open in the drawing, in the words at the top, and first on the room page', { skip }, async () => {
  const { page, calls } = await open(8, 'computer', '&layout=computer'), look = (name) => page.evaluate((n) => [...card.shadowRoot.querySelectorAll('.row .room')].find((r) => r.querySelector('.name').textContent === n).className.match(/\w+-open/g).filter((c) => c !== 'c-open'), name);
  const top = () => page.evaluate(() => card.shadowRoot.querySelector('.sum').innerText.split('\n').slice(1).join(' ')), set = async (id, state) => { await page.evaluate(([id, state]) => { home.put(id, state); push(); }, ['binary_sensor.' + id, state]); await page.waitForTimeout(80); };
  assert.deepEqual(await look('Living Room'), ['window-open', 'door-open']); assert.deepEqual(await look('Kitchen'), []); assert.equal(await top(), 'Doors and windows open in 4 rooms');
  await set('bathroom_window', 'off'); await set('laundry_side_door', 'off'); await set('living_room_patio_door', 'off'); assert.deepEqual(await look('Living Room'), ['window-open']); assert.equal(await top(), 'Windows open in Office and Living Room');
  await set('living_room_left_window', 'unavailable'); await page.evaluate(() => card.go('living_room')); await page.waitForTimeout(80);
  assert.deepEqual(await page.evaluate(() => [...card.shadowRoot.querySelectorAll('.openings li')].map((l) => l.textContent)), ['Right WindowOpen', 'Left WindowNo signal', 'Patio DoorClosed']);
  await set('living_room_right_window', 'off'); await set('office_window', 'off'); assert.equal(await top(), ''); assert.deepEqual(await calls(), []); await page.close();
});
test('each drawing shows a door and a window when the room has sensors for them', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer');
  const bad = await page.evaluate(async (pictures) => {
    const bad = []; for (const p of pictures) {
      const states = {}, entities = {}; for (const k of ['window', 'door']) { const id = 'binary_sensor.' + k; entities[id] = { entity_id: id, area_id: p }; states[id] = { entity_id: id, state: 'on', attributes: { device_class: k, friendly_name: k } }; }
      card.setConfig({ layout: 'computer', rows: [[p]], rooms: { [p]: { picture: p } } }); card.hass = { states, entities, areas: { [p]: { area_id: p, name: p } }, devices: {}, language: 'en' }; await new Promise((r) => setTimeout(r, 60));
      const art = card.shadowRoot.querySelector('.art'), n = [art.querySelectorAll(':scope > .sash').length, art.querySelectorAll(':scope > .swing').length]; if (n[1] !== 1 || n[0] !== (p === 'garden' ? 0 : 2)) bad.push(p + n);
    } return bad;
  }, PICTURES); assert.deepEqual(bad, []); await page.close();
});
test('a sensor that becomes a door sensor later appears', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer'), id = 'binary_sensor.bathroom_hatch', found = () => page.evaluate(() => card.rooms.find((r) => r.key === 'bathroom').openings.length);
  await page.evaluate((id) => { home.put(id, 'off'); home.register(id, { area_id: 'bathroom' }, 'Hatch'); push(); }, id); assert.equal(await found(), 0);
  await page.evaluate((id) => { home.put(id, 'off', { device_class: 'door' }); push(); }, id); assert.equal(await found(), 1); await page.close();
});
test('the layout follows the device', { skip }, async () => {
  for (const [layout, options] of [['phone', { hasTouch: true, isMobile: true }], ['wall', { hasTouch: true, isMobile: true }], ['computer', {}]]) { const x = await open(8, layout, '', options); assert.equal(await x.kind(), layout); await x.page.close(); }
});
test('the wall follows the sun, the phone follows the dark theme', { skip }, async () => {
  const night = async (layout, query, colorScheme) => { const x = await open(4, layout, `&layout=${layout}${query}`, { colorScheme }), r = await x.page.evaluate(() => !!card.shadowRoot.querySelector('.home.night')); await x.page.close(); return r; };
  assert.equal(await night('wall', '&night=1', 'light'), true); assert.equal(await night('wall', '', 'dark'), false);
  assert.equal(await night('phone', '&night=1', 'light'), false); assert.equal(await night('phone', '', 'dark'), true);
});
test('on a computer a room opens on the other side', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer');
  for (const [key, side] of [['living_room', 'at-right'], ['kitchen', 'at-left']]) { await page.evaluate((k) => card.go(k), key); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => card.shadowRoot.querySelector('aside').className), side); }
  await page.close();
});
test('swipe right goes back on a phone', { skip }, async () => {
  const { page } = await open(8, 'phone', '&layout=phone', { hasTouch: true, isMobile: true }); await page.evaluate(() => card.go('kitchen')); await page.waitForTimeout(400);
  const cdp = await page.context().newCDPSession(page), touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 300 }] });
  await touch('touchStart', 60); for (const x of [90, 140, 200, 260]) await touch('touchMove', x); await touch('touchEnd');
  await page.waitForFunction(() => !card.shadowRoot.querySelector('.page'), null, { timeout: 2000 }); await page.close();
});
test('the new state shows at once. After an error it goes back, with a message', { skip }, async () => {
  const { page } = await open(8, 'computer', '&layout=computer&lights=off');
  await page.evaluate(() => { const old = home.hass; home.hass = () => ({ ...old(), callService: async () => { await new Promise((r) => setTimeout(r, 200)); throw new Error('test'); } }); push(); });
  const bulb = page.getByRole('button', { name: 'Kitchen lights' }); await bulb.click(); await page.waitForTimeout(60); assert.equal(await bulb.getAttribute('aria-pressed'), 'true');
  await page.waitForTimeout(300); assert.equal(await bulb.getAttribute('aria-pressed'), 'false'); assert.match(await page.getByRole('status').textContent(), /did not work/); await page.close();
});
test('a room without an area says what to change', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer'); await page.evaluate(() => { card.setConfig({ rows: [['garden']] }); card.go('garden'); }); await page.waitForTimeout(150);
  assert.match(await page.evaluate(() => card.shadowRoot.querySelector('.hint').textContent), /no area for "garden"/); await page.close();
});
test('devices that arrive late appear', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer'); await page.evaluate(() => { home.put('fan.kitchen_new', 'on', { supported_features: 49, percentage: 40, percentage_step: 20 }); home.register('fan.kitchen_new', { area_id: 'kitchen' }, 'New Fan'); push(); });
  await page.getByRole('button', { name: 'Kitchen fan' }).waitFor({ timeout: 2000 }); await page.close();
});

test('an AC with the modes auto and heat_cool gives each button its own name', { skip }, async () => {
  const { page } = await open(4, 'computer', '&layout=computer');
  await page.evaluate(() => { home.put('climate.bedroom_ac', 'heat_cool', { hvac_modes: ['off', 'heat_cool', 'auto'] }); home.entities = { ...home.entities }; push(); card.find(); card.go('bedroom'); });
  for (const name of ['Both', 'Auto']) assert.equal(await page.getByRole('button', { name, exact: true }).count(), 1, name);
  await page.close();
});
