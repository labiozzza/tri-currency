
import * as W from './world.js?asset=93f47eebbf02eaecd316745f70cd4d056210210a6b02df3f28e31ee0a3f6447a';
export const SAVE='normis-three-faction-preview-free-v1';
export const FIELD='strategyWorldV1';
export function attachCampaign(roster){
 if(!roster||roster.version!==W.engine.SAVE_VERSION||!Array.isArray(roster.roster)||roster.battle)throw Error('Закончите текущий бой в лагере.');
 W.engine.migrateNecromancy(roster);W.engine.migrateSpellSlots(roster);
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
