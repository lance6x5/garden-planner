# Changelog

All notable changes to Plotwise are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-11

### Changed
- A new look inspired by vintage seed packets and botanical plates: kraft and cream paper, letterpress double-rule frames, Gloock headings and Albert Sans for everything else (both bundled with the app, so nothing is downloaded). Dark mode is now "the garden at dusk": deep soil brown with cream ink.
- Every crop is drawn as a hand-tinted ink illustration on a small cream seal, and the crop browser shows each crop as a seed packet with its season, sun and days to harvest.
- Raised beds look like beds: a wooden plank frame with corner posts around dark soil, planted patches with a garden-stake count tag, and line icons instead of symbols for the shade, sun, crowding, rotation and companion warnings, with a key under the bed.
- Calendar colours now read as start indoors (marigold), growing (leaf green) and harvest (tomato red), with frost dates in a frosty blue.
- The home page leads with your season (zone, frost dates, frost-free days) and the next task with a countdown ("Start cherry tomato seeds indoors, Mar 4, in 3 months"), so it is useful in the off-season too. The four getting-started steps hide once they are all done.
- On phones the sections sit in a tab bar at the bottom of the screen (Plan, Crops, Calendar, Layout, Harvest, and More for Shopping, Journal and Data) instead of a sideways-scrolling row at the top.
- On phones the bed planner's seed packets scroll sideways in one row, so the bed stays close to the crops you drag onto it.
- The "Next step" bar is now a small button in the corner (and at the end of the page on phones) instead of a full-width bar covering the bed and lists.
- Crop browser: a count of matching crops, a "Clear filters" button, and a helpful message when no crop matches.
- Clearer empty states and labels on the calendar, layout, shopping list, harvest log and journal.

### Added
- "The year at a glance" on the home page: a twelve-month strip showing when each planned crop is started indoors, growing and harvested, with your frost months marked and crops that carry on into the next season (such as garlic) noted.
- Printable plant stakes on the shopping list page: one stake-shaped label per crop with its planting and picking dates, spacing, family and a line to write the variety.
- Undo: removing a crop from a bed, deleting a harvest entry or taking a crop out of your plan shows a short message with an Undo button. Logging a harvest confirms what was logged.

## [1.1.2] - 2026-12-02

### Fixed
- Offline support: the service worker precaches the app again (index.html, scripts and styles). In the previous release the minimatch override paired minimatch 11 with glob 11, which cannot use minimatch 11's new matcher API, so workbox's precache patterns matched nothing and only the icons and manifest were cached.

### Security
- [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) (minimatch >=7.0.0 <11.0.1) is now fixed by overriding workbox-build's glob to ^14.0.7 (glob 14.0.7, which uses minimatch 11.0.10 natively) instead of forcing minimatch alone. This also fixes [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) (glob 9.0.0 to 13.0.6). `npm audit` reports 0 vulnerabilities. Build tooling only.

## [1.1.1] - 2026-12-02

### Security
- Fixed [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) in minimatch (vulnerable >=7.0.0 <11.0.1), which reached the build through vite-plugin-pwa > workbox-build > glob. An npm `overrides` entry now pins glob's minimatch to ^11.0.1 (resolves to 11.0.10). Build-time tooling only; nothing in the shipped app changed.
- Raised the dev tooling floor to vite ^7.3.8 and vite-plugin-pwa ^1.3.0, and regenerated `package-lock.json`.

## [1.1.0] - 2026-11-27

### Added
- "Install app" button in the header. It appears only when the browser can install the app and it isn't installed yet (Chrome, Edge, Android), shows "Share > Add to Home Screen" steps on iPhone/iPad, and disappears once installed.

## [1.0.0] - 2026-11-27

### Added

- Location setup: US ZIP code → USDA hardiness zone from a bundled, compressed table generated at build time from the open phzmapi.org data (no API call at runtime); estimated last spring and first fall frost dates, labelled as estimates and overridable; frost dates entered directly for gardeners outside the US.
- Crop database of 60 vegetables, fruit, herbs and companion flowers with timing, spacing, square-foot density, yields, succession and fall windows, companions, plants to avoid and tips (`data/crops.json`, sources in `data/SOURCES.md`). Custom crops and per-value edits, saved locally.
- Crop browser with filters (beginner-friendly, sun, space, season, containers, type), a "Plan my garden" quiz, and a quantity calculator for plants, seeds (germination rate + buffer) and packets.
- Personalized planting calendar: indoor starts, hardening off, transplanting, direct sowing, succession and fall plantings (including year-crossing crops such as garlic); month, timeline and "This week" views; `.ics` export with reminders.
- Garden layout planner: raised beds, in-ground plots and containers in feet or meters on an adjustable square grid; drag-and-drop (mouse, pen, touch), tap-to-place and keyboard placement; overcrowding, companion-conflict, shading (south side), sun-mismatch and crop-rotation warnings; good-companion highlights; spring/summer/fall tabs; PNG export and print/PDF view.
- Counts and printable shopping list with checkboxes: plants, seeds, packets, transplants and soil volume for new beds.
- Harvest windows and expected yields, harvest log with unit conversion, actual vs. estimated, season totals and a weekly chart.
- Garden journal with notes and photos compressed on the device and stored in IndexedDB.
- Onboarding flow (location → crops → calendar → layout) and a home dashboard with this week's tasks.
- Statically generated growing guides for every crop at `/grow/<crop>/` with planting dates for USDA zones 3–10, spacing, companions, Open Graph tags and HowTo/FAQ JSON-LD, plus `/grow/`, `sitemap.xml` and `robots.txt`.
- JSON export/import (optionally with photos) and "Reset all data" with confirmation.
- Installable, offline-capable PWA (the ZIP → zone table is precached); light and dark mode; mobile-first layout with large touch targets; original SVG crop icons.
- Branding: Plotwise logo (a sprout growing from a gridded raised bed), favicon, PWA icons and an earthy green, soil and terracotta palette.
- In-app Feedback menu that opens pre-filled GitHub issue forms (bug report and feature request), plus CONTRIBUTING.md with the triage flow.
- Anonymous visit counter in the footer via [Abacus](https://github.com/JasonLovesDoggo/abacus): one hit per session, never sends garden data, ZIP codes or location; skipped on localhost and when Do Not Track or Global Privacy Control is on; never cached by the service worker. The production Content Security Policy allows only the site itself and the counter.
- Studio credit in the footer (Silverlight DevTech mark, copyright, license link, "More apps" link to https://lance6x5.github.io/), `LICENSE.md` (PolyForm Noncommercial 1.0.0), README License and Trademarks sections, and THIRD-PARTY-NOTICES.md.
- Unit tests for zone lookup, frost dates and year boundaries, schedules, ICS export, quantities and seeds, grid fit and warnings, shopping, harvest, state and backups, feedback URLs and the visit counter.

[Unreleased]: https://github.com/lance6x5/garden-planner/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/lance6x5/garden-planner/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/lance6x5/garden-planner/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/lance6x5/garden-planner/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/lance6x5/garden-planner/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/lance6x5/garden-planner/releases/tag/v1.0.0
