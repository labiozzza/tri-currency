
import * as W from './world.js?asset=ad1027bf2845cfc7df85ca226d322420b2adc26297da1c7d78617b4f35cf8866';
export const SAVE='normis-save-v1';
export const FIELD='strategyWorldV1';
export function attachCampaign(roster){
 if(!roster||roster.version!==W.engine.SAVE_VERSION||!Array.isArray(roster.roster)||roster.battle)throw Error('Закончите текущий бой в лагере.');
 W.engine.migrateSpellSlots(roster);
 if(roster[FIELD]){
  const s={schema:W.VERSION,roster,world:roster[FIELD]};
  if(!W.validate(s))throw Error('Сохранение кампании требует восстановления.');
  if(s.world.route)s.world.route.active=false;
  return s;
 }
 const created=W.create();const s={schema:W.VERSION,roster,world:created.world};
 s.world.maxMoves=W.movementBudget(s);s.world.moves=s.world.maxMoves;
 roster[FIELD]=s.world;
 return s;
}
export function finishCampaignBattle(roster){
 const world=roster?.[FIELD];
 if(!world?.pending||!roster.battle?.strategyEncounter||roster.battle.phase!=='done')return null;
 return W.resolveEncounter({schema:W.VERSION,roster,world});
}
