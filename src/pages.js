/* The HTML of the home page and the room page. One set of pages serves the wall, the phone and the computer: style.css moves the parts. */
import { artHtml, FAN } from './drawing';

const icon = (d, size = 24, width = 1.8) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" stroke-width="${width}" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  back: 'M15 5l-7 7 7 7', power: 'M12 3v9M6.5 6.5a8 8 0 1 0 11 0', less: 'M6 12h12', more: 'M6 12h12M12 6v12',
  bulb: 'M9 17.500h6M10 20.500h4M8.500 14.500a6 6 0 1 1 7 0c-.7.6-1 1.300-1 2h-5c0-.7-.3-1.400-1-2z',
  fan: 'M12 12c-1-3-1-8 2-8s3 4-2 8zM12 12c3-1 8-1 8 2s-4 3-8-2zM12 12c1 3 1 8-2 8s-3-4 2-8zM12 12c-3 1-8 1-8-2s4-3 8 2z',
  cool: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10', heat: 'M12 3c1 5 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.5-4 2.5-5.5.5 1.500 1 2.500 2 3C10.500 9 10.500 6 12 3z',
  auto: 'M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 3v4h-4M6 21v-4h4', dry: 'M12 3c3 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 3-6.500 6-11z',
  softer: 'M4 9v6h4l5 4V5L8 9zM17 12h4', louder: 'M4 9v6h4l5 4V5L8 9zM16 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10',
  note: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  spot: 'M8 3h8v4l2.5 5h-13L8 7zM7 16l-1.5 4M12 16v4M17 16l1.5 4', strip: 'M3 6h18M6 10v3M10 10v7M14 10v7M18 10v3', lamp: 'M8 4h8l3 8H5zM12 12v8M8 20h8',
  wall: 'M5 4v16M5 12h4M9 7h8v10H9z', ceiling: 'M12 3v5M5 14a7 6 0 0 1 14 0zM10 17.5a2 2 0 0 0 4 0', track: 'M3 4h18M8 4v3M16 4v3M6 7h4v5H6zM14 7h4v5h-4zM6 16l-1 3M10 16l1 3M14 16l-1 3M18 16l1 3',
};
/* The word in the light's name chooses the icon. */
export const lightIcon = (name) => ICON[(/spot|down ?light/i.test(name) && 'spot') || (/track/i.test(name) && 'track') || (/strip|cove|shelf|counter|cabinet|led|string/i.test(name) && 'strip') || (/wall|mirror|sconce/i.test(name) && 'wall') || (/lamp|desk|table|bedside/i.test(name) && 'lamp') || 'ceiling'];

const WAVE = '<svg viewBox="0 0 38 26" aria-hidden="true"><path d="M6 3q-5 5 0 10t0 10M19 3q-5 5 0 10t0 10M32 3q-5 5 0 10t0 10"/></svg>';
const waves = `<span class="waves" aria-hidden="true"><i>${WAVE}</i><i>${WAVE}</i></span>`;

/* The narrowest width of a room: its name and everything that can stand beside the name. */
const beside = (r, phone) => 30 + (r.temperature || r.acs.length ? 36 : 0) + (r.acs.length ? 37 : 0) + (r.speakers.length ? 25 : 0) + (r.fans.length && !phone ? 52 : 0);
const tile = (r, i, phone) => `<div class="{{r${i}.cls}}${r.acs.length ? ' ac' : ''}" style="flex-grow:${r.weight};{{r${i}.pace}}">
  <span class="need" style="padding-right:${beside(r, phone)}px" aria-hidden="true">{{r${i}.name}}</span>
  <button class="open" @click="r${i}.enter" aria-label="{{r${i}.label}}">${r.tileArt}
    <span class="top"><span class="name">{{r${i}.name}}</span>${r.fans.length && !phone ? FAN : ''}
      <x-if on="r${i}.music"><span class="notes" aria-hidden="true">${icon(ICON.note, 18)}${icon(ICON.note, 14, 2.2)}${icon(ICON.note, 12, 2.2)}</span></x-if>
      <x-if on="r${i}.heat"><span class="chip hot">${icon(ICON.heat, 19, 2)}${waves}</span></x-if><x-if on="r${i}.cool"><span class="chip cold">${icon(ICON.cool, 19, 2)}${waves}</span></x-if>
      <x-if on="r${i}.temp"><span class="temp">{{r${i}.temp}}</span></x-if></span></button>
  <div class="switches">${r.fans.length ? `<button class="{{r${i}.fanCls}}" @click="r${i}.fanFlip" aria-pressed="{{r${i}.fanOn}}" aria-label="{{r${i}.fanLabel}}"><span>${icon(ICON.fan, 26, 1.7)}</span></button>` : ''}${r.lights.length ? `<button class="{{r${i}.bulbCls}}" @click="r${i}.bulb" aria-pressed="{{r${i}.on}}" aria-label="{{r${i}.bulbLabel}}"><span>${icon(ICON.bulb, 26, 1.7)}</span></button>` : ''}</div></div>`;

const head = (name, word) => `<div class="head"><span>${name}</span><span class="word">${word}</span></div>`;
const round = (click, label, d, more = '') => `<button class="round soft" @click="${click}" aria-label="${label}"${more}>${icon(d, 28, 2)}</button>`;
const glassIcon = (inner) => `<svg class="pane" viewBox="0 0 80 94" aria-hidden="true"><rect x="4" y="6" width="72" height="84" rx="6" class="q2"/><rect x="8" y="10" width="64" height="76" class="qs"/>${inner}</svg>`;
const bars = (cls) => [14, 25, 36, 47, 58].map((x) => `<rect x="${x}" y="10" width="2.5" height="76" class="${cls}"/>`).join('');
const PANES = [
  glassIcon('<path d="M8 10h14q-2 40-9 76H8zM72 10H58q2 40 9 76h5z" class="q1"/>'),
  glassIcon(`<rect x="8" y="10" width="64" height="76" class="q1" opacity=".55"/>${bars('q1')}`),
  glassIcon(`<rect x="8" y="10" width="64" height="76" class="q1"/>${bars('q2')}`),
];

/* A small window and a small door for the list of sensors. Each holds its closed and its open form. */
const SMALL_WINDOW = `<svg class="pane" viewBox="-14 0 108 94" aria-hidden="true"><rect x="4" y="6" width="72" height="84" rx="6" class="q2"/><rect x="10" y="12" width="60" height="72" class="qs"/><path d="M37 12h6v72h-6z" class="q2 if-closed"/><g class="if-open"><path d="M10 64q18-16 34-4t26-5v29H10z" class="hill"/><path d="M4 6L-12 0v96L4 90zM76 6L92 0v96L76 90z" class="q2"/><path d="M0 13L-8 10v76L0 83zM80 13L88 10v76L80 83z" class="qs"/></g></svg>`;
const SMALL_DOOR = `<svg class="pane" viewBox="-14 0 108 94" aria-hidden="true"><rect x="14" y="4" width="52" height="86" rx="4" class="q2"/><rect x="19" y="9" width="42" height="81" class="q1"/><g class="if-closed"><rect x="21" y="11" width="38" height="79" class="panel"/><circle cx="53" cy="52" r="3" class="q1"/></g><g class="if-open"><path d="M19 9L41 15V98L19 90z" class="panel"/><circle cx="36" cy="55" r="3" class="q1"/></g></svg>`;

const page = (rooms) => `<section class="{{o.cls}}" style="{{o.pace}}">
  <div class="hero"><div class="bar"><button class="back" @click="leave" aria-label="Back to home">${icon(ICON.back, 28, 2.2)}</button><h2>{{o.name}}</h2><span class="temp">{{o.temp}}</span></div>
    <div class="scene">${rooms.map((r, i) => `<x-if on="o.is${i}">${r.art}</x-if>`).join('')}</div></div>
  <x-if on="o.hasLights"><div class="lead"><button class="back low" @click="leave" aria-label="Back to home">${icon(ICON.back, 28, 2.2)}</button>
    <button class="{{o.allCls}}" @click="o.bulb" aria-pressed="{{o.on}}">${icon(ICON.power, 28, 2)}<b>{{o.allText}}</b><span>{{o.count}}</span></button></div></x-if>
  <x-if on="o.noLights"><div class="lead only"><button class="back low" @click="leave" aria-label="Back to home">${icon(ICON.back, 28, 2.2)}</button></div></x-if>
  <div class="body">
    <x-if on="o.hint"><p class="hint">{{o.hint}}</p></x-if>
    <x-if on="o.hasLights"><div class="lights"><x-for each="o.lights" as="l"><button class="{{l.cls}}" @click="l.flip" aria-pressed="{{l.on}}"><svg class="icon" width="40" height="40" viewBox="0 0 24 24" stroke-width="1.6" aria-hidden="true"><path d="{{l.icon}}"/></svg><span>{{l.name}}</span></button></x-for></div></x-if>
    <x-if on="o.more"><div class="boxes" style="--cols:{{o.cols}}">
      <x-for each="o.acs" as="a"><div class="{{a.cls}}">${head('{{a.name}}', '{{a.word}}')}
        <div class="dial">${round('a.less', 'Lower temperature', ICON.less, ' disabled="{{a.fixed}}"')}<b class="{{a.setCls}}">{{a.set}}</b>${round('a.more', 'Raise temperature', ICON.more, ' disabled="{{a.fixed}}"')}</div>
        <div class="choices"><x-for each="a.modes" as="m"><button class="{{m.cls}}" @click="m.go" aria-pressed="{{m.on}}"><svg class="icon" width="24" height="24" viewBox="0 0 24 24" stroke-width="1.8" aria-hidden="true"><path d="{{m.icon}}"/></svg>{{m.name}}</button></x-for></div></div></x-for>
      <x-for each="o.fans" as="f"><div class="box">${head('{{f.name}}', '{{f.word}}')}
        <div class="fanrow"><button class="{{f.cls}}" @click="f.flip" aria-pressed="{{f.on}}" aria-label="{{f.name}}">${icon(ICON.fan, 36, 1.6)}</button>
          <x-if on="f.bars"><div class="speeds"><x-for each="f.bars" as="b"><button @click="b.go" aria-label="{{b.label}}"><span class="{{b.cls}}" style="height:{{b.h}}"></span></button></x-for></div></x-if></div></div></x-for>
      <x-if on="o.curtains"><div class="box">${head('Curtains', '{{o.curtains.word}}')}
        <div class="choices tall"><button class="{{o.curtains.c0}}" @click="o.curtains.open">${PANES[0]}Open</button><x-if on="o.curtains.hasSheer"><button class="{{o.curtains.c1}}" @click="o.curtains.half">${PANES[1]}Sheer</button></x-if><button class="{{o.curtains.c2}}" @click="o.curtains.close">${PANES[2]}Closed</button></div></div></x-if>
      <x-for each="o.media" as="m"><div class="box">${head('{{m.name}}', '{{m.word}}')}
        <div class="player"><button class="{{m.cls}}" @click="m.flip" aria-pressed="{{m.on}}" aria-label="{{m.label}}"><svg class="{{m.iconCls}}" width="34" height="34" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><path d="{{m.icon}}"/></svg></button>
          <x-if on="m.volume"><div class="volume">${round('m.softer', 'Volume down', ICON.softer)}<span>{{m.volume}}</span>${round('m.louder', 'Volume up', ICON.louder)}</div></x-if></div></div></x-for>
      <x-if on="o.openings"><div class="{{o.openings.cls}}">${head('{{o.openings.title}}', '{{o.openings.word}}')}
        <ul class="openings"><x-for each="o.openings.list" as="d"><li class="{{d.cls}}"><x-if on="d.window">${SMALL_WINDOW}</x-if><x-if on="d.door">${SMALL_DOOR}</x-if><b>{{d.name}}</b><span class="word">{{d.word}}</span></li></x-for></ul></div></x-if>
    </div></x-if></div></section>`;

const SKY = `<div class="sky" aria-hidden="true"><x-if on="sunUp"><svg class="orb" viewBox="0 0 80 80"><circle cx="40" cy="40" r="38" fill="#F6C65B"/></svg></x-if>
  <x-if on="moonUp"><svg class="orb" viewBox="0 0 80 80"><path class="moon" transform="translate(40 40)" d="M7-30A31 31 0 1 0 30 7 26 26 0 0 1 7-30z"/></svg></x-if>
  <x-if on="night"><svg class="stars" viewBox="0 0 400 120"><path d="M60 26h.1M150 82h.1M250 30h.1M318 88h.1M352 18h.1M30 92h.1"/></svg></x-if>
  <svg class="hills" viewBox="0 0 800 150" preserveAspectRatio="none"><path class="far" d="M0 104q180-34 380-8t420-22v90H0z"/><path class="near" d="M0 128q220-22 430-4t370-10v50H0z"/></svg></div>`;

/* `rows` holds lists of room numbers. */
export const homeHtml = (rooms, rows, phone) => `<div class="{{cls}}">${SKY}
  <header><b class="clock">{{clock}}</b><b class="degrees">{{degrees}}</b><div><span class="date">{{date}}</span><span class="weather">{{weather}}</span><span class="sum"><i>{{sum}}</i><x-if on="opened"><i>{{opened}}</i></x-if></span></div></header>
  <div class="stagebox"><div class="plan">${rows.map((row) => `<div class="row" style="--n:${row.length};--sum:${row.reduce((a, i) => a + rooms[i].width, 0)};--up:${phone && row.some((i) => rooms[i].fans.length || rooms[i].acs.length) ? 20 : 52}">${row.map((i) => tile(rooms[i], i, phone)).join('')}</div>`).join('')}</div>
    <x-if on="side"><aside class="{{where}}">${page(rooms)}</aside></x-if></div>
  <x-if on="full">${page(rooms)}</x-if>
  <x-if on="told"><div class="toast" role="status">{{told}}</div></x-if></div>`;
