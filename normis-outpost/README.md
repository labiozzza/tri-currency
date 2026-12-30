# Normis Outpost M3 — schools and timed character training

Local standalone milestone based on M2 commit cf4c937. M1, M2, existing Normis campaign, public PWA and save data unchanged. Serve normis-outpost directory via python -m http.server 4221 --bind 127.0.0.1. Local preview http://127.0.0.1:4221/.

- Place real two-hex Ristalishche and Archery Range buildings. Ristalishche costs 14 wood and 4 metal; archery range costs 12 wood and 3 metal. Each provides one training slot. Select completed building on map, choose one person and course.
- Each peasant has canonical six-field skill data, with melee/ranged available. School skill rank max III; total character level max VI. This preserves existing Normis class-alchemy data, including Swordman/Duelist/Veteran, Archer/Crossbowman/Marksman and combined Ranger classes. No XP.
- Level duration is based on TOTAL acquired skill points: I five minutes; II one hour; III five hours; IV one day; V three days; VI seven days. Resource costs shown before enrollment and charged once. Training starts when worker arrives. A learner cannot work or enroll elsewhere; course ends by actual wall clock and on reopening after deadline. Cancel explicitly confirms and grants neither skill nor refund. Work assignment resumes after completion/cancel.
- Resource simulation remains paused when hidden/closed. Offline training time continues locally; production must use authoritative server timestamps in future PvP mode. Local clock is not cheat-resistant.
- Future magic/thief schools are displayed as locked with quest conditions; quests, hero altars, camp/rest, combat integration, honor and PvP are not implemented in this milestone.
- Original ImageGen school buildings with provenance. Existing original Normis class atlases and combat/archer motion frames reused unchanged with source hashes; no claim of new dedicated training/working pose sheets. Character class art follows acquired skills.
- Save v3 migrates v1 and v2 without changing old resource balances or placements/jobs; isolated own service worker.
- Tests: node --test normis-outpost/core.test.js; real Chrome Playwright: python normis-outpost/qa/browser.py. Long-time tests use browser clock only in QA, no production fast-forward API.

Real-browser QA: 13/13 checks passed; unit 17/17, 51 local URLs cached, no JS/HTTP errors. Verified genuine frame changes in both schools before clock jump. See qa/verified-result.json.
