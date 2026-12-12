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

Plotwise bundles two typefaces as WOFF2 files (Latin subset) in `src/fonts/`. They ship with the app and are
precached by the service worker; no font CDN is used at runtime. Both are licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org/) and were taken from the Fontsource packages
(`@fontsource/gloock` 5.3.1 and `@fontsource/albert-sans` 5.3.1).

| File | Typeface | SHA-256 |
| --- | --- | --- |
| `gloock-latin-400-normal.woff2` | Gloock Regular, Copyright 2022 The Gloock Project Authors (https://github.com/duartp/gloock) | `9389ada8d35754635432c5565f03e8e3ce0f37f529207356426d1d9983b1bc29` |
| `albert-sans-latin-400-normal.woff2` | Albert Sans Regular, Copyright 2021 The Albert Sans Project Authors (https://github.com/usted/Albert-Sans) | `59e53b4a6c96f13f12fa4db8fd163c4f7c5d304d8dc3f9eac6db7b67f429867f` |
| `albert-sans-latin-600-normal.woff2` | Albert Sans SemiBold, same authors | `2c9edbc223d62688e269538db54ba443041b16bebb0d8741b2eea25e9d35a4c4` |
| `albert-sans-latin-700-normal.woff2` | Albert Sans Bold, same authors | `504be3ae4e3c1ae0c607c0fcf7a7e02a5f9484418d0300488cf480dd208e2d83` |

The static growing-guide pages (`/grow/`) still use the system font stack.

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
