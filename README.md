# Picturebook Card

Your home as a picture book, on your Home Assistant dashboard. No floor plan and no 3D model: pick a drawing for each room.

![An invented home with eight rooms. A touch opens the living room. Then windows and a door open and close, the evening comes, and the lights go on.](docs/home.webp)

> **This card is in beta.** It works, but you can find faults, and options can change. Your feedback helps: [report a fault, share an idea or ask for a drawing](https://github.com/spsneo/ha-picturebook-card/issues).

- The card finds the lights, fans, AC, curtains, TVs, speakers, and door and window sensors in each Home Assistant **area**. A room shows only what it has.
- Doors and windows open in the drawing when your sensors say so. A room with a door sensor gets a door, and a room with a window sensor gets a window. The words at the top name the open rooms.
- Touch a room to open it. The small bulb button works like the switch by the door.
- Color means which room. Glow means that a light is on.
- A thing moves only while it is on.
- It has a layout for a wall panel, a phone and a computer, for 4 rooms or for 14.

<!-- ha-marketplace:exclude-start -->
## Install

**Home Assistant 2026.11 or later.** You must be an administrator, and the Marketplace asks you to connect a GitHub account.

1. Go to **Settings > Marketplace**.
2. Select **Add from link**, and enter `https://github.com/spsneo/ha-picturebook-card`.
3. Open **Picturebook Card** in the list, and install it.
4. If Home Assistant asks for a restart, restart it. Then reload the browser.

[![Open this repository in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=spsneo&repository=ha-picturebook-card&category=plugin)

**Before Home Assistant 2026.11, with HACS.** In HACS, open the menu with the three dots, select **Custom repositories**, and add the same address with the type **Dashboard**. Then download the card and reload the browser.

**By hand.** Copy `dist/ha-picturebook-card.js` to the folder `config/www/`. Then go to **Settings > Dashboards**, open the menu with the three dots, select **Resources**, and add `/local/ha-picturebook-card.js` as a JavaScript module. If the folder `www` is new, restart Home Assistant.
<!-- ha-marketplace:exclude-end -->

## Use

First put your devices in areas: **Settings > Areas**. Then make a dashboard view of the type **Panel (single card)**, add the card, and list your rooms:

```yaml
type: custom:picturebook-card
rows:
  - [living_room, dining, kitchen]
  - [bedroom, office, bathroom]
rooms:
  living_room: { picture: living, size: large }
  office: { picture: study, color: teal }
```

Each name in `rows` is an area. Under `rooms`, give options only to the rooms that need them.

| Option for one room | Use |
| --- | --- |
| `picture` | The drawing, from the list below. Without it, the card chooses one from the room name. If it does not know the name, it uses `plain` |
| `size` | small, medium, large |
| `color` | teal, plum, yellow, olive, green, coral, indigo, blue, orange, aqua, pink, terracotta, lime, violet |
| `name` | The name on the picture |
| `area` | The area, if it is not the room name |
| `entry` | The light, or a list of lights, that the bulb button turns on |
| `hide` | A list of entities to leave out |

| Option for the card | Use |
| --- | --- |
| `layout` | auto, wall, phone, computer |
| `weather` | The weather entity. Without it, the card uses the first one |

## Drawings

![All drawings](docs/drawings.png)

<!-- drawings -->
| `picture` | Use it for |
| --- | --- |
| `bathroom` | Bathroom, ensuite, powder room, toilet |
| `bedroom` | Bedroom |
| `dining` | Dining room |
| `garage` | Garage, carport |
| `garden` | Garden, yard, patio, deck, balcony |
| `guest` | Guest room |
| `gym` | Home gym |
| `hall` | Hallway, entry, porch, mudroom |
| `kids` | Kids room, nursery, playroom, rumpus room |
| `kitchen` | Kitchen, pantry |
| `laundry` | Laundry, utility room |
| `living` | Living room, lounge, family room, den, snug |
| `plain` | All other rooms, such as a sunroom or conservatory |
| `prayer` | Prayer room, meditation room |
| `stairs` | Stairs, landing |
| `storage` | Basement, attic, loft, closet, shed |
| `study` | Study, home office, library |
<!-- drawings -->

## If something is wrong

- **A device is not in its room.** Look at its area in Home Assistant. The card shows only devices that have an area. An entity without a unique ID cannot have one.
- **A door or window sensor is missing.** The card shows a binary sensor only if its type is Door, Window, Garage door or Opening. Open the settings of the entity in Home Assistant, and set **Show as**. Use `hide` for a sensor that is not a room door, such as a fridge door.
- **"Custom element doesn't exist: picturebook-card".** Reload the browser without its cache. In the app, close the app and open it again.
- **The card is narrow.** Use a view of the type **Panel (single card)**.

## Work on the card

- `npm run build` puts `src/` together as `dist/ha-picturebook-card.js`.
- `npm test` runs the tests. The browser tests need Playwright.
- `npm run pictures` makes the two pictures on this page again. It needs Playwright and ffmpeg.
- `demo/index.html?home=14&layout=wall` shows an invented home. Use a local web server.
- [How one drawing is stored](docs/drawings.md)

All homes in this repo are invented.

## Who made it

Built with Claude. The author directed it. Claude drew it and wrote the code.

Version 0.1 is tested in a browser and in a clean Home Assistant with invented devices. It is not tested on a real wall panel yet.

Blog post and live demo: https://diy.spsneo.com/home-as-a-picture/

The card is free. If you like it, you can support the work:

[![GitHub Sponsors](docs/github-sponsors.svg)](https://github.com/sponsors/spsneo) [![Buy Me a Coffee](docs/buy-me-a-coffee.svg)](https://buymeacoffee.com/spsneo)

## Licence

The card: [MIT](LICENSE). The font in it is Figtree, with its own licence: [SIL Open Font License](src/assets/OFL.txt).
