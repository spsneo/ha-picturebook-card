/* From the card's YAML and Home Assistant's registries to a list of rooms. No drawing and no HTML here. */

export const PICTURES = ['living', 'dining', 'kitchen', 'hall', 'garden', 'kids', 'study', 'guest', 'bedroom', 'bathroom', 'garage', 'laundry', 'gym', 'storage', 'stairs', 'prayer', 'plain'];
const SAME = { balcony: 'garden', office: 'study', bath: 'bathroom', store: 'storage', basement: 'storage', attic: 'storage' };
/* Room names that are usual in the US, the UK and Australia. The first match wins, so "guest_bathroom" is a bathroom and "kids_bedroom" is a kids room. */
const GUESS = [
  ['bathroom', /bath|toilet|shower|powder|(^|_)en_?suite|cloakroom|restroom|(^|_)(wc|loo)(_|$)/], ['storage', /closet|wardrobe|cupboard|storage|store_?room|box_?room|dressing|(^|_)(store|shed)(_|$)/],
  ['laundry', /laundry|utility|washing/], ['garage', /garage|carport|driveway|workshop/], ['gym', /(^|_)gym|fitness|workout|exercise|yoga/], ['prayer', /prayer|meditation|worship|chapel/],
  ['kids', /kid|child|nursery|play_?room|rumpus|toddler|(^|_)(baby|teen)/], ['guest', /guest|spare/], ['kitchen', /kitchen|pantry|scullery/], ['dining', /dining|breakfast/],
  ['bedroom', /bedroom|(^|_)(bed|master|primary)(_|$)/], ['study', /study|office|library/],
  ['living', /living|lounge|family|sitting|cinema|theat(er|re)|(^|_)(tv|den|snug)(_|$)|(^|_)(great|media|rec|games?|bonus|drawing|front)_?room/],
  ['hall', /hall|entr(y|ance)|corridor|foyer|porch|mud_?room|vestibule/], ['stairs', /(^|_)stair|landing/],
  ['garden', /garden|balcony|patio|terrace|yard|deck|verandah?|alfresco|lanai|(^|_)(pool|outdoors?|outside)(_|$)/], ['storage', /attic|loft|basement|cellar/],
];
const SIZES = { small: 0.7, medium: 1, large: 1.4 };
const LAYOUTS = ['auto', 'wall', 'phone', 'computer'];

const list = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);
const slug = (x) => String(x).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');
const title = (key) => key.replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

export const guessPicture = (text) => { const hit = GUESS.find(([, test]) => test.test(slug(text))); return hit && hit[0]; };

/* Check the YAML one time. A mistake gives a message that says what to change. */
export function readConfig(config, colors) {
  const c = config || {}, options = c.rooms || {};
  if (typeof options !== 'object' || Array.isArray(options)) throw new Error('"rooms" must be a list of names with options, for example "office: { picture: study }".');
  if (c.rows !== undefined && !Array.isArray(c.rows)) throw new Error('"rows" must be a list of rows, for example "- [living_room, kitchen]".');
  if (c.layout && !LAYOUTS.includes(c.layout)) throw new Error(`Layout "${c.layout}" is not known. Use one of: ${LAYOUTS.join(', ')}.`);
  const rows = (c.rows || []).map((row) => list(row).map(String)).filter((row) => row.length);
  if (!rows.length) { const keys = Object.keys(options); for (let i = 0; i < keys.length; i += 4) rows.push(keys.slice(i, i + 4)); }
  if (!rows.length) throw new Error('List your rooms under "rows", for example "- [living_room, kitchen]".');
  const keys = rows.flat(), twice = keys.find((k, i) => keys.indexOf(k) !== i), extra = Object.keys(options).find((k) => !keys.includes(k));
  if (twice) throw new Error(`Room "${twice}" is in "rows" two times.`);
  if (extra) throw new Error(`Room "${extra}" has options but is not in "rows".`);

  const rooms = keys.map((key) => {
    const o = options[key] || {}, asked = o.picture && (SAME[o.picture] || o.picture), picture = asked || guessPicture(key) || guessPicture(o.name || '') || 'plain';
    if (!PICTURES.includes(picture)) throw new Error(`Picture "${o.picture}" for room "${key}" is not known. Use one of: ${PICTURES.join(', ')}.`);
    if (o.color && !colors.includes(o.color)) throw new Error(`Color "${o.color}" for room "${key}" is not known. Use one of: ${colors.join(', ')}.`);
    if (o.size && !SIZES[o.size]) throw new Error(`Size "${o.size}" for room "${key}" is not known. Use one of: ${Object.keys(SIZES).join(', ')}.`);
    return { key, picture, color: o.color, grow: SIZES[o.size || 'medium'], area: o.area, name: o.name, entry: list(o.entry), hide: list(o.hide) };
  });
  return { rooms, rows, layout: c.layout || 'auto', weather: c.weather };
}

/* Color means which room. So two rooms share a color only when the YAML says so, or when no color is left. */
export function giveColors(rooms, usual, colors) {
  const used = new Set(rooms.map((r) => r.color).filter(Boolean)), out = rooms.map((r) => r.color);
  /* First each room tries the usual color of its picture. Then the other rooms take what is left. */
  rooms.forEach((r, i) => { const c = usual(r.picture); if (!out[i] && !used.has(c)) { out[i] = c; used.add(c); } });
  rooms.forEach((r, i) => { if (!out[i]) { out[i] = colors.find((c) => !used.has(c)) || usual(r.picture); used.add(out[i]); } });
  return out;
}

const findArea = (hass, room) => {
  const areas = Object.values(hass.areas || {}), want = slug(room.area || room.key);
  return areas.find((a) => a.area_id === (room.area || room.key)) || areas.find((a) => slug(a.name) === want) || areas.find((a) => list(a.aliases).some((x) => slug(x) === want));
};

/* An entity's own area wins, then its device, then the parent of a child device. */
const areaOf = (hass, e) => {
  if (e.area_id) return e.area_id;
  const d = (hass.devices || {})[e.device_id]; if (!d) return undefined;
  return d.area_id || ((hass.devices[d.parent_device_id] || {}).area_id);
};

/* "Kitchen Pendant" in the kitchen is only "Pendant". Since 2026.4 Home Assistant makes the name from its parts. */
const nameOf = (hass, id, area, other) => {
  const s = hass.states[id]; let name = '';
  if (hass.formatEntityName) name = hass.formatEntityName(s, [{ type: 'device' }, { type: 'entity' }]) || '';
  name = (name || s.attributes.friendly_name || title(id.split('.')[1])).trim();
  const front = area ? area.name.toLowerCase() : '', low = name.toLowerCase();
  if (front && low === front) return other;
  if (front && low.startsWith(front + ' ')) name = name.slice(front.length).trim();
  return name.replace(/^./, (c) => c.toUpperCase());
};

const CURTAIN = ['curtain', 'blind', 'shade', 'shutter', 'drapery'];
/* Sensors that say open or closed. "opening" can be a door or a window: the name decides. */
const OPENING = ['window', 'door', 'garage_door', 'opening'];
const can = (s, bit) => !!((s.attributes.supported_features || 0) & bit);

export function findRooms(hass, config) {
  const byArea = {};
  for (const e of Object.values(hass.entities || {})) {
    if (e.hidden || e.entity_category || !hass.states[e.entity_id]) continue;
    const a = areaOf(hass, e); if (a) (byArea[a] = byArea[a] || []).push(e.entity_id);
  }
  return config.rooms.map((room) => {
    const area = findArea(hass, room), state = (id) => hass.states[id], attr = (id) => state(id).attributes;
    const ids = ((area && byArea[area.area_id]) || []).filter((id) => !room.hide.includes(id)).sort();
    const of = (domain) => ids.filter((id) => id.startsWith(domain + '.'));
    const named = (id, other) => ({ id, name: nameOf(hass, id, area, other) });

    /* A light group repeats lights that are already in the room. */
    let lights = of('light');
    const copies = lights.filter((id) => { const m = list(attr(id).entity_id); return (m.length && m.every((x) => lights.includes(x))) || (['room', 'zone'].includes(attr(id).hue_type) && lights.some((x) => !attr(x).hue_type)); });
    lights = lights.filter((id) => !copies.includes(id)).map((id) => named(id, 'Light'));
    /* The entry light: from the YAML, or the light that a switch by the door usually controls. */
    let entry = room.entry.filter((id) => state(id) && id.startsWith('light.'));
    if (!entry.length && lights.length) entry = [(['entry', 'main', 'ceiling', 'pendant', 'overhead'].map((w) => lights.find((l) => l.name.toLowerCase().includes(w))).find(Boolean) || lights[0]).id];

    const fans = of('fan').map((id) => ({ ...named(id, 'Fan'), speeds: can(state(id), 1) ? Math.max(1, Math.min(5, Math.round(100 / (attr(id).percentage_step || 20)))) : 0 }));
    const acs = of('climate').map((id) => ({ ...named(id, 'AC'), modes: attr(id).hvac_modes || ['off', 'cool', 'heat'] }));
    /* Garage doors, gates and covers of an unknown kind stay out: this card must not open a door by mistake. */
    const covers = of('cover').filter((id) => CURTAIN.includes(attr(id).device_class)).map((id) => named(id, 'Curtain'));
    const sheer = covers.filter((c) => /(^|\W)(sheer|voile|net)(\W|$)/i.test(c.name)), main = covers.filter((c) => !sheer.includes(c));
    const curtains = covers.length ? (main.length ? { main: main.map((c) => c.id), sheer: sheer.map((c) => c.id) } : { main: sheer.map((c) => c.id), sheer: [] }) : null;
    const media = of('media_player').map((id) => ({ ...named(id, 'Speaker'), volume: can(state(id), 4), tv: attr(id).device_class === 'tv' || (!attr(id).device_class && /(^|\W)(tv|television)(\W|$)/i.test(nameOf(hass, id, area, ''))) }));
    const contacts = of('binary_sensor').filter((id) => OPENING.includes(attr(id).device_class));
    /* A group repeats sensors that are already in the room. */
    const openings = contacts.filter((id) => { const m = list(attr(id).entity_id); return !m.length || !m.every((x) => contacts.includes(x)); })
      .map((id) => { const kind = attr(id).device_class, n = nameOf(hass, id, area, ''), what = kind === 'window' || (kind === 'opening' && /window|skylight/i.test(n)) ? 'window' : kind === 'garage_door' && room.picture === 'garage' ? 'roller' : 'door'; return { id, name: n || (what === 'window' ? 'Window' : 'Door'), kind: what }; });
    const warm = (area && area.temperature_entity_id) || of('sensor').find((id) => attr(id).device_class === 'temperature');
    return {
      key: room.key, picture: room.picture, grow: room.grow, area: area ? area.area_id : null, name: room.name || (area && area.name) || title(room.key),
      lights, entry, fans, acs, curtains, tvs: media.filter((m) => m.tv), speakers: media.filter((m) => !m.tv), openings, sensors: of('binary_sensor'), temperature: warm && state(warm) ? warm : null,
    };
  });
}

/* Every entity that can change the picture. */
export const watched = (rooms) => [...new Set(rooms.flatMap((r) => [
  ...[r.lights, r.fans, r.acs, r.tvs, r.speakers, r.openings].flat().map((x) => x.id), ...r.entry,
  ...(r.curtains ? [...r.curtains.main, ...r.curtains.sheer] : []), ...(r.temperature ? [r.temperature] : []),
]))];
