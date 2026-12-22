# Ищи и найди · Hidden Hunt

A standalone offline hidden-object PWA. Twenty original illustrated settings, generated for this game, paired with 36 independently rendered target sprites. Each target has a genuine visual hit area and the matching image in the inventory. No timer, penalties, network APIs, analytics or external dependencies. Level progress and mute setting are persisted locally. Zoom and pan are confined to the game board. Selecting or moving between levels resumes prior progress.

## Run
`npm test` · `npm run build` · `npm start` — open http://127.0.0.1:42877/hidden-hunt/.

The dependency-free runtime uses native DOM, Web Audio and a scope-specific service worker. The precache contains all illustrations, sprites and UI scripts. The service worker only intercepts its own scope and only deletes its own obsolete versions.

Browser acceptance: `node tests/browser.mjs` (requires installed Playwright and Chrome).
