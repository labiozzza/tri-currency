// Old-geometry fixtures remain explicit after newGame starts layout version 2.
// This mirrors a pre-upgrade campaign save, including its original gold;
// engines under test are otherwise the current implementation.
import {CAMPAIGN} from '../campaign.mjs';
import {newGame as freshGame} from '../engine.mjs';
export * from '../engine.mjs';
export function newGame(level,roster){
 const g=freshGame(level,roster);
 delete g.layoutVersion;
 g.gold=CAMPAIGN[g.level].gold;
 return g;
}
