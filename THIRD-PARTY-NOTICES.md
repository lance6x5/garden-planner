# Third-party notices

Plotwise's own code, logo, crop icons, crop database (`data/crops.json`), frost-date estimates
(`data/zone-frost.json`) and text are original works of Silverlight DevTech (see [LICENSE.md](LICENSE.md)).
The crop values are compiled from general, widely published US university extension guidance (facts, not copied
text); see [data/SOURCES.md](data/SOURCES.md).

## Data generated at build time (not committed)

`public/data/zones.json`, the ZIP code → USDA hardiness zone table, is generated during the build by
`scripts/build-zones.mjs` from the bulk file at <https://phzmapi.org/all.json>:

- **Frostline** by Waldo Jaquith and contributors, <https://github.com/waldoj/frostline>, MIT License
  (Copyright (c) 2015 Waldo Jaquith). Frostline combines the PRISM bulk files with ZIP code locations and publishes the
  result at phzmapi.org.
- **Underlying data:** USDA Plant Hardiness Zone Map data produced by the PRISM Climate Group, Oregon State
  University (<https://prism.oregonstate.edu/phzm/>), for the USDA Agricultural Research Service. Credit:
  USDA ARS and PRISM Climate Group, Oregon State University. Per PRISM's terms, this derived table is not the
  official USDA Plant Hardiness Zone Map; see <https://planthardiness.ars.usda.gov/> for the official map.

Plotwise only stores the zone for each ZIP code (no coordinates or temperatures), compressed into ranges.

## Fonts

Plotwise does not bundle or download any font files and uses no font CDN. It uses the fonts already installed on
the viewer's device via system font stacks (`system-ui`, Segoe UI, Roboto, Helvetica Neue, Arial).

## Runtime dependencies (bundled into the built app)

| Package | License |
| --- | --- |
| [react](https://github.com/facebook/react) | MIT |
| [react-dom](https://github.com/facebook/react) | MIT |
| [workbox](https://github.com/GoogleChrome/workbox) (service worker, via vite-plugin-pwa) | MIT |

## Build-time tools (not shipped)

vite (MIT), @vitejs/plugin-react (MIT), vite-plugin-pwa (MIT), vitest (MIT).

## Services

- [Abacus](https://github.com/JasonLovesDoggo/abacus) (open source) hosts the anonymous visit counter. See
  "Privacy & analytics" in the README.
