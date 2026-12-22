const a=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.GAME_URL||'http://127.0.0.1:43060/game-fairy-kingdom/',key='fairy-kingdom-save-v1';
(async()=>{const {buildPolicy}=await import('./browser-policy.mjs');const b=await chromium.launch({channel:'chrome'});try{
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
let p=await ctx.newPage();const errors=[],outgoing=[];ctx.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('data:'))outgoing.push(r.url())});
const watch=()=>p.on('pageerror',e=>errors.push(e.message));watch();
await p.goto(url);await p.waitForFunction(()=>window.fairyKingdom?.roster()?.heroes.length===3);
const state=()=>p.evaluate(()=>window.fairyKingdom.state()),roster=()=>p.evaluate(()=>window.fairyKingdom.roster()),layout=()=>p.evaluate(()=>window.fairyKingdom.layout()),save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const tap=(id)=>p.locator(id).tap(), home=()=>tap('#home-toggle');
const dialogue=txt=>p.getByRole('button',{name:txt,exact:true}).tap();const replaceRun=async()=>{const yes=p.getByRole('button',{name:'Начать',exact:true});if(await yes.isVisible())await yes.tap();};
const next=()=>dialogue('Дальше');
async function opening(level){
 await tap('#campaign-open');await tap(`button[data-level="${level}"]`);await dialogue('К обороне');
}
async function pickPad(id){
 const l=await layout(),p0=l.pads.find(p=>p.id===id);await p.waitForFunction(id=>document.querySelector('#board').dataset.level===String(id),l.id);const box=await p.locator('#board').boundingBox();
 return p.touchscreen.tap(box.x+box.width*p0.x/600,box.y+box.height*p0.y/640);
}
async function deployAll(){
 const l=await layout(),r=await roster(),points=[];
 for(let j=1;j<l.path.length;j++){
  const [x,y]=l.path[j-1],[a,b]=l.path[j],n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/20));
  for(let k=0;k<n;k++)points.push([x+(a-x)*k/n,y+(b-y)*k/n]);
 }
 const cand=(radius,minimum=0,maximum=1)=>[...l.pads].sort((a,b)=>{
  const merit=p=>points.filter(([x,y],i)=>i>=points.length*minimum&&i<=points.length*maximum&&Math.hypot(x-p.x,y-p.y)<radius).length;
  return merit(b)-merit(a);
 });
 const chosen=[];
 for(let j=0;j<3;j++){
  const pad=cand(j===1?149:112,j===2?.16:0,j===0?.53:1).find(p=>!chosen.includes(p.id));chosen.push(pad.id);
  await pickPad(pad.id);await tap(`#deploy-tray button[data-deploy="${r.squad[j]}"]`);
 }
 a.equal((await state()).heroDeploys.length,3);
}
async function buyPlan(){
 const original=await state(),desired=structuredClone(original);buildPolicy(desired);
 for(const t of desired.towers)if(!original.towers.some(q=>q.pad===t.pad)){
  await pickPad(t.pad);await tap(`#tray [data-tower="${t.type}"]`);
  a((await state()).towers.some(q=>q.pad===t.pad&&q.type===t.type));
 }
 for(const t of desired.towers){
  let now=(await state()).towers.find(q=>q.pad===t.pad);if(now.rank===t.rank&&now.target===t.target)continue;
  await pickPad(t.pad);
  while(now.rank<t.rank){await p.getByRole('button',{name:/Улучшить/}).tap();now=(await state()).towers.find(q=>q.pad===t.pad)}
  while(now.target!==t.target){await p.locator('#controls button[title="Приоритет цели"]').tap();now=(await state()).towers.find(q=>q.pad===t.pad)}
 }
 a.equal((await state()).gold,desired.gold);
}
async function hardRun(){
 let g=await state();let limit=45;
 while(g.status==='wave'&&limit--){await p.clock.runFor(2800);g=await state()}
 a.notEqual(g.status,'wave','wave never finished');return g;
}
await opening(0);await deployAll();await buyPlan();await tap('#wave');
const analysis=await p.evaluate(()=>new Promise(resolve=>{
 const last=new Map(),kinds={},hero=new Set(),vis=new Set(),from=performance.now();let seq=0,changes=0,wrong=[];
 const loop=()=>{
  const g=window.fairyKingdom.state(),events=g.combat.filter(e=>e.seq>seq);
  for(const e of events){kinds[e.kind]=(kinds[e.kind]||0)+1;if(e.actor==='unit')hero.add(e.type);}
  seq=g.combatSeq;
  for(const v of [...g.enemies,...g.units]){
   if(v.hp<(last.get(v.id)??v.hp)-.0001){
    changes++;if(!events.some(e=>e.kind==='impact'&&e.damage>0&&e.targetId===v.id&&e.hit<=g.ticks))wrong.push(v.id);
   }
   last.set(v.id,v.hp);vis.add(v.pose);
  }
  if(performance.now()-from<6800)requestAnimationFrame(loop);
  else resolve({kinds,hero:[...hero],vis:[...vis],changes,wrong,shown:!!document.querySelector('#board')});
 };requestAnimationFrame(loop)
}));
a(analysis.kinds.windup>0&&analysis.kinds.release>0&&analysis.kinds.impact>0&&analysis.changes>0);
a.deepEqual(analysis.wrong,[]);a(analysis.vis.includes('windup')&&analysis.vis.includes('attack'));
await p.screenshot({path:'/tmp/fairy-rpg-combat-proof.png'});
console.log('Real 1x visible Chrome timing',analysis);
await p.clock.install();await tap('#speed');let completed=await hardRun();a.equal(completed.cleared,1);
for(let i=1;i<3;i++){await buyPlan();await tap('#wave');completed=await hardRun();a.notEqual(completed.status,'lost')}
a.equal(completed.status,'won');let r=await roster();a(r.heroes.every(h=>h.level>=2&&h.xp>0));
const firstXP=r.heroes.map(x=>x.xp);await p.screenshot({path:'/tmp/fairy-rpg-win-proof.png'});
await next();await dialogue('К обороне');await deployAll();await tap('#speed');
for(let i=0;i<3;i++){await buyPlan();await tap('#wave');completed=await hardRun();a.notEqual(completed.status,'lost')}
a.equal(completed.status,'won');r=await roster();a(r.heroes.every((h,i)=>h.xp>firstXP[i]));
a((await save()).medals[1]&& (await save()).medals[2]);const wonXP=r.heroes.map(x=>x.xp);
await dialogue('Карта');await home();await tap('#roster-open');
for(let j=0;j<3;j++){
 const h=r.heroes[j];await tap(`#hero-list button[data-hero="${h.id}"]`);await tap(`#hero-detail [data-skill="${['power','haste','vitality'][j]}"]`);
}
await p.screenshot({path:'/tmp/fairy-rpg-roster-proof.png'});
await p.getByRole('button',{name:/Нанять/}).tap();a.equal((await roster()).heroes.length,4);a.equal(await p.locator('#hero-pager').isVisible(),true);await p.getByRole('button',{name:'Предыдущие герои'}).tap();a.equal(await p.locator('#hero-list button').count(),3);await p.getByRole('button',{name:'Следующие герои'}).tap();a.equal(await p.locator('#hero-list button').count(),1);
await home();await opening(2);await buyPlan();await deployAll();await tap('#pause');const campaignFrozen=await state(),campaignID=campaignFrozen.runId;await home();
const mapIds=[];
for(let i=0;i<5;i++){
 await tap('#survival-open');a.equal(await p.locator('button[data-survival]').count(),5);
 await tap(`button[data-survival="${i}"]`);await dialogue('Обычная');await replaceRun();
 const g=await state(),l=await layout();a(g.mode==='survival'&&g.survival===i&&g.difficulty==='normal'&&l.endless);
 mapIds.push(l.id);await deployAll();await buyPlan();await tap('#speed');await tap('#wave');completed=await hardRun();
 a.equal(completed.status,'ready');a.equal(completed.cleared,1);a.equal((await roster()).records[l.id+':normal'].wave,1);
 a.equal((await save()).run.state.runId,campaignID);
 if(i===4)await p.screenshot({path:'/tmp/fairy-rpg-survival-proof.png'});await home();
}
a.equal(new Set(mapIds).size,5);
await tap('#campaign-open');await tap('#resume');
a.deepEqual(await state(),campaignFrozen);const survivor=await save();a.equal(survivor.survivalRun.state.cleared,1);
await home();await tap('#survival-open');await tap('button[data-survival="4"]');await dialogue('Тяжёлая');await replaceRun();await deployAll();await tap('#speed');
let lost;
for(let i=0;i<11;i++){await tap('#wave');lost=await hardRun();if(lost.status==='lost')break}
a.equal(lost.status,'lost');await p.getByRole('heading',{name:'Последний рубеж'}).waitFor();const defeatXP=(await roster()).heroes.map(x=>x.xp);
a(defeatXP.slice(0,3).every((x,i)=>x>wonXP[i]));const end=await save();
a(end.roster.records['castle:hard']);a.equal(end.survivalRun,null);a.equal(end.run.state.runId,campaignID);
await p.screenshot({path:'/tmp/fairy-rpg-survival-loss-proof.png'});
await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/game-fairy-kingdom/sw.js'));
await ctx.setOffline(true);await p.reload();await p.waitForFunction(()=>window.fairyKingdom?.roster()?.heroes.length===4);
a.deepEqual((await roster()).heroes.map(h=>h.xp),defeatXP);
await tap('#campaign-open');await tap('#resume');a.deepEqual(await state(),campaignFrozen);
a.equal(await p.locator('#pause').getAttribute('aria-pressed'),'true');
await tap('#pause');await tap('#wave');await p.clock.runFor(2000);a((await state()).ticks>0);
a.deepEqual(errors,[]);a.deepEqual(outgoing,[]);
console.log(JSON.stringify({wins:[1,2],firstXP,wonXP,defeatXP,campaignID,maps:mapIds,highestHardWave:lost.cleared,offlineExact:true,noErrors:true,allThreeSkills:true,slotsPersisted:true,ledgerNoReplay:true}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
