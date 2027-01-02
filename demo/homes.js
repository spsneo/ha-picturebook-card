/* Three invented homes, and one home that shows the five extra drawings. No real home, device or person is in this file.
   One room: [area, name, picture or '', devices]. One device: [domain, name, state, attributes]. */
const light = (name, on) => ['light', name, on ? 'on' : 'off', on ? { brightness: 180 } : {}];
const fan = (name, pct) => ['fan', name, pct ? 'on' : 'off', { percentage: pct || 0, percentage_step: 20, supported_features: 49 }];
const ac = (state, temp) => ['climate', 'AC', state, { temperature: temp, current_temperature: temp + 1, min_temp: 16, max_temp: 30, target_temp_step: 1, hvac_modes: ['off', 'cool', 'heat', 'dry', 'fan_only'], supported_features: 1 }];
const cover = (name, pos, kind = 'curtain') => ['cover', name, pos ? 'open' : 'closed', { current_position: pos, device_class: kind, supported_features: 15 }];
const tv = (on) => ['media_player', 'TV', on ? 'on' : 'off', { device_class: 'tv', volume_level: 0.25, supported_features: 388 }];
const speaker = (name, on) => ['media_player', name, on ? 'playing' : 'paused', { device_class: 'speaker', volume_level: 0.3, supported_features: 16389 }];
const warm = (v) => ['sensor', 'Temperature', String(v), { device_class: 'temperature', unit_of_measurement: '°C' }];
const opens = (name, on, kind = 'window') => ['binary_sensor', name, on ? 'on' : 'off', { device_class: kind }];

export const HOMES = {
  4: {
    title: 'Small flat, 4 rooms',
    config: { rows: [['living_room', 'kitchen'], ['bedroom', 'bathroom']], rooms: { living_room: { picture: 'living', size: 'large' } } },
    areas: {
      living_room: ['Living Room', [light('Ceiling'), light('Floor Lamp', true), fan('Ceiling Fan'), tv(true), speaker('Shelf Speaker'), cover('Curtain', 100), warm(22), opens('Window', true), opens('Front Door', false, 'door')]],
      kitchen: ['Kitchen', [light('Pendant', true), light('Counter Strip'), opens('Back Door', true, 'door')]],
      bedroom: ['Bedroom', [light('Ceiling'), light('Left Lamp'), light('Right Lamp'), ac('cool', 23), fan('Fan', 60), cover('Curtain', 0), opens('Window')]],
      bathroom: ['Bathroom', [light('Ceiling'), light('Mirror')]],
    },
  },
  5: {
    title: 'The five extra drawings',
    config: { rows: [['home_gym', 'stairs', 'storage_room'], ['sunroom', 'prayer_room']] },
    areas: {
      home_gym: ['Home Gym', [light('Ceiling', true), fan('Ceiling Fan', 60), ac('cool', 20), speaker('Speaker', true)]],
      stairs: ['Stairs', [light('Wall Lamp', true), light('Step Strip')]],
      storage_room: ['Storage Room', [light('Ceiling', true)]],
      sunroom: ['Sunroom', [light('Floor Lamp', true), light('Ceiling'), fan('Ceiling Fan'), cover('Blind', 100, 'blind'), warm(23)]],
      prayer_room: ['Prayer Room', [light('Table Lamp', true), light('Ceiling'), cover('Curtain', 100)]],
    },
  },
  8: {
    title: 'Family house, 8 rooms',
    config: { rows: [['bedroom', 'bathroom', 'office', 'laundry'], ['balcony', 'kitchen', 'dining', 'living_room']], rooms: { living_room: { picture: 'living', size: 'large' }, office: { picture: 'study', color: 'teal' } } },
    areas: {
      living_room: ['Living Room', [light('Ceiling'), light('Track'), light('Floor Lamp', true), light('Shelf Strip'), light('Sofa Lamp'), ac('off', 22), fan('Ceiling Fan'), cover('Curtain', 100), cover('Sheer', 100), tv(true), speaker('Speaker', true), warm(22), opens('Left Window'), opens('Right Window', true), opens('Patio Door', true, 'door')]],
      kitchen: ['Kitchen', [light('Pendant', true), light('Counter Strip'), light('Spot'), opens('Window')]],
      dining: ['Dining Room', [light('Pendant'), light('Wall Lamp'), cover('Blind', 100, 'blind')]],
      bedroom: ['Bedroom', [light('Ceiling'), light('Left Lamp'), light('Right Lamp'), ac('off', 21), fan('Fan', 40), cover('Curtain', 0), speaker('Radio'), warm(19)]],
      bathroom: ['Bathroom', [light('Ceiling'), light('Mirror'), fan('Exhaust Fan'), opens('Window', true)]],
      office: ['Office', [light('Ceiling'), light('Desk Lamp', true), ac('heat', 21), tv(false), warm(21), opens('Window', true)]],
      laundry: ['Laundry', [light('Ceiling'), opens('Side Door', true, 'door')]],
      balcony: ['Balcony', [light('String Lights'), light('Wall Lamp')]],
    },
  },
  14: {
    title: 'Large house, 14 rooms',
    config: {
      rows: [['main_bedroom', 'main_bathroom', 'kids_room', 'guest_room', 'guest_bathroom'], ['study', 'library', 'laundry', 'hall', 'garage'], ['garden', 'kitchen', 'dining_room', 'living_room']],
      rooms: { living_room: { size: 'large' }, library: { picture: 'living', color: 'violet' } },
    },
    areas: {
      living_room: ['Living Room', [light('Ceiling', true), light('Floor Lamp', true), light('Left Spot'), light('Right Spot'), light('Shelf Strip'), light('Wall Lamp'), light('Table Lamp'), ac('cool', 23), fan('Ceiling Fan', 40), cover('Curtain', 100), cover('Sheer', 0), tv(false), speaker('Left Speaker'), speaker('Right Speaker'), warm(25), opens('Left Window'), opens('Middle Window'), opens('Right Window'), opens('Patio Door', true, 'door'), opens('Side Door', false, 'door')]],
      kitchen: ['Kitchen', [light('Ceiling'), light('Counter Strip', true), light('Island Pendant', true), fan('Hood'), opens('Window', true), opens('Back Door', true, 'door')]],
      dining_room: ['Dining Room', [light('Pendant', true), cover('Curtain', 100)]],
      garden: ['Garden', [light('String Lights', true), light('Path'), opens('Gate', true, 'door')]],
      hall: ['Hall', [light('Ceiling'), opens('Front Door', true, 'door')]],
      study: ['Study', [light('Desk Lamp', true), light('Ceiling'), fan('Fan'), ac('off', 22), opens('Window', true)]],
      library: ['Library', [light('Reading Lamp'), cover('Curtain', 0)]],
      laundry: ['Laundry', [light('Ceiling')]],
      garage: ['Garage', [light('Ceiling'), light('Workbench Strip'), cover('Door', 0, 'garage'), opens('Door Sensor', true, 'garage_door')]],
      main_bedroom: ['Main Bedroom', [light('Ceiling'), light('Left Lamp', true), light('Right Lamp'), ac('heat', 20), fan('Fan'), cover('Curtain', 0), tv(false), warm(19), opens('Window')]],
      main_bathroom: ['Main Bathroom', [light('Ceiling'), light('Mirror'), opens('Window', true)]],
      kids_room: ['Kids Room', [light('Ceiling'), light('Moon Lamp', true), fan('Fan', 20), cover('Curtain', 0), speaker('Story Box', true), warm(21)]],
      guest_room: ['Guest Room', [light('Ceiling'), light('Wall Lamp'), fan('Fan'), cover('Curtain', 100), opens('Window', true)]],
      guest_bathroom: ['Guest Bathroom', [light('Ceiling')]],
    },
  },
};
