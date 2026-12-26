# Roddertown — Independent website concept

A trilingual, responsive static website concept for a retro destination in Balneário Camboriú, Brazil.

Open `index.html` directly or serve the folder locally.

```sh
python3 -m http.server 6364 --bind 127.0.0.1
```

The English, Portuguese and Spanish interfaces include a thematic town map, verified visitor information snapshot, business directory, external menu links, Google review excerpts, Instagram reels, itinerary planning, and local postcard generation.

The map is an illustrative concept with symbolic positions. Its illustration was AI-generated. Other photography is licensed editorial reference material from different locations. The Roddertown badge was supplied in a reference screenshot. This is an independent concept. Commercial production requires approval of the venue brand and confirmation of business information, opening hours, prices and location-specific imagery. See [SOURCES.md](SOURCES.md).

## Games

The **Games** menu in the header opens two browser games, both independent concepts with original art.

| Folder | Game |
|---|---|
| `games/grand-prix/` | Top-down classic-car race. `concept.html` in the same folder shows how a venue could use it. |
| `games/land-water-sky/` | 3D race that goes from road to canal to sky. Uses [three.js](https://threejs.org) (MIT, see `lib/three-LICENSE.txt`). |
| `games/` | QR codes for both, drawn from whatever address the site is hosted at. |

Host the whole folder on any static host. No build step or server code is needed. The games need `http` or `https`; they do not run from a double-clicked file.

## Languages

Every text is written as `English|Português|Español`; the games keep theirs in `src/i18n.js`. The language comes from the address (`?en`, `?pt`, `?es`), then from the last choice, then from the browser. The games and the site remember the same choice. `node tools/check-words.mjs` finds a missing translation.

## Files that are made from others

- `w/`: smaller versions of the pictures, for phones.
- `games/**/models*.bin`: the models from the `.json` beside them, packed without loss. Run `node tools/pack-models.mjs` after changing a model. Old browsers use the `.json`.
