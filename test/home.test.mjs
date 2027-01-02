import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig, findRooms, giveColors, guessPicture, PICTURES } from '../src/home.js';
import { COLORS } from '../src/colors.js';
import { HOMES } from '../demo/homes.js';
import { fakeHome } from '../demo/fake-ha.js';

const names = Object.keys(COLORS), read = (c) => readConfig(c, names);
const rooms = (size, change) => { const h = fakeHome(size); if (change) change(h); return Object.fromEntries(findRooms(h.hass(), read(h.config)).map((r) => [r.key, r])); };

test('each invented home has its number of rooms, and each room finds its area', () => {
  for (const size of Object.keys(HOMES)) { const r = Object.values(rooms(size)); assert.equal(r.length, +size); assert.ok(r.every((x) => x.area && x.lights.length)); }
});
test('a room finds each kind of device, by entity, by device and by parent device', () => {
  const r = rooms(8).living_room;
  assert.deepEqual([r.lights.length, r.fans.length, r.acs.length, r.tvs.length, r.speakers.length], [5, 1, 1, 1, 1]);
  assert.deepEqual(r.curtains, { main: ['cover.living_room_curtain'], sheer: ['cover.living_room_sheer'] });
  assert.equal(r.temperature, 'sensor.living_room_temperature');
});
test('an entity area wins over the device area', () => {
  const r = rooms(4, (h) => { h.entities['light.kitchen_counter_strip'].area_id = 'bathroom'; });
  assert.equal(r.kitchen.lights.length, 1); assert.equal(r.bathroom.lights.length, 3);
});
test('a garage door is never a curtain', () => assert.equal(rooms(14).garage.curtains, null));
test('door and window sensors are found. Other sensors and groups of the same sensors stay out', () => {
  const r = rooms(4, (h) => {
    const add = (id, device_class, name, more = {}) => { h.put(id, 'off', { device_class, ...more }); h.register(id, { area_id: 'bathroom' }, name); };
    add('binary_sensor.a', 'opening', 'Roof Window'); add('binary_sensor.b', 'opening', 'Hatch'); add('binary_sensor.c', 'motion', 'Motion'); add('binary_sensor.d', undefined, 'Window Battery'); add('binary_sensor.e', 'opening', 'All', { entity_id: ['binary_sensor.a', 'binary_sensor.b'] });
  });
  assert.deepEqual(r.bathroom.openings.map((o) => [o.name, o.kind]), [['Roof Window', 'window'], ['Hatch', 'door']]);
  assert.deepEqual(r.living_room.openings.map((o) => [o.name, o.kind]), [['Front Door', 'door'], ['Window', 'window']]);
});
test('only the garage drawing has a garage door', () => assert.equal(rooms(14).garage.openings[0].kind, 'roller'));
test('hidden, settings and copied entities stay out', () => {
  const r = rooms(4, (h) => {
    h.entities['light.kitchen_pendant'].hidden = true; h.entities['light.bathroom_mirror'].entity_category = 'config';
    h.put('light.bedroom_all', 'off', { entity_id: ['light.bedroom_ceiling', 'light.bedroom_left_lamp'] }); h.register('light.bedroom_all', { area_id: 'bedroom' }, 'All');
  });
  assert.equal(r.kitchen.lights.length, 1); assert.equal(r.bathroom.lights.length, 1); assert.equal(r.bedroom.lights.length, 3);
});
test('the entry light comes from the YAML, or from the name', () => {
  assert.deepEqual(rooms(8).bedroom.entry, ['light.bedroom_ceiling']);
  const h = fakeHome(8), c = { ...h.config, rooms: { ...h.config.rooms, bedroom: { entry: ['light.bedroom_left_lamp', 'light.bedroom_right_lamp'] } } };
  assert.equal(findRooms(h.hass(), read(c)).find((r) => r.key === 'bedroom').entry.length, 2);
});
test('the area name is not repeated, also with an old Home Assistant', () => {
  const h = fakeHome(4), hass = h.hass(); delete hass.formatEntityName;
  assert.deepEqual(findRooms(hass, read(h.config))[1].lights.map((l) => l.name), ['Counter Strip', 'Pendant']);
});
test('pictures are guessed from the room name', () => {
  const want = { guest_bathroom: 'bathroom', kids_bedroom: 'kids', office: 'study', balcony: 'garden', master_bedroom: 'bedroom', lounge: 'living', attic: 'storage', sunroom: undefined,
    den: 'living', family_room: 'living', great_room: 'living', rumpus_room: 'kids', playroom: 'kids', backyard: 'garden', back_yard: 'garden', courtyard: 'garden', alfresco: 'garden', deck: 'garden', mudroom: 'hall', hallway: 'hall', upstairs_hallway: 'hall', landing: 'stairs', staircase: 'stairs',
    utility_room: 'laundry', powder_room: 'bathroom', ensuite: 'bathroom', master_bath: 'bathroom', cloakroom: 'bathroom', downstairs_loo: 'bathroom', walk_in_closet: 'storage', master_closet: 'storage', garden_shed: 'storage', basement: 'storage', basement_bedroom: 'bedroom', loft_bedroom: 'bedroom',
    box_room: 'storage', home_gym: 'gym', spare_room: 'guest', primary_suite: 'bedroom', home_theater: 'living', home_theatre: 'living', driveway: 'garage', meditation_room: 'prayer' };
  for (const [k, v] of Object.entries(want)) assert.equal(guessPicture(k), v, k);
  for (const p of PICTURES.filter((x) => x !== 'plain')) assert.equal(guessPicture(p), p);
});
test('a room that matches no drawing gets the plain drawing', () => assert.equal(read({ rows: [['sunroom']] }).rooms[0].picture, 'plain'));
test('the brief example works', () => {
  const c = read({ rows: [['living_room', 'dining', 'kitchen'], ['bedroom', 'office', 'bathroom']], rooms: { living_room: { picture: 'living', size: 'large' }, office: { picture: 'study', color: 'teal' } } });
  assert.deepEqual(c.rooms.map((r) => r.picture), ['living', 'dining', 'kitchen', 'bedroom', 'study', 'bathroom']);
});
test('a mistake in the YAML gives a clear message', () => {
  const bad = (c, m) => assert.throws(() => read(c), m);
  bad({}, /List your rooms/); bad({ rows: [['kitchen', 'kitchen']] }, /two times/);
  bad({ rows: [['hall']], rooms: { hall: { color: 'beige' } } }, /beige/); bad({ rows: [['hall']], rooms: { hall: { picture: 'pool' } } }, /pool/); bad({ rows: [['hall']], rooms: { kitchen: {} } }, /not in "rows"/);
});
test('fourteen rooms get fourteen colors', () => {
  const c = read(HOMES[14].config), usual = { living: 'teal', bathroom: 'blue', bedroom: 'indigo' };
  assert.equal(new Set(giveColors(c.rooms, (p) => usual[p] || 'green', names)).size, 14);
});
