import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';import {newGame,layoutFor} from '../src/game.js';
const base=process.env.MAHJONG_URL||'http://127.0.0.1:43047/tri-currency/mahjong/',out=process.env.EVIDENCE||'/tmp/mahjong-layer-v4-proof';await mkdir(out,{recursive:true});
const key='animal-mahjong-save-v1',b=await chromium.launch({channel:'chrome'});
try{
 for(const [width,height,mobile] of [[390,844,true],[320,568,true],[568,320,true],[844,390,true],[1280,800,false]]){
  const c=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Same seeded board in every viewport; source geometry is v2.
  const data={level:'easy',games:Object.fromEntries(['easy','medium','hard'].map(l=>[l,newGame(l,42)])),sound:false,music:false};await p.addInitScript(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data});
  await p.goto(base);await p.locator('.tile').first().waitFor();await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
  for(const level of ['easy','medium','hard']){
   if(level!=='easy')await p.locator('[data-level='+level+']').click();await p.waitForTimeout(420);
   const check=await p.evaluate(async()=>{
    const {layoutFor,freeIds}=await import('./src/game.js');
    const data=JSON.parse(localStorage.getItem('animal-mahjong-save-v1')),game=data.games[data.level],l=layoutFor(game),remaining=new Set(game.tiles.map(t=>t.id)),free=new Set(freeIds(l.slots,remaining));
    const elements=[...document.querySelectorAll('#board .tile')],rects=elements.map(e=>{const r=e.getBoundingClientRect();return {id:+e.dataset.id,z:+e.dataset.layer,free:e.getAttribute('aria-disabled')==='false',x:r.x,y:r.y,w:r.width,h:r.height}});
    let overlapChecks=0,coveredCount=0,centerHits=0,mismatches=[];
    for(const r of rects){if(r.free!==free.has(r.id))mismatches.push('free '+r.id);
     const el=document.querySelector('#board [data-id="'+r.id+'"]');const hit=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2)?.closest('.tile');
     if(r.free){if(hit!==el)mismatches.push('hit '+r.id);else centerHits++} 
     for(const h of rects)if(h.z>r.z){
       const s=l.slots[r.id],t=l.slots[h.id],logical=Math.abs(s.x-t.x)<2&&Math.abs(s.y-t.y)<2;
       const physical=Math.min(r.x+r.w,h.x+h.w)-Math.max(r.x,h.x)>.5&&Math.min(r.y+r.h,h.y+h.h)-Math.max(r.y,h.y)>.5;
       overlapChecks++;if(physical)coveredCount++;if(physical!==logical)mismatches.push({lower:r.id,upper:h.id,logical,physical,rect:r,top:h});
     }
    }
    const br=document.querySelector('#table').getBoundingClientRect();for(const r of rects)if(r.x<br.x||r.y<br.y||r.x+r.w>br.right||r.y+r.h>br.bottom)mismatches.push('clipped '+r.id);
    return {layoutVersion:game.layoutVersion,overlapChecks,coveredCount,centerHits,mismatches,scale:visualViewport.scale,scroll:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}
   });
   assert.equal(check.layoutVersion,2);assert.deepEqual(check.mismatches,[],JSON.stringify(check));assert(check.overlapChecks>0&&check.coveredCount>0&&check.centerHits>0);assert.equal(check.scale,1);assert.equal(check.scroll,false);
   await p.screenshot({path:out+'/'+width+'x'+height+'-'+level+'.png'});
   console.log('PASS real physical occlusion and hitboxes',width,height,level,check.overlapChecks,'overlap checks',check.coveredCount,'covered',check.centerHits,'free center hits');
  }
  assert.deepEqual(errors,[]);await c.close();
 }
}finally{await b.close()}
