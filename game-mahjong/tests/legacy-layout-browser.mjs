import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {LEVELS,layout,layoutFor,adaptLayout,validGame,freeIds,isFree,layerWitness,randomSource} from '../src/game.js';
const key='animal-mahjong-save-v1',base=process.env.MAHJONG_URL||'http://127.0.0.1:43047/tri-currency/mahjong/';
const prior=JSON.parse(await readFile(new URL('./fixtures/legacy-games.json',import.meta.url),'utf8'));
let incompatible=null;
for(const level of Object.keys(LEVELS)){
 const l1=layout(level,1).slots,l2=layout(level,2).slots,ids=new Set(l1.map(s=>s.id)),free=freeIds(l1,ids);
 for(const a of free.filter(id=>!isFree(l2[id],l2,ids))){for(const b of free.filter(id=>id!==a&&l1[id].z===l1[a].z)){
  const left=new Set(ids);left.delete(a);left.delete(b);const tail=layerWitness(l1,[...left],randomSource(41));if(!tail)continue;
  const witness=[[a,b],...tail],tiles=witness.flatMap(([x,y],i)=>[{id:x,face:i%42},{id:y,face:i%42}]).sort((a,b)=>a.id-b.id);
  const g={version:1,level,seed:41,round:0,tiles,witness};if(validGame(g)&&!validGame({...g,layoutVersion:2})){incompatible=g;break}
 }if(incompatible)break}if(incompatible)break
}
assert(incompatible);const data={...prior,level:incompatible.level,games:{...prior.games,[incompatible.level]:incompatible},sound:false,music:false};
const browser=await chromium.launch({channel:'chrome'});try{const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();await p.addInitScript(({key,data})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data))},{key,data});
 await p.goto(base);await p.locator('.tile').first().waitFor();await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual((await read()).games[incompatible.level],incompatible);assert.equal(await p.locator('#board').getAttribute('data-layout-version'),'1');const [a,b]=incompatible.witness[0],tap=async id=>p.locator('#board [data-id="'+id+'"]').tap();await tap(a);await tap(b);const after=await read();assert.equal(after.games[incompatible.level].tiles.length,incompatible.tiles.length-2);
 for(const level of Object.keys(LEVELS))if(level!==incompatible.level)assert.deepEqual(after.games[level],adaptLayout(data.games[level]));
 await c.setOffline(true);await p.reload();await p.locator('.tile').first().waitFor();assert.deepEqual((await read()).games[incompatible.level],adaptLayout(after.games[incompatible.level]));
 await p.locator('#new').tap();await p.locator('#dialog-buttons button:first-child').tap();assert.equal(await p.locator('#board').getAttribute('data-layout-version'),'2');const fresh=await read();assert.equal(fresh.games[incompatible.level].layoutVersion,2);for(const level of Object.keys(LEVELS))if(level!==incompatible.level)assert.deepEqual(fresh.games[level],adaptLayout(data.games[level]));
 console.log('PASS actual incompatible old saved witness continues on layout v1, pair and offline reload preserve progress, explicit new game uses v2, other boards unchanged');await c.close();
}finally{await browser.close()}
