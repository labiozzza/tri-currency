import A from 'node:assert/strict';
import * as E from '../engine.mjs';
import {buildPolicy} from './layout-policy.mjs';
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const selected=process.argv.slice(2).map(Number);
const levels=selected.length?selected:range(100,i=>i+1);
const desired=process.env.TD_PRIMARY==null?0:Number(process.env.TD_PRIMARY),profiles=[desired,...[0,1,2,3,4].filter(x=>x!==desired)];
const bad=[],win=[];
for(const id of levels){
 A.equal(E.newGame(id-1).layoutVersion,2);
 let final=0, attempts=[];
 for(const profile of profiles){
  const g=E.newGame(id-1);
  while(g.status==='ready'){buildPolicy(g,profile);A(E.startWave(g));let n=0;while(g.status==='wave'&&n++<100)E.step(g,240);A(n<100);}
  attempts.push([profile,g.wave,g.lives]);
  if(g.status==='won'){final=profile;win.push(id);console.log(id,'PASS',profile,g.lives,g.towers.length,g.wave,g.kills);break;}
 }
 if(!win.includes(id)){bad.push(id);console.log(id,'FAIL',JSON.stringify(attempts))}
}
console.log('SUMMARY',win.length,'win,',bad.length,'loss',bad);
if(bad.length)process.exitCode=1;
