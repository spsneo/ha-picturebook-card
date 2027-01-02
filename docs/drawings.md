# How one drawing is stored

One drawing is one file: `src/drawings/<name>.js`. The build adds every file in that folder.

For a new drawing, also add its name to `PICTURES` in `src/home.js` and one line to the list in `README.md`. Then run `npm run pictures`. A test checks that the three agree.

```js
export default {
  width: 268,          // the height is always 276
  color: 'indigo',     // the usual room color, a name from src/colors.js
  art: `
    [[fan 146]]
    [[window 100 56 92 64]]
    <rect x="56" y="128" width="150" height="94" rx="12" class="dark"/>
    [[glow 33 158 40]]
    <path d="M25 146h16l7 20h-30z" class="lamp"/>
  `,
};
```

Draw only the furniture. The card draws the wall, the floor and every part that changes. The floor starts at y 222.
Keep the top 50 units free, because the room name is there.

## Classes

| Class | Use |
| --- | --- |
| `dark` `light` `main` `pop` | The four room colors |
| `tint` | A soft area on top of `dark` |
| `glass` | Window glass, a mirror or an empty screen |
| `line` | A line with no fill |
| `lamp` | A lampshade or a bulb. It becomes bright when a light is on |
| `plant` | Leaves. Use one path for each plant, and start it at the stem: `M392 190…`. The leaves turn around that point while a fan is on |

Do not write a color, a style or an animation in the art.

## Parts that change

Put each part on the line where it belongs, from back to front.

| Part | Numbers | When the card draws it |
| --- | --- | --- |
| `[[fan x]]` | center | The room has a fan |
| `[[window x y w h]]` | outer frame | Always. The curtains show only if the room has curtains. With a window sensor, the two halves open to the sides: keep about 22 units free on each side |
| `[[door x y w h]]` | outer frame | Always. It opens with a door sensor |
| `[[roller x y w h]]` | the door | A garage door. It goes up with a garage door sensor |
| `[[tv x y w h]]` | outer frame | The room has a TV |
| `[[screen x y w h]]` | outer frame | Always. The picture on it shows only while a TV is on |
| `[[glow x y r]]` or `[[glow M88 102L38 222H186z]]` | circle or path | A light is on |

## Doors and windows

A drawing without a `door` or a `window` needs no work: when the room has a sensor for it, the card puts one to the right of the furniture, and the room becomes wider.

- `swap: { window: [old, new] }` changes a part of the art when the room has a window sensor. The kitchen uses it to put a window in the place of the cupboard.
- `gate: true` gives a gate in a fence, not a door.

`repeat: true` draws the art again on each side. Use it for a drawing without edges, such as a fence.
