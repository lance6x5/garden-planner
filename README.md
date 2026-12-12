<p align="center"><img src="public/logo.svg" alt="Plotwise logo" width="420"></p>

# Plotwise

**Plan it. Plant it. Pick it.**

![Visits](https://abacus.jasoncameron.dev/get/lance6x5.github.io/garden-planner/shield)

A **Silverlight DevTech** project · © 2026 Silverlight DevTech. Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

More apps: https://lance6x5.github.io/

Plotwise (repo: `garden-planner`) is an all-in-one home vegetable and herb garden planner: what to grow, when to start seeds and plant, how many plants and seeds to buy, where everything goes in your beds, and when to expect a harvest.
It runs entirely in your browser (React + Vite), works offline in the garden, and is hosted on GitHub Pages. No account, no server, nothing uploaded.

**Live app:** https://lance6x5.github.io/garden-planner/ · **Growing guides:** https://lance6x5.github.io/garden-planner/grow/

## Features

- **Location and frost dates.** Enter a US ZIP code to get your USDA hardiness zone from a bundled, compressed ZIP → zone table (no API call at runtime), plus estimated average last spring and first fall frost dates, clearly labelled as estimates. Override either date, with a tip to confirm them with your local university extension office. Non-US gardeners skip the ZIP and enter frost dates directly (southern-hemisphere dates work too).
- **Crop database of 60 crops:** vegetables, fruit, herbs and companion flowers. Each has a varieties note, family, sun needs, frost tolerance, start method, indoor-start and transplant/direct-sow timing relative to frost, days to germination and maturity, spacing, square-foot density, yield per plant, succession interval, fall planting window, companions, plants to avoid, and growing tips. Add your own crops or edit any value; your changes are saved locally and override the defaults. "Values are typical estimates; local conditions vary." Sources: [data/SOURCES.md](data/SOURCES.md).
- **What to plant.** Filter by beginner-friendly, sun, space, cool/warm season and containers. The **Plan my garden quiz** (household size, how much you eat of each crop, space and sun hours) suggests crops and quantities that fit. The **quantity calculator** turns a desired harvest into plants, seeds (allowing for germination rate, seeds per spot and an adjustable buffer) and seed packets.
- **Planting calendar** generated from your frost dates and crops: start indoors, harden off, transplant, direct sow, succession sowings and fall plantings (including year-crossing crops like garlic). Views: month calendar, timeline (one row per crop with indoor, growing and harvest bars) and a "This week" checklist. **Export to .ics** for Outlook, Google Calendar or Apple Calendar, with a reminder the day before each task.
- **Garden layout planner.** Multiple raised beds, in-ground plots and containers in feet or meters, on a 1 ft square grid by default (adjustable). Drag crops from the palette onto the grid (mouse, pen or touch), or tap a crop and then a square (keyboard works too). Each crop takes squares based on its spacing and shows how many plants fit. Warnings for overcrowding, "avoid" companions touching (red outline), tall crops shading shorter ones on the side you mark as south, and sun mismatches; good companions get a green glow. Spring, summer and fall tabs for succession plans. Year-over-year **crop rotation** warns when a plant family goes back into the same bed. **Export PNG** and a **print / PDF** view.
- **Counts and shopping list** from the layout (or your plan for crops not yet placed): plants, seeds, packets, transplants to buy, and soil volume for new raised beds and containers (cubic feet, cubic yards, liters). Printable, with checkboxes to track purchases.
- **Printable plant stakes:** one stake-shaped label per planned crop with planting and picking dates, spacing and a blank line for the variety.
- **The year at a glance** on the home page: a twelve-month strip of indoor starts, growing and harvest months for every planned crop, plus the next task and how far away it is.
- **Harvest estimates and tracking.** Harvest windows and expected yield per crop; a harvest log (quantity or weight and date, with unit conversion), actual vs. estimated, a season total and a weekly chart with a running total.
- **Garden journal** with date-stamped notes and optional photos, compressed on your device and stored in IndexedDB.
- **Onboarding:** location → pick crops → automatic calendar → layout, so you have a usable plan in under 5 minutes.
- **SEO growing guides.** At build time, one static page per crop (e.g. [`/grow/tomatoes/`](https://lance6x5.github.io/garden-planner/grow/tomatoes/)) with how to grow, spacing, days to maturity, companions and a planting-dates table for USDA zones 3–10, search-friendly titles, meta descriptions, Open Graph tags and HowTo/FAQ JSON-LD. Each page ends with "Plan your garden with this crop", which opens the app with that crop selected. Also `sitemap.xml` and `robots.txt`.
- **Your data:** JSON export/import (optionally with photos) and "Reset all data" with a confirmation step.
- **Installable PWA** that works fully offline after the first load. Mobile-first with big touch targets and a bottom tab bar on phones, light and dark mode ("the garden at dusk"), a vintage seed-packet look with bundled fonts (Gloock and Albert Sans, SIL OFL 1.1), original ink-and-tint SVG crop illustrations, Undo for deletions, and semantic, keyboard-navigable controls with visible focus.

## Privacy & analytics

Your garden data, ZIP code and location never leave your device. There's no backend and no uploads. The ZIP → zone lookup uses a table that ships with the app.

The only outside request is an anonymous visit counter, shown in the app footer:

- One anonymous page-load count per browser session, via the open-source [Abacus](https://github.com/JasonLovesDoggo/abacus) counter. Later loads in the same session only read the total.
- The request is always the same fixed URL (`/hit/lance6x5.github.io/garden-planner`). It **never** includes garden data, crops, ZIP codes, location, harvests, notes or photos. It is sent without cookies or credentials and with `referrerPolicy: no-referrer`. No cookies are set and no personal data is stored.
- [Do Not Track](https://developer.mozilla.org/docs/Web/HTTP/Headers/DNT) and [Global Privacy Control](https://globalprivacycontrol.org/) are respected (nothing is counted), and local development is never counted.
- Like any web request, the call reveals your IP address to the counter service.
- The count is approximate (it includes bots and is not unique visitors) and public (see the badge above).
- The production Content Security Policy allows network connections only to the site itself and the counter. The static growing-guide pages run no JavaScript at all.

## Data sources

- Crop values and frost-date estimates are compiled by Silverlight DevTech from widely published US university extension guidance. See [data/SOURCES.md](data/SOURCES.md).
- The ZIP → hardiness zone table is generated **at build time** by `scripts/build-zones.mjs` from the open bulk data at [phzmapi.org](https://phzmapi.org/) ([Frostline](https://github.com/waldoj/frostline), derived from USDA Plant Hardiness Zone Map data by the PRISM Climate Group, Oregon State University). The deploy workflow runs it before `vite build`; if the download fails the build fails, so a broken lookup is never deployed. The generated `public/data/zones.json` is not committed. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Feedback & issues

Found a bug or have an idea? Use the **Feedback** menu in the app footer, or go to the [Issues page](https://github.com/lance6x5/garden-planner/issues):

- [Report a bug](https://github.com/lance6x5/garden-planner/issues/new?template=bug_report.yml)
- [Request a feature](https://github.com/lance6x5/garden-planner/issues/new?template=feature_request.yml)

The in-app links open a pre-filled GitHub issue form. They include only the app version and your browser, never your garden data. A free GitHub account is required. See [CONTRIBUTING.md](CONTRIBUTING.md) for how issues are triaged.

## Versioning

Plotwise follows [Semantic Versioning](https://semver.org/):

- **MAJOR**: a breaking data or schema change (e.g. saved gardens or backup files need migration).
- **MINOR**: new features.
- **PATCH**: bug fixes.

The current version is shown in the app footer. All changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Local development

```bash
npm install
npm run data:zones   # optional: download the ZIP -> zone table (needs network access to phzmapi.org)
npm run dev          # http://localhost:5173/garden-planner/
npm test             # Vitest unit tests
npm run build        # production build into dist/ (app + static /grow/ pages, sitemap.xml, robots.txt)
npm run preview      # serve the production build locally
```

Without `npm run data:zones` the app still works; the ZIP lookup just asks you to pick a zone or enter frost dates.

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` runs on every push to `main` (and by hand via workflow_dispatch): `npm ci`, tests, `npm run data:zones`, `npm run build`, then `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`.

**One-time setup:** Repo Settings → Pages → Source: **"GitHub Actions"**.

If you fork under a different name, change `base` in `vite.config.js`, `start_url`/`scope` in the PWA manifest, and `BASE` in `scripts/generate-seo.mjs` to `/<your-repo-name>/`. Note that crawlers only read `robots.txt` at a domain's root; for a project site, submit `sitemap.xml` in Google Search Console.

## Project structure

```
data/           crops.json (60 crops), zone-frost.json, SOURCES.md
scripts/        build-zones.mjs (ZIP -> zone table at build time), generate-seo.mjs (static /grow/ pages)
src/lib/        pure logic: dates, frost, zones, crops, schedule, season (year strip), stakes, quantity, quiz,
                grid (layout + warnings), shopping, harvest, ics, icons, layoutImage, state, db (IndexedDB), backup,
                photo, feedback, visits
src/fonts/      bundled WOFF2 fonts (see THIRD-PARTY-NOTICES.md)
src/components/ React views: Home, Setup, Crops (browse, quiz, calculator), CropDetail (+ editor), Calendar,
                Layout, Shopping, Harvest, Journal, DataPage, Header (+ phone tab bar), Footer, SeasonStrip, Toast,
                Icon, FeedbackMenu, VisitCounter, StudioCredit
tests/          Vitest unit tests (zone lookup, frost dates and year boundaries, schedules, season strip, plant stakes, ICS, quantities and
                seeds, grid fit and warnings, shopping, harvest, state/backup, feedback URLs, visit counter)
```

## License

Plotwise is **source-available**, not open source in the OSI sense. It is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md) (SPDX: `PolyForm-Noncommercial-1.0.0`).

- **Free for noncommercial use:** personal, educational, research, nonprofit and other noncommercial use is allowed under the license terms.
- **Commercial use needs a separate license:** this includes selling it, hosting it as a paid service, or using it inside a business product. Commercial licenses are available from Silverlight DevTech; to ask, open a [GitHub issue on this repo](https://github.com/lance6x5/garden-planner/issues).
- **Redistribution:** anyone who shares a copy must keep [LICENSE.md](LICENSE.md) and its `Required Notice:` line.

Third-party dependencies and data keep their own licenses (see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)).

## Trademarks

Plotwise and its logo are trademarks of Silverlight DevTech. The license covers the code only, not the names or logos, so forks must use a different name and logo.
