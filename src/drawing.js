/* From one drawing to HTML. The still part is one SVG. Each moving part is its own HTML layer,
   so a slow wall panel animates only transform and opacity. CSS classes on the room do the rest. */
import { DRAWINGS } from './drawings';

const H = 276, FLOOR = 222, BLADES = 42;
export const drawingOf = (picture) => DRAWINGS[picture];

const box = (x, y, w, h, rx, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}"/>`;
const folds = (x, y, w, h, n, cls) => Array.from({ length: n }, (_, i) => box((x + w * (i + 1) / (n + 1)).toFixed(1), y, 2.5, h, 0, cls)).join('');

/* One side of an open curtain. `way` is 1 for the left side and -1 for the right side. */
const drape = (x, y, h, way) => `M${x} ${y}h${16 * way}q${-2 * way} ${h / 2} ${-10 * way} ${h}h${-6 * way}z`;
/* What you see through an open window or a garage door that is up. */
const outside = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="out"/><path d="M${x} ${y + h * 0.74}q${w * 0.3} ${-h * 0.26} ${w * 0.56} ${-h * 0.06}t${w * 0.44} ${-h * 0.08}V${y + h}H${x}z" class="hill"/>`;
/* One half of a window that a sensor watches. */
const leaf = (x, y, w, h) => box(x, y, w, h, 4, 'light') + box(x + 4, y + 4, w - 8, h - 8, 2, 'glass');
const panel = (x, y, w, h) => box(x, y, w, h, 2, 'main') + box(x + w * 0.19, y + 12, w * 0.62, h * 0.34, 4, 'glass') + box(x + w * 0.19, y + h * 0.52, w * 0.62, h * 0.37, 3, 'tint') + `<circle cx="${x + w * 0.88}" cy="${y + h * 0.57}" r="4" class="pop"/>`;
const post = (x) => `<path d="M${x} 222v-62l6-8 6 8v62z" class="dark"/>`, rails = (x, w) => box(x, 172, w, 5, 0, 'dark') + box(x, 202, w, 5, 0, 'dark');

/* A drawing without a window or a door gets one beside the furniture, when the room has a sensor for it. */
const own = (d, kind) => d.art.includes(`[[${kind} `) || !!(d.swap && d.swap[kind]);
const extras = (d, has) => ({ window: has.window && !d.gate && !own(d, 'window') ? 88 : 0, door: has.door && !own(d, 'door') ? (d.gate ? 64 : 90) : 0 });
export const widthOf = (picture, has) => { const d = drawingOf(picture), more = extras(d, has); return d.width + more.window + more.door; };
const glass = ([x, y, w, h], curtains, breeze, watched) => {
  const X = x + 4, Y = y + 4, W = w - 8, K = h - 8, R = X + W;
  return box(x, y, w, h, 6, 'light') + box(X, Y, W, K, 3, 'glass') + (watched ? box(X + W / 2 - 2.5, Y, 5, K, 0, 'light') + `<g class="view">${outside(X, Y, W, K)}</g>` : '') + (!curtains ? '' : `
    ${breeze ? '' : `<g class="at-open"><path d="${drape(X, Y, K, 1)}${drape(R, Y, K, -1)}" class="cloth"/></g>`}
    <g class="at-sheer">${box(X, Y, W, K, 0, 'net')}${folds(X, Y, W, K, 5, 'cloth')}</g>
    <g class="at-closed">${box(X, Y, W, K, 0, 'cloth')}${folds(X, Y, W, K, 4, 'fold')}</g>`);
};

/* A small view with a sun and two hills. The TV fades between a day view and an evening view. */
const view = ([x, y, w, h], [sky, sun, far, near], left) => {
  const X = x + 3, Y = y + 3, W = w - 6, K = h - 6, q = W / 4, hill = (top, drop, fill) => `<path d="M${X} ${Y + K * top}q${q} ${-K * 0.32} ${2 * q} ${-K * 0.04}t${2 * q} ${-K * drop}V${Y + K - 3}q0 3-3 3H${X + 3}q-3 0-3-3z" fill="${fill}"/>`;
  return `<rect x="${X}" y="${Y}" width="${W}" height="${K}" rx="3" fill="${sky}"/><circle cx="${X + W * (left ? 0.3 : 0.74)}" cy="${Y + K * 0.34}" r="${K * 0.15}" fill="${sun}"/>${hill(0.72, 0.1, far)}${hill(0.9, 0.02, near)}`;
};
const DAY = ['#A9D0F0', '#FFF6D6', '#6E9BC8', '#4C7AA8'], EVENING = ['#F5BE8B', '#FFF1CF', '#C9705F', '#8A4A62'];

const layer = (W, [x, y, w, h], cls, inner, style = '') => `<span class="layer ${cls}" style="left:${x / W * 100}%;top:${y / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%;${style}"><svg viewBox="${x} ${y} ${w} ${h}">${inner}</svg></span>`;

/* On the wall and the computer the fan of a room hangs between the name and the temperature, so it never covers them. */
export const FAN = `<span class="hang" aria-hidden="true"><span class="hung"><svg viewBox="0 0 84 18"><g class="fan"><path d="M42 -300V6" class="line"/>${box(33, 4, 18, 9, 4, 'dark')}<ellipse cx="42" cy="9" rx="42" ry="6" class="dark blur"/></g></svg><span class="layer blades"><svg viewBox="0 0 84 18"><path d="M34 9l-30-4v6zM50 9l30-4v6z" class="dark"/></svg></span></span></span>`;

/* `has` says what the room has: { fan, tv, curtains, lights, window, door, roller }; the last three are sensors. Other parts stay out of the picture. */
export function artHtml(picture, has) {
  const d = drawingOf(picture), W = widthOf(picture, has), more = extras(d, has), layers = []; let glows = 0;
  const parts = {
    fan: ([x]) => {
      if (!has.fan || has.noFan) return '';
      if (has.aside) x -= 22; /* room for the AC sign */
      layers.push(layer(W, [x - BLADES, 24, BLADES * 2, 18], 'blades', `<path d="M${x - 8} 33l-30-4v6zM${x + 8} 33l30-4v6z" class="dark"/>`));
      return `<g class="fan"><path d="M${x} -900V30" class="line"/>${box(x - 9, 28, 18, 9, 4, 'dark')}<ellipse cx="${x}" cy="33" rx="${BLADES}" ry="6" class="dark blur"/></g>`;
    },
    window: (n) => {
      if (has.window) {
        const [x, y, w, h] = n, half = w / 2;
        layers.push(layer(W, [x, y, half, h], 'sash left', leaf(x, y, half, h)), layer(W, [x + half, y, half, h], 'sash right', leaf(x + half, y, half, h)));
      }
      if (has.curtains) {
        const X = n[0] + 4, Y = n[1] + 4, W2 = (n[2] - 8) / 2, K = n[3] - 8, M = X + W2;
        /* The cloth that slides while the curtain opens or closes. */
        [['left', X], ['right', M]].forEach(([side, x]) => layers.push(layer(W, [x, Y, W2, K], 'slide ' + side, box(x, Y, W2, K, 0, 'cloth') + folds(x, Y, W2, K, 3, 'fold'))));
        /* An open curtain moves a little in the air of the fan or of an open window. */
        if (has.fan || has.window) [['left', X, 1], ['right', M + W2 - 16, -1]].forEach(([side, x, way]) => layers.push(layer(W, [x, Y, 16, K], 'at-open billow ' + side, `<path d="${drape(way > 0 ? x : x + 16, Y, K, way)}" class="cloth"/>`)));
      }
      return glass(n, has.curtains, has.fan || has.window, has.window);
    },
    door: ([x, y, w, h]) => {
      const inner = [x + 6, y + 6, w - 12, h - 6];
      if (has.door) layers.push(layer(W, inner, 'swing left', panel(...inner)));
      return box(x, y, w, h, 5, 'dark') + (has.door ? box(...inner, 0, 'through') + `<path d="M${x + 6} 222h${w - 12}l14 20H${x - 2}z" class="spill"/>` : panel(...inner));
    },
    gate: ([x]) => {
      const inner = [x + 14, 158, 38, 60], [X, Y, w, h] = inner;
      layers.push(layer(W, inner, 'swing left', box(X, Y, w, h, 3, 'main') + [1, 2, 3].map((i) => box(X + w * i / 4 - 1.5, Y + 6, 3, h - 12, 1, 'light')).join('')));
      return post(x + 2) + post(x + 52);
    },
    roller: ([x, y, w, h]) => `${has.roller ? outside(x, y, w, h) : ''}<g class="roller">${box(x, y, w, h, 3, 'light')}${Array.from({ length: 6 }, (_, i) => box(x, y + 20 + i * 20, w, 2.5, 0, 'tint')).join('')}</g>`,
    screen: (n) => {
      const [x, y, w, h] = n, r = Math.min(5, h / 7);
      if (has.tv) {
        layers.push(layer(W, n, 'evening', view(n, EVENING, true)));
        const rx = w * 0.78, ry = h * 0.95, cx = x + w / 2, cy = y + h / 2; layers.push(layer(W, [cx - rx, cy - ry, rx * 2, ry * 2], 'flicker', `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`));
      }
      return (has.tv ? `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * 0.78}" ry="${h * 0.95}" class="shine"/>` : '') + box(x, y, w, h, r, 'dark') + (has.tv ? `<g class="show">${view(n, DAY)}</g>` : '');
    },
    tv: (n) => (has.tv ? parts.screen(n) : ''),
    glow: (n, raw) => {
      if (!has.lights) return '';
      const i = glows++, path = raw[0] === 'M', small = !path && n[2] < 20, shape = path ? `<path d="${raw}"/>` : `<circle cx="${n[0]}" cy="${n[1]}" r="${n[2]}"/>`;
      layers.push(layer(W, path ? [0, 0, W, H] : [n[0] - n[2], n[1] - n[2], n[2] * 2, n[2] * 2], 'breath', shape, `--p:${small ? 2.8 : 6}s;--d:${-(i * 1.4 + W % 5).toFixed(1)}s`));
      return shape.replace('/>', ' class="glow"/>');
    },
  };
  /* Leaves move in the air of the fan. Their path starts at the stem, so they turn around that point. */
  const leaves = (path, x, y) => { if (!has.fan) return path; layers.push(layer(W, [x - 40, y - 66, 80, 66], 'leaves', path, `--d:${-(x % 7) / 2}s`)); return ''; };
  let raw = d.art; for (const kind in d.swap || {}) if (has[kind]) raw = raw.replace(...d.swap[kind]);
  const draw = (text) => text.replace(/<path d="M(\d+) (\d+)[^"]*" class="plant"\/>/g, (path, x, y) => leaves(path, +x, +y)).replace(/\[\[(\w+) ([^\]]*)\]\]/g, (m, name, raw) => parts[name](raw.trim().split(/\s+/).map(Number), raw.trim()));
  const art = draw(raw);
  const side = (html, tag, move) => (d.repeat ? [-1, 1].map((n) => `<${tag} ${move(n)}>${html}</${tag}>`).join('') : '');
  /* A fence goes on beside the gate. In its copies there is no second gate. */
  const gap = d.gate && more.door ? post(d.width + 2) + post(d.width + 18) + post(d.width + 34) + post(d.width + 50) + rails(d.width, 64) : '', string = gap && `<path d="M${d.width} 66q32 14 64-4" class="line"/>`;
  const copy = layers.join('');
  const beside = (more.window ? parts.window([d.width + 6, 66, 60, 76]) : '') + (!more.door ? '' : d.gate ? parts.gate([d.width]) + string : parts.door([d.width + more.window + 2, 82, 76, 140]));
  const moving = layers.join('');
  return `<div class="art" style="--r:${W / H};--w:${W}" aria-hidden="true"><svg class="still" viewBox="0 0 ${W} ${H}">${box(-3000, FLOOR, 6000 + W, 900, 0, 'floor')}${side(art + gap + string, 'g', (n) => `transform="translate(${n * W} 0)"`)}${art}${beside}</svg>${side(copy, 'span', (n) => `class="copy" style="left:${n * 100}%"`)}${moving}</div>`;
}
