import * as E from '../engine.js?asset=64dacb4c0a7d67ad002d369181a8475985dd40f4930bc406dee32d51a6cedc05';
export function act(b,u,a,t){
 if(!b||b.phase!=='playing'||E.current(b)!==u)return false;
 const rng=E.battleRandom(b);let ok=false;
 switch(a){
 case 'end':E.turnEnd(b);ok=true;break;
 case 'guard':u.defending=true;u.actions++;E.turnEnd(b);ok=true;break;
 case 'move':ok=E.moveUnit(b,u,t,()=>rng.next());break;
 case 'wait':ok=E.waitTurn(b,u);break;
 case 'flee':ok=E.fleeUnit(b,u);break;
 case 'summon':ok=!!E.summon(b,u,t);break;
 case 'raise':ok=E.necroCast(b,u,a).length>0;break;
 case 'reanimate':ok=E.necroCast(b,u,a,Array.isArray(t)?t:[t]).length>0;break;
 case 'cover':ok=E.coverAlly(b,u,t);break;
 case 'quickGuard':ok=E.beginQuickGuard(b,u);break;
 case 'disengage':ok=E.beginDisengage(b,u);break;
 case 'sweep':if(E.startSweep(b,u)){for(const v of E.sweepTargets(b,u))E.resolve(b,u,'melee',v,()=>rng.next(),{special:'sweep'});ok=true}break;
 default:ok=!!E.resolve(b,u,a,t,()=>rng.next());break;
 }
 if(ok)rng.commit();return ok;
}
export function aiStep(b){const u=E.current(b);if(!u||b.phase!=='playing')return false;const rng=E.battleRandom(b),choice=E.aiAction(b,u,()=>rng.next());rng.commit();if(choice.disengage)E.beginDisengage(b,u);
 if(!act(b,u,choice.action,choice.path||choice.target))act(b,u,'end');return true}
