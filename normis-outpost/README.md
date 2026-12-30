# Normis — Лесной аванпост M1

Stand-alone candidate; the campaign and live site are not modified. Open via localhost static server: `python -m http.server 4219 --bind 127.0.0.1`, then `http://127.0.0.1:4219/normis-outpost/` from its parent directory. Node `npm test` runs model regression tests. 

- 91 projected axial hexes; one-, two-, three-hex footprints, six-way rotation, validation of paths and resources.
- One worker, actual pathfinding and simulation; queued construction, construction progress only when arrived, forest extraction, mill processing, cargo delivery to storage. Resources added only at a warehouse, no passive farming. Trees have 4 loads each; stumps appear when exhausted. Wood capacity 120 initially; a built depot increases it by 45.
- Resources: wood, food, metal, magical ore. Food/metal/ore production, training, magic slots/rest, honor, PvP and campaign intentionally not implemented in M1. Existing Normis combat animation atlases adapted for work (temporary animation reuse, not a claim of new custom work-specific character sheets).
- Saved locally to isolated key. Game clock pauses when closed or hidden, resumes persisted positions and progress; service worker caches only this sub-app. No server, external connections, or publication.
- Artwork: original ImageGen prop atlas (8 separate props, generated 2026-12-30); separate crops normalized for sprite use. Existing Normis artwork sourced from verified campaign clone at 688414f… for sawmill, warehouse, townhall, resource images, peasant motion and portrait. All assets are local, no emoji art or remote CDN.

Real-browser rerun: 8 unit tests and 9 browser checks PASS, 26 cached URLs, seven movement/work phases observed in Chrome and deposit confirmed by wood increase; all eight phases exercised by unit test, actual Chrome desktop 1440×900 and mobile touch 390×844; no JS/HTTP errors. Offline reload continued harvesting. Browser QA: python normis-outpost/qa/browser.py from repo root (Playwright and local Chrome or Playwright Chromium); optional NORMIS_CHROME and NORMIS_QA_DIR.
