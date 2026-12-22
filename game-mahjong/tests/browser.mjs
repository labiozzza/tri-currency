import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const external=process.env.MAHJONG_URL;
const base=external||'http://127.0.0.1:42889/tri-currency/mahjong/';
const server=external?null:spawn(process.execPath,['serve.mjs'],{env:{...process.env,PORT:'42889'},stdio:'ignore'});
const key='animal-mahjong-save-v1';
const errors=[];
async function waitServer(){for(let i=0;i<100;i++){try{if((await fetch(base)).ok)return;}catch{}await sleep(100);}throw Error('Server unavailable');}
async function read(p){return p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);}
async function fit(p){
  const r=await p.evaluate(()=>{
    const table=document.querySelector('#table').getBoundingClientRect();
    const boxes=[...document.querySelectorAll('.top,.levels,.status,.actions,.tile')].map(el=>{
      const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];});
    return {w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,
      x:scrollX,y:scrollY,scale:visualViewport.scale,table:[table.left,table.top,table.right,table.bottom],boxes};
  });
  assert.ok(r.sw<=r.w+1&&r.sh<=r.h+1&&!r.x&&!r.y&&r.scale===1,JSON.stringify(r));
  for(const [l,t,rr,b] of r.boxes)assert.ok(l>=-1&&t>=-1&&rr<=r.w+1&&b<=r.h+1,JSON.stringify({l,t,rr,b,r:[r.w,r.h]}));
  for(const [l,t,rr,b] of r.boxes.slice(3,-1))assert.ok(l>=r.table[0]-1&&t>=r.table[1]-1&&rr<=r.table[2]+1&&b<=r.table[3]+1,JSON.stringify({l,t,rr,b,table:r.table}));
}
async function click(p,selector,mobile){const el=p.locator(selector);if(mobile)await el.tap();else await el.click();}
async function tapTile(p,id,mobile){
  const point=await p.evaluate(id=>{
    const el=document.querySelector('.tile[data-id="'+id+'"]');
    if(!el||el.getAttribute('aria-disabled')==='true')throw Error('Not free '+id);
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const hit=document.elementFromPoint(x,y)?.closest('.tile');
    if(hit!==el)throw Error('Obscured '+id+' by '+hit?.dataset.id);
    return {x,y};
  },id);
  if(mobile)await p.touchscreen.tap(point.x,point.y);else await p.mouse.click(point.x,point.y);
}
async function catFrames(p){
  return p.evaluate(()=>new Promise(resolve=>{
    const start=performance.now(),modes=new Set();let min=Infinity,max=-Infinity,err=0,n=0;
    function frame(){
      const c=document.querySelector('#cat'),im=c.querySelector('img'),r=im.getBoundingClientRect(),
        t=document.querySelector('#table').getBoundingClientRect(),mode=c.dataset.mode;
      if(!c.hidden&&mode!=='jump'){
        modes.add(mode);min=Math.min(min,r.left);max=Math.max(max,r.left);
        err=Math.max(err,Math.abs(r.top+29-t.top-1));n++;
      }
      if(performance.now()-start>3300)resolve({modes:[...modes],distance:max-min,error:err,frames:n});
      else requestAnimationFrame(frame);
    }requestAnimationFrame(frame);
  }));
}
try{
  await waitServer();
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const [round,w,h,mobile] of [[1,1280,800,false],[1,320,568,true],[2,390,844,true],[2,844,390,true],[2,568,320,true]]){
      const c=await browser.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,
        deviceScaleFactor:1,reducedMotion:'no-preference'});
      const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      const externalRequests=[];
      c.on('request',r=>{if(!r.url().startsWith(new URL(base).origin)&&!r.url().startsWith('data:'))externalRequests.push(r.url());});
      await p.goto(base);
      await p.locator('.tile').first().waitFor();
      await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
        await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
      assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.ready).scope),base);
      await p.evaluate(()=>caches.open('unrelated-app-qa'));
      const manifest=await (await c.request.get(base+'manifest.webmanifest')).json();
      assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.id,'./');
      await fit(p);
      await click(p,'#help',mobile);assert.ok(await p.locator('dialog').evaluate(d=>d.open));
      await click(p,'#dialog-buttons button',mobile);
      if(await p.locator('#sound').getAttribute('aria-pressed')==='false')await click(p,'#sound',mobile);await click(p,'#music',mobile);
      assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');
      assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'true');
      await click(p,'#music',mobile);await click(p,'#sound',mobile);
      if(round===1&&w===1280){
        const cat=await catFrames(p);assert.ok(cat.frames>20&&cat.distance>10&&cat.error<1.2,JSON.stringify(cat));
        console.log('cat frames',cat);
      }
      await c.setOffline(true);await p.reload();await p.locator('.tile').first().waitFor();
      for(const level of ['easy','medium','hard']){
        if(level!=='easy')await click(p,'[data-level="'+level+'"]',mobile);
        await fit(p);
        let data=await read(p),g=data.games[level];
        assert.equal(g.tiles.length,{easy:20,medium:48,hard:88}[level]);
        if(level==='easy'){
          const count=g.tiles.length,faces=g.tiles.map(t=>t.face).sort((a,b)=>a-b);
          await click(p,'#shuffle',mobile);await click(p,'#dialog-buttons button:first-child',mobile);
          g=(await read(p)).games[level];
          assert.equal(g.tiles.length,count);assert.deepEqual(g.tiles.map(t=>t.face).sort((a,b)=>a-b),faces);
          await click(p,'#hint',mobile);assert.equal(await p.locator('.tile.hint').count(),2);
        }
        const witness=[...g.witness];
        for(let i=0;i<witness.length;i++){
          const [a,b]=witness[i];
          await tapTile(p,a,mobile);await tapTile(p,b,mobile);
          const now=(await read(p)).games[level];
          assert.equal(now.tiles.length,g.tiles.length-2*(i+1),'pair not persisted');
          if(i===0){
            const saved=JSON.stringify(await read(p));
            await p.reload();await p.locator('.tile').first().waitFor();
            assert.equal(JSON.stringify(await read(p)),saved,'offline reload lost progress');
          }
        }
        await p.locator('dialog.win[open]').waitFor({state:'visible'});
        await click(p,'#close',mobile);
      }
      const saved=await read(p);
      await p.close();
      const reopened=await c.newPage();await reopened.goto(base);
      await reopened.locator('#board').waitFor();assert.deepEqual(await read(reopened),saved);
      const keys=await reopened.evaluate(()=>caches.keys());
      assert.ok(keys.includes('unrelated-app-qa')&&keys.some(k=>k.startsWith('animal-mahjong:')));
      assert.deepEqual(externalRequests,[]);
      await c.close();console.log('PASS',round,w,h,'all levels, offline reload/reopen, controls, fit and cache isolation');
    }
    assert.deepEqual(errors,[]);
    const reduced=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const rp=await reduced.newPage();await rp.goto(base);await rp.locator('.tile').first().waitFor();
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      await rp.setViewportSize({width,height});await rp.waitForTimeout(200);await fit(rp);
      const cat=await rp.evaluate(()=>{
        const c=document.querySelector('#cat'),r=c.querySelector('img').getBoundingClientRect(),t=document.querySelector('#table').getBoundingClientRect();
        return {mode:c.dataset.mode,error:Math.abs(r.top+29-t.top-1)};
      });
      assert.equal(cat.mode,'sleep');assert.ok(cat.error<1.2,JSON.stringify(cat));
    }
    await reduced.close();console.log('PASS reduced motion, grounded cat and resize');
  }finally{await browser.close();}
  // Reopen two independent Chrome profiles with on-disk storage and workers.
  for(let round=1;round<=2;round++){
  const dir=await mkdtemp(path.join(os.tmpdir(),'mahjong-profile-'));let ctx;
  try{
    const opts={channel:'chrome',headless:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true};
    ctx=await chromium.launchPersistentContext(dir,opts);
    let p=ctx.pages()[0]||await ctx.newPage();await p.goto(base);
    await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
      await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
    await click(p,'[data-level=medium]',true);if(await p.locator('#sound').getAttribute('aria-pressed')==='false')await click(p,'#sound',true);
    const before=await read(p),[a,b]=before.games.medium.witness[0];
    await tapTile(p,a,true);await tapTile(p,b,true);const saved=await read(p);
    await ctx.close();ctx=null;
    ctx=await chromium.launchPersistentContext(dir,opts);await ctx.setOffline(true);
    p=ctx.pages()[0]||await ctx.newPage();await p.goto(base);await p.locator('.tile').first().waitFor();
    assert.deepEqual(await read(p),saved);
    const pair=saved.games.medium.witness[0];await tapTile(p,pair[0],true);await tapTile(p,pair[1],true);
    assert.equal((await read(p)).games.medium.tiles.length,saved.games.medium.tiles.length-2);
    console.log('PASS Chrome profile',round,'close/reopen offline, saved level/settings and input');
  }finally{await ctx?.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
  }
}finally{server?.kill();}
