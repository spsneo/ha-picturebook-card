import { COLORS, colorCss } from './colors';
import { readConfig, giveColors, findRooms, watched, guessPicture } from './home';
import { drawingOf, widthOf, artHtml } from './drawing';
import { homeHtml, ICON, lightIcon, OPENINGS } from './pages';
import { mount } from './template';
import { STYLE, FONT, VERSION } from './assets';

const AWAY = ['unavailable', 'unknown'];
const WEATHER = { 'clear-night': 'Clear', sunny: 'Clear', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', rainy: 'Rain', pouring: 'Heavy rain', lightning: 'Thunder', 'lightning-rainy': 'Thunderstorm', windy: 'Wind', 'windy-variant': 'Wind', hail: 'Hail', snowy: 'Snow', 'snowy-rainy': 'Sleet' };
const MODES = { off: ['Off', 'Off', ICON.power], cool: ['Cool', 'Cooling', ICON.cool], heat: ['Heat', 'Heating', ICON.heat], heat_cool: ['Auto', 'Auto', ICON.auto], auto: ['Auto', 'Auto', ICON.auto], dry: ['Dry', 'Drying', ICON.dry], fan_only: ['Fan', 'Fan only', ICON.fan] };
const t = (sel, kind = 'sel', away = false) => 't' + (sel ? ' ' + kind : '') + (away ? ' gone' : '');

class PictureBookCard extends HTMLElement {
  constructor() {
    super(); this.attachShadow({ mode: 'open' });
    const style = document.createElement('style'); style.textContent = STYLE + colorCss();
    this.stage = document.createElement('div'); this.stage.className = 'stage'; this.shadowRoot.append(style, this.stage);
    this.open = ''; this.told = ''; this.want = {}; this.rooms = [];
    this.fit = this.fit.bind(this); this.draw = this.draw.bind(this); this.onKey = (e) => { if (e.key === 'Escape' && this.open) this.go(''); }; this.onBack = () => { if (this.pushed) { this.pushed = false; this.go('', true); } };
    this.theme = window.matchMedia('(prefers-color-scheme: dark)'); this.touch = window.matchMedia('(hover: none) and (pointer: coarse)');
    this.stage.addEventListener('pointerdown', () => this.rest()); this.swipes();
  }
  setConfig(config) {
    this.config = readConfig(config, Object.keys(COLORS));
    this.colors = giveColors(this.config.rooms, (p) => drawingOf(p).color, Object.keys(COLORS));
    this.open = ''; this.built = ''; if (this._hass) this.find(); this.fit();
  }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 'full' }; }
  /* The card picker asks for a first example: the areas of this home that have a clear picture. */
  static getStubConfig(hass) {
    const areas = Object.values((hass && hass.areas) || {}).map((a) => [a.area_id, guessPicture(a.area_id) || guessPicture(a.name)]).filter((a) => a[1]).slice(0, 8);
    const rooms = Object.fromEntries(areas.filter(([id, p]) => guessPicture(id) !== p).map(([id, picture]) => [id, { picture }])), ids = areas.length ? areas.map((a) => a[0]) : ['living_room', 'kitchen', 'bedroom', 'bathroom'];
    return { rows: [ids.slice(0, Math.ceil(ids.length / 2)), ids.slice(Math.ceil(ids.length / 2))].filter((r) => r.length), ...(Object.keys(rooms).length ? { rooms } : {}) };
  }

  set hass(h) {
    const old = this._hass; this._hass = h; if (!this.config) return;
    const moved = !old || ['areas', 'devices', 'entities'].some((k) => old[k] !== h[k]) || this.missing !== this.count(h) || this.sensors.some((id) => this.kindIn(old, id) !== this.kindIn(h, id));
    if (moved) this.find();
    if (moved || this.ids.some((id) => old.states[id] !== h.states[id])) this.draw();
  }
  get hass() { return this._hass; }
  /* Entities can arrive after the first picture, for example when Home Assistant starts. */
  count(h) { let n = 0; for (const id in h.states) n += 1; return n; }
  /* "Show as" in Home Assistant can make a sensor a door or window sensor later. */
  kindIn(h, id) { const s = h.states[id]; return s && s.attributes.device_class; }
  find() {
    const h = this._hass; this.missing = this.count(h); this.rooms = findRooms(h, this.config);
    this.weather = this.config.weather || Object.keys(h.states).find((id) => id.startsWith('weather.'));
    this.sensors = this.rooms.flatMap((r) => r.sensors);
    this.ids = [...watched(this.rooms), 'sun.sun', this.weather].filter(Boolean);
  }

  connectedCallback() {
    if (!PictureBookCard.font) { PictureBookCard.font = new FontFace('Figtree', `url(data:font/woff2;base64,${FONT})`, { weight: '300 900' }); PictureBookCard.font.load().then((f) => document.fonts.add(f)).catch(() => {}); }
    window.addEventListener('resize', this.fit); window.addEventListener('keydown', this.onKey); window.addEventListener('popstate', this.onBack); this.theme.addEventListener('change', this.draw);
    this.eye = new ResizeObserver(this.fit); this.eye.observe(this);
    this.tick = setInterval(() => { const m = new Date().getMinutes(); if (m !== this.minute) { this.minute = m; this.fit(); this.draw(); } }, 1000);
    this.fit(); this.draw();
  }
  disconnectedCallback() {
    window.removeEventListener('resize', this.fit); window.removeEventListener('keydown', this.onKey); window.removeEventListener('popstate', this.onBack); this.theme.removeEventListener('change', this.draw);
    this.eye.disconnect(); clearInterval(this.tick); [this.idle, this.timer, this.acTimer].forEach(clearTimeout); this.open = ''; this.told = '';
  }

  /* ---- size and layout ---- */
  fit() {
    const w = this.clientWidth; if (!w || !this.config) return;
    const asked = this.config.layout, room = window.innerHeight - Math.max(0, this.getBoundingClientRect().top + window.scrollY);
    const kind = asked !== 'auto' ? asked : w < 760 ? 'phone' : this.touch.matches && w > window.innerHeight ? 'wall' : 'computer', css = this.stage.style;
    if (kind === 'wall') {
      const k = Math.min(w / 1280, Math.max(room, 300) / 680), high = Math.max(room, 300) / k;
      css.width = w / k + 'px'; css.setProperty('--h', high + 'px'); css.transform = k === 1 ? '' : `scale(${k})`; css.transformOrigin = '0 0'; this.style.height = high * k + 'px'; this.style.overflow = 'hidden';
    } else { css.width = ''; css.transform = ''; css.setProperty('--h', Math.max(560, room) + 'px'); this.style.height = ''; this.style.overflow = ''; }
    if (kind !== this.kind) { this.kind = kind; this.draw(); }
  }
  /* On a phone the rows are packed again, so that each room stays wide enough to touch. */
  rowsFor(rooms) {
    const at = (key) => rooms.findIndex((r) => r.key === key);
    if (this.kind !== 'phone') return this.config.rows.map((row) => row.map(at));
    /* Of all ways to break the list into rows, take the one where the rows are most equally full. The order stays. */
    const full = 480, need = (r) => r.name.length * 9.5 + 30 + (r.temperature || r.acs.length ? 36 : 0) + (r.acs.length ? 37 : 0) + (r.speakers.length ? 25 : 0), best = [{ cost: 0, rows: [] }];
    rooms.forEach((_, end) => {
      let sum = 0, wide = 0;
      for (let from = end; from >= 0; from -= 1) {
        sum += rooms[from].weight; wide += need(rooms[from]); if (from < end && (sum > 560 || wide > 370)) break;
        const cost = best[from].cost + Math.min(1, Math.abs(sum - full) / full) ** 2;
        if (!best[end + 1] || cost < best[end + 1].cost) best[end + 1] = { cost, rows: [...best[from].rows, rooms.slice(from, end + 1).map((r, i) => from + i)] };
      }
    });
    const { rows } = best[rooms.length];
    return rows;
  }
  build() {
    const phone = this.kind === 'phone';
    const rooms = this.rooms.map((r) => {
      const sensor = (k) => r.openings.some((o) => o.kind === k), has = { window: sensor('window'), door: sensor('door'), roller: sensor('roller'), fan: r.fans.length, aside: phone && r.acs.length, tv: r.tvs.length, curtains: r.curtains, lights: r.lights.length }, width = widthOf(r.picture, has), art = artHtml(r.picture, has);
      return { ...r, width, weight: Math.round(width * r.grow), art, tileArt: phone ? art : artHtml(r.picture, { ...has, noFan: 1 }) };
    });
    const shape = phone + rooms.map((r) => [r.key, r.weight, r.art.length, !!r.fans.length, !!r.lights.length, !!r.acs.length, !!r.speakers.length, !!r.temperature, r.name]).join();
    if (shape === this.built) return; this.built = shape;
    const rows = this.rowsFor(rooms); this.show = mount(this.stage, homeHtml(rooms, rows, phone)); this.stage.style.setProperty('--rows', rows.length);
    /* On a computer a room opens on the side away from the room that you click. */
    this.side = {}; rows.forEach((row) => { const all = row.reduce((a, i) => a + rooms[i].weight, 0); let x = 0; row.forEach((i) => { this.side[rooms[i].key] = (x + rooms[i].weight / 2) / all > 0.5 ? 'at-left' : 'at-right'; x += rooms[i].weight; }); });
  }
  draw() {
    if (this.due) return;
    this.due = requestAnimationFrame(() => { this.due = 0; if (!this._hass || !this.config || !this.kind || !this.isConnected) return; this.build(); this.show(this.view()); });
  }

  /* ---- moving between pages ---- */
  go(open, back) {
    if (open === this.open) return;
    if (this.kind === 'phone') {
      if (open) { this.was = window.scrollY; try { history.pushState({ ...(history.state || {}), picturebook: 1 }, ''); this.pushed = true; } catch (e) { this.pushed = false; } } else if (this.pushed && !back) { this.pushed = false; history.back(); }
      const y = open ? 0 : this.was || 0; requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
    }
    this.open = open; this.rest(); this.draw();
  }
  /* The wall goes back to the whole home when nobody touches it. */
  rest() { clearTimeout(this.idle); if (this.kind === 'wall' && this.open) this.idle = setTimeout(() => this.go(''), 90000); }
  swipes() {
    let p = null; const on = (name, f) => this.stage.addEventListener(name, f, { passive: false }), page = () => this.stage.querySelector('.page');
    on('touchstart', (e) => { p = null; if (this.kind !== 'phone' || !this.open || e.touches.length > 1) return; e.stopPropagation(); p = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: Date.now() }; });
    on('touchmove', (e) => {
      if (!p) return; const x = e.touches[0].clientX - p.x, y = Math.abs(e.touches[0].clientY - p.y);
      if (!p.on) { if (y > 10 && y > x) { p = null; return; } if (x > 12 && x > y * 1.5) p.on = true; else return; }
      if (e.cancelable) e.preventDefault(); e.stopPropagation(); p.far = Math.max(0, x); page().style.transform = `translateX(${p.far}px)`;
    });
    const end = (ok) => { if (!p || !p.on) { p = null; return; } const gone = ok && (p.far > 110 || (p.far > 40 && p.far / (Date.now() - p.at) > 0.5)); p = null; if (gone) this.go(''); else if (page()) page().style.transform = ''; };
    on('touchend', () => end(true)); on('touchcancel', () => end(false));
  }

  /* ---- what Home Assistant says, with a short-lived "just touched" value on top ---- */
  val(id) { const s = this._hass.states[id]; return s ? s.state : 'unavailable'; }
  att(id, name) { const s = this._hass.states[id]; return s ? s.attributes[name] : undefined; }
  away(id) { return AWAY.includes(this.val(id)); }
  hope(key, v, ms) { clearTimeout((this.want[key] || {}).t); this.want[key] = { v, until: Date.now() + ms, t: setTimeout(this.draw, ms + 50) }; this.draw(); return this.want[key]; }
  see(key, real) { const w = this.want[key]; if (w) { if (Date.now() < w.until && real !== w.v) return w.v; clearTimeout(w.t); delete this.want[key]; } return real; }
  isOn(id) { return this.see(id, this.val(id) === 'on'); }
  tvOn(id) { return this.see(id, !['off', 'standby', ...AWAY].includes(this.val(id))); }
  position(id) { const p = this.att(id, 'current_position'); return this.see(id, p !== undefined && p !== null ? p : this.val(id) === 'closed' ? 0 : 100); }
  async call(domain, service, id, data = {}) {
    try { await this._hass.callService(domain, service, data, { entity_id: id }); } catch (e) {
      console.error('picturebook-card', domain, service, id, e); [].concat(id).forEach((x) => { delete this.want[x]; delete this.want[x + '#']; }); this.tell('That did not work. Please try again.');
    }
  }
  tell(told) { clearTimeout(this.timer); this.told = told; this.timer = setTimeout(() => { this.told = ''; this.draw(); }, 4000); this.draw(); }

  /* ---- commands ---- */
  /* No fade time here: some dimmers handle it badly. */
  setLights(ids, on) {
    ids = ids.filter((id) => !this.away(id)); if (!ids.length) return;
    const mine = ids.map((id) => [id, this.hope(id, on, 10000)]); this.call('light', on ? 'turn_on' : 'turn_off', ids);
    /* Dimmers can miss a command: look again and repeat it one time. */
    setTimeout(() => { const late = mine.filter(([id, w]) => this.want[id] === w && this.val(id) !== (on ? 'on' : 'off')).map((x) => x[0]); if (late.length) this.call('light', on ? 'turn_on' : 'turn_off', late); }, 4000);
  }
  setFan(f, step) {
    this.hope(f.id, step !== 0, 8000); if (f.speeds && typeof step === 'number') this.hope(f.id + '#', step, 8000);
    if (step === 0) this.call('fan', 'turn_off', f.id); else if (step === true) this.call('fan', 'turn_on', f.id); else this.call('fan', 'set_percentage', f.id, { percentage: Math.round(step / f.speeds * 100) });
  }
  speed(f) { return this.see(f.id + '#', this.val(f.id) === 'on' ? Math.ceil((this.att(f.id, 'percentage') || 0) / 100 * f.speeds - 0.01) : 0); }
  move(ids, open) { ids.filter((id) => !this.away(id) && this.position(id) !== (open ? 100 : 0)).forEach((id) => { this.hope(id, open ? 100 : 0, 45000); this.call('cover', open ? 'open_cover' : 'close_cover', id); }); }
  setMode(id, mode) { this.hope(id, mode, 20000); this.call('climate', 'set_hvac_mode', id, { hvac_mode: mode }); }
  warm(id, by) {
    const now = this.see(id + '#', this.att(id, 'temperature')); if (now === undefined || now === null) return;
    const to = Math.min(this.att(id, 'max_temp') ?? 35, Math.max(this.att(id, 'min_temp') ?? 7, Math.round((now + by * (this.att(id, 'target_temp_step') || 1)) * 10) / 10));
    this.hope(id + '#', to, 20000); clearTimeout(this.acTimer); this.acTimer = setTimeout(() => this.call('climate', 'set_temperature', id, { temperature: to }), 700);
  }
  setVolume(id, v) { v = Math.min(100, Math.max(0, v)); this.hope(id + '#', v, 4000); this.call('media_player', 'volume_set', id, { volume_level: v / 100 }); }

  /* ---- everything the pages need ---- */
  climate(id) {
    const mode = this.see(id, this.val(id)), action = this.want[id] ? '' : this.att(id, 'hvac_action');
    const runs = action ? { heating: 'heat', preheating: 'heat', cooling: 'cool' }[action] : mode;
    return { mode, heat: mode === 'heat' || (mode !== 'cool' && runs === 'heat'), cool: mode === 'cool' || (mode !== 'heat' && runs === 'cool'), moving: runs === 'heat' ? ' heating' : runs === 'cool' ? ' cooling' : '' };
  }
  curtain(r) { const c = r.curtains; if (!c) return 'open'; const low = (ids) => ids.length && ids.reduce((a, id) => a + this.position(id), 0) / ids.length < 50; return low(c.main) ? 'closed' : low(c.sheer) ? 'sheer' : 'open'; }
  openNow(r) { return r.openings.filter((o) => this.val(o.id) === 'on'); }
  gliding(r) { const c = r.curtains; return !!c && [...c.main, ...c.sheer].some((id) => this.want[id] || ['opening', 'closing'].includes(this.val(id))); }
  /* How fast and how strong things move: fan speed, light brightness, AC work and speaker volume. */
  pace(r, lit, fans) {
    const fast = fans[0] && fans[0].speeds ? this.speed(fans[0]) / fans[0].speeds * 5 : 3, near = (v, low, high) => Math.min(high, Math.max(low, v));
    const levels = lit.map((l) => this.att(l.id, 'brightness')).filter((b) => b > 0), level = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length / 255 : 0.7;
    const ac = r.acs.find((a) => this.climate(a.id).moving), gap = ac ? Math.abs(this.see(ac.id + '#', this.att(ac.id, 'temperature')) - this.att(ac.id, 'current_temperature')) : 0;
    const loud = r.speakers.find((s) => this.see(s.id, this.val(s.id)) === 'playing'), volume = loud ? this.att(loud.id, 'volume_level') || 0 : 0;
    return `--turn:${(1.35 - 0.18 * (fast || 3)).toFixed(2)}s;--bright:${(0.5 + 0.7 * level).toFixed(2)};--work:${near(3.4 - 0.4 * (gap || 0), 1.6, 3.4).toFixed(1)}s;--beat:${near(4 - 2.4 * volume, 1.8, 4).toFixed(1)}s`;
  }
  room(r, i) {
    const lit = r.lights.filter((l) => this.isOn(l.id)), on = lit.length > 0, fans = r.fans.filter((f) => this.isOn(f.id)), ac = r.acs.map((a) => this.climate(a.id)).find((a) => a.heat || a.cool) || {};
    const warm = r.temperature ? parseFloat(this.val(r.temperature)) : r.acs.length ? parseFloat(this.att(r.acs[0].id, 'current_temperature')) : NaN, tvs = r.tvs.filter((x) => this.tvOn(x.id)), open = this.openNow(r), kinds = ['window', 'door', 'roller'].filter((k) => open.some((o) => o.kind === k));
    return {
      name: r.name, label: 'Open ' + r.name, on, lit, heat: !!ac.heat, cool: !!ac.cool, temp: Number.isFinite(warm) ? Math.round(warm) + '°' : '', music: r.speakers.some((s) => this.see(s.id, this.val(s.id)) === 'playing'),
      cls: `room k-${this.colors[i]} c-${this.curtain(r)}${on ? ' on' : ''}${fans.length ? ' fan-on' : ''}${tvs.length ? ' tv-on' : ''}${tvs.length && tvs.every((x) => ['paused', 'idle'].includes(this.val(x.id))) ? ' tv-still' : ''}${this.gliding(r) ? ' gliding' : ''}${kinds.map((k) => ` ${k}-open`).join('')}${ac.moving || ''}`,
      open,
      pace: this.pace(r, lit, fans), enter: () => this.go(r.key),
      bulbCls: on ? 'sw up' : 'sw', bulbLabel: r.name + ' lights', bulb: () => (on ? this.setLights(lit.map((l) => l.id), false) : this.setLights(r.entry, true)),
      fanOn: fans.length > 0, fanCls: fans.length ? 'sw up' : 'sw', fanLabel: r.name + ' fan', fanFlip: () => (fans.length ? fans.forEach((f) => this.setFan(f, 0)) : r.fans.forEach((f) => this.setFan(f, true))),
    };
  }
  /* Door and window sensors: the open ones first. */
  openings(r) {
    const open = this.openNow(r), silent = r.openings.filter((o) => this.away(o.id)), some = (f) => r.openings.some(f), rest = r.openings.filter((o) => !open.includes(o) && !silent.includes(o));
    return { cls: 'box' + (r.openings.length > 3 ? ' wide-box' : ''), title: !some((o) => o.kind !== 'window') ? 'Windows' : some((o) => o.kind === 'window') ? 'Doors and windows' : 'Doors', word: open.length ? open.length + ' open' : silent.length ? 'No signal' : 'All closed',
      list: [...open, ...silent, ...rest].map((o) => ({ name: o.name, window: o.kind === 'window', door: o.kind !== 'window', word: open.includes(o) ? 'Open' : silent.includes(o) ? 'No signal' : 'Closed', cls: open.includes(o) ? 'is-open' : silent.includes(o) ? 'gone' : '' })) };
  }
  page(r, v, i) {
    const word = (id, text) => (this.away(id) ? 'No signal' : text), c = r.curtains, at = this.curtain(r), all = c ? [...c.main, ...c.sheer] : [];
    const part = c && c.main.some((id) => { const p = this.position(id); return p > 5 && p < 95; }), none = c && c.main.every((id) => this.away(id));
    const boxes = r.acs.length + r.fans.length + (c ? 1 : 0) + r.tvs.length + r.speakers.length + (r.openings.length ? 1 : 0);
    const volume = (m) => this.see(m.id + '#', Math.round((this.att(m.id, 'volume_level') || 0) * 100));
    return {
      ...v, cls: `page ${v.cls}${boxes > 4 || r.lights.length > 7 ? ' many' : ''}`, cols: boxes > 4 ? Math.ceil((boxes + (r.openings.length > 3 ? 1 : 0)) / 2) : Math.max(boxes, 2), ['is' + i]: true, hasLights: r.lights.length > 0, noLights: !r.lights.length, more: !!(r.acs.length || r.fans.length || c || r.tvs.length || r.speakers.length || r.openings.length),
      hint: !r.area ? `Home Assistant has no area for "${r.key}". Add "area:" to this room in the card's YAML.` : r.lights.length || r.acs.length || r.fans.length || c || r.tvs.length || r.speakers.length || r.openings.length ? '' : `No lights, fans, AC, curtains, TV, speakers, or door and window sensors are in the area "${r.name}".`,
      allCls: 'all ' + (v.on ? 'turn-off' : 'turn-on'), allText: v.on ? 'Turn all off' : 'Turn on', count: v.on ? `${v.lit.length} of ${r.lights.length} on` : r.entry.map((id) => (r.lights.find((l) => l.id === id) || { name: 'Entry light' }).name).join(' + '),
      lights: r.lights.map((l) => { const on = this.isOn(l.id); return { name: l.name, on, icon: lightIcon(l.name), cls: t(on, 'lit', this.away(l.id)), flip: () => this.setLights([l.id], !on) }; }),
      acs: r.acs.map((a) => {
        const s = this.climate(a.id), to = this.see(a.id + '#', this.att(a.id, 'temperature')), low = this.att(a.id, 'target_temp_low'), high = this.att(a.id, 'target_temp_high'), one = to !== undefined && to !== null, two = !one && low !== undefined && low !== null, m = MODES[s.mode];
        return { name: a.name, cls: 'box' + (s.heat ? ' hot' : s.cool ? ' cold' : ''), word: word(a.id, (s.heat || s.cool) && !s.moving ? 'Ready' : m ? m[1] : s.mode), set: one ? to + '°' : two ? `${low}–${high}°` : '–', setCls: (two ? 'wide' : '') + (s.mode === 'off' ? ' dim' : ''), fixed: !one, less: () => this.warm(a.id, -1), more: () => this.warm(a.id, 1),
          modes: Object.keys(MODES).filter((k) => a.modes.includes(k)).slice(0, 4).map((k) => ({ name: k === 'heat_cool' && a.modes.includes('auto') ? 'Both' : MODES[k][0], icon: MODES[k][2], on: s.mode === k, cls: t(s.mode === k), go: () => this.setMode(a.id, k) })) };
      }),
      fans: r.fans.map((f) => {
        const on = this.isOn(f.id), n = f.speeds ? this.speed(f) : 0;
        return { name: f.name, on, word: word(f.id, on ? (n ? 'Speed ' + n : 'On') : 'Off'), cls: t(on, 'lit') + ' round big', flip: () => this.setFan(f, on ? 0 : true), bars: f.speeds > 1 && Array.from({ length: f.speeds }, (_, k) => ({ h: 100 - (f.speeds - 1 - k) * 14 + '%', label: `${f.name} speed ${k + 1}`, cls: 'speed' + (on && k < n ? ' lit' : ''), go: () => this.setFan(f, k + 1) })) };
      }),
      curtains: c && { word: none ? 'No signal' : this.gliding(r) ? 'Moving' : part ? 'Partly open' : { open: 'Open', sheer: 'Sheer', closed: 'Closed' }[at], hasSheer: c.sheer.length > 0, c0: t(!none && at === 'open'), c1: t(!none && at === 'sheer'), c2: t(!none && at === 'closed'),
        open: () => this.move(all, true), half: () => { this.move(c.main, true); this.move(c.sheer, false); }, close: () => this.move(c.main, false) },
      openings: r.openings.length > 0 && this.openings(r),
      media: [...r.tvs, ...r.speakers].map((m) => {
        const on = m.tv ? this.tvOn(m.id) : this.see(m.id, this.val(m.id)) === 'playing', v2 = volume(m);
        return { name: m.name, on, word: word(m.id, m.tv ? (on ? 'On' : 'Off') : on ? 'Playing' : this.val(m.id) === 'off' ? 'Off' : 'Paused'), label: `${m.name}: ${m.tv ? (on ? 'turn off' : 'turn on') : on ? 'pause' : 'play'}`, icon: m.tv ? ICON.power : on ? ICON.pause : ICON.play, iconCls: 'icon' + (m.tv ? '' : ' solid'), cls: t(on, 'lit') + ' round big',
          flip: () => { this.hope(m.id, m.tv ? !on : on ? 'paused' : 'playing', m.tv ? 12000 : 5000); this.call('media_player', m.tv ? (on ? 'turn_off' : 'turn_on') : on ? 'media_pause' : 'media_play', m.id); },
          volume: m.volume && (on || !m.tv) && v2 + '%', softer: () => this.setVolume(m.id, v2 - 5), louder: () => this.setVolume(m.id, v2 + 5) };
      }),
    };
  }
  view() {
    const now = new Date(), h = this._hass, moon = this.val('sun.sun') === 'below_horizon', sun = !!h.states['sun.sun'];
    /* The wall follows the sun. The phone and the computer follow the light or dark theme of the device. */
    const night = this.kind === 'wall' && sun ? moon : this.theme.matches, lang = h.language || 'en', clock = (h.locale || {}).time_format;
    const text = (o) => { try { return new Intl.DateTimeFormat(lang, o).formatToParts(now); } catch (e) { return new Intl.DateTimeFormat('en', o).formatToParts(now); } };
    const out = { night, sunUp: sun ? !moon : !night, moonUp: sun ? moon : night, leave: () => this.go(''), told: this.told };
    out.clock = text({ hour: 'numeric', minute: '2-digit', ...(clock === '12' || clock === '24' ? { hour12: clock === '12' } : {}) }).filter((p) => p.type === 'hour' || p.type === 'minute').map((p) => p.value).join(':');
    out.date = text({ weekday: 'long', day: 'numeric', month: 'long' }).map((p) => p.value).join('');
    const w = this.weather, deg = w ? this.att(w, 'temperature') : undefined, sky = w ? WEATHER[this.val(w)] || '' : '';
    out.degrees = deg === undefined || deg === null ? '' : Math.round(deg) + '°'; out.weather = this.kind === 'wall' ? [out.degrees, sky].filter(Boolean).join(', ') : sky;
    this.rooms.forEach((r, i) => { out['r' + i] = this.room(r, i); });
    const named = (what, test, most) => { const names = this.rooms.filter((r, i) => test(out['r' + i])).map((r) => r.name); return !names.length ? '' : what + (names.length > most ? `${names.length} rooms` : names.join(', ').replace(/, ([^,]*)$/, ' and $1')); };
    out.sum = named('Lights on in ', (r) => r.on, this.kind === 'phone' ? 2 : 3) || 'All lights are off';
    const open = this.rooms.flatMap((r, i) => out['r' + i].open), windows = open.some((o) => o.kind === 'window'), doors = open.some((o) => o.kind !== 'window');
    out.opened = named(`${windows && doors ? 'Doors and windows' : windows ? 'Windows' : 'Doors'} open in `, (r) => r.open.length, 2);
    const at = this.rooms.findIndex((r) => r.key === this.open), side = at >= 0 && this.kind === 'computer';
    if (at >= 0) { out.o = this.page(this.rooms[at], out['r' + at], at); if (side) out['r' + at].cls += ' picked'; }
    out.side = side; out.full = at >= 0 && !side; out.where = this.side[this.open];
    out.cls = `home ${this.kind} ${night ? 'night' : 'day'}${out.full ? ' away' : ''}`;
    return out;
  }
}

if (!customElements.get('picturebook-card')) customElements.define('picturebook-card', PictureBookCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'picturebook-card', name: 'Picturebook Card', description: 'Your home as a picture book. Pick a drawing for each room.' });
console.info(`Picturebook Card ${VERSION}`);
