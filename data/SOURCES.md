# Data sources

Plotwise bundles three data sets. All numbers are **typical estimates for home gardens; local conditions vary.**
Confirm dates and varieties with your local university Cooperative Extension office.

## `crops.json` — crop database (60 crops)

Compiled and written by Silverlight DevTech (original text and numbers, not copied from any one publication).
Values are rounded to typical figures that agree with widely published, general-purpose guidance such as:

- US university Cooperative Extension vegetable planting guides and charts (for example the planting calendars,
  spacing tables and "days to maturity" tables published by land-grant university extension services in many states).
- USDA and Cooperative Extension Master Gardener training material on seed starting, hardening off, succession
  sowing, fall gardening and crop rotation by plant family.
- Commonly cited square-foot-gardening plant densities (plants per 1 ft square) and companion-planting traditions.
  Companion "good / avoid" pairs are traditional gardening lore with mixed scientific support; treat them as hints.

Fields: name, varieties note, family, sun, frost tolerance, start method, weeks to start indoors before the last
frost, transplant and direct-sow timing relative to the last frost, days to germination, days to maturity (range),
spacing (in-row and between rows, inches), plants per square foot, typical yield per plant (with units),
succession interval, fall planting window, companion and avoid lists, and growing tips. Seed packet sizes and
germination rates are typical retail figures.

## `zone-frost.json` — frost-date estimates by hardiness zone

Rough averages compiled by Silverlight DevTech from general published guidance. Hardiness zones are based on the
average coldest winter night, not on frost timing, so these are only a starting point. The app labels them as
estimates and lets you override both dates.

## `public/data/zones.json` — ZIP code → USDA hardiness zone (generated at build time)

Built by `scripts/build-zones.mjs` from the bulk file published by the open-source
[Frostline](https://github.com/waldoj/frostline) project at [phzmapi.org](https://phzmapi.org/), which derives
ZIP-level zones from the USDA Plant Hardiness Zone Map data produced by the
[PRISM Climate Group, Oregon State University](https://prism.oregonstate.edu/phzm/) for the USDA Agricultural
Research Service. The download happens only in the build (GitHub Actions); the app never calls an API at runtime.
Not every ZIP code is covered. This is not the official USDA Plant Hardiness Zone Map; see
https://planthardiness.ars.usda.gov/ for the official map.
