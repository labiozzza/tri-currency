# Normis Outpost M2 — four-resource economy

Isolated local candidate only. M1 is preserved at commit 3a748a5 and a distinct worktree on port 4219; no changes to campaign or public game. Launch from normis-outpost with python -m http.server 4220 --bind 127.0.0.1, open http://127.0.0.1:4220/.

- Four separately assignable peasants, free placement/rotation of the existing sawmill and warehouse plus farm, iron mine and magical ore mine.
- Actual map paths and construction; resource-specific deliveries. Wood: forest, sawmill, stock. Food: farm harvest, stock. Metal and ore: finite natural vein, processing facility, warehouse. Nothing increments before deposit.
- Initial W45 F30 M18 O2; each stock has independent cap (120,75,60,22) raised by finished warehouse. Resource reservations prevent overharvesting; reassignment will finish already-carried cargo.
- Save v2 migrates same-origin M1 save locally, retaining costs/progress/path/cargo. Local time pauses while hidden or closed. No backend, no online PvP, no schools, no hero altars, no DnD rest implemented.
- Original M1 project sprite art and newly generated original M2 sprites. Existing peasant walk/overhead animations are reused for work rather than falsely described as custom action-specific animations.
- Unit tests: node --test normis-outpost/core.test.js. Real Chrome QA: python normis-outpost/qa/browser.py (Playwright required); actual verification output will be recorded separately.

Real Chrome QA passed all 12 checks; 32 cached URLs, all four resource deliveries and M1 migration verified, no JS/HTTP errors. Screenshots and test data in the local QA directory; summarized evidence in qa/verified-result.json.
