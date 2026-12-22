import {launch,sleep} from './chrome-cdp.mjs';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const external=process.env.MAHJONG_URL,base=external||'http://127.0.0.1:42891/tri-currency/mahjong/';
const away=process.env.MAHJONG_AWAY_URL||new URL('/__qa/away',base).href;
const server=external?null:spawn(process.execPath,['serve.mjs'],{env:{...process.env,PORT:'42891'},stdio:'ignore'});
const key='animal-mahjong-save-v1',errors=[],bfReasons=[];
async function poll(fn,label,timeout=30000){
  const end=Date.now()+timeout;let last;
  while(Date.now()<end){try{const v=await fn();if(v)return v;}catch(e){last=e;}await sleep(100);}
  throw Error('Timeout '+label+' '+(last||''));
}
const b=await launch();
const expr=(fn,...args)=>'('+fn.toString()+')('+args.map(JSON.stringify).join(',')+')';
const saved=p=>p.evaluate('JSON.parse(localStorage.getItem('+JSON.stringify(key)+'))');
async function tap(p,selector,mobile){
  const {x,y}=await p.evaluate(expr(sel=>{
    const el=document.querySelector(sel);if(!el)throw Error('Missing '+sel);
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y)?.closest('.tile');if(el.classList.contains('tile')&&hit!==el)throw Error('Obscured tile '+el.dataset.id+' by '+hit?.dataset.id);return {x,y};
  },selector));
  if(mobile){
    await p.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await p.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    for(const type of ['mousePressed','mouseReleased'])await p.cmd('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  }
}
async function pair(p,mobile){
  const g=(await saved(p)).games.easy,[a,c]=g.witness[0];
  await tap(p,'.tile[data-id="'+a+'"]',mobile);await tap(p,'.tile[data-id="'+c+'"]',mobile);
  await poll(async()=> (await saved(p)).games.easy.tiles.length===g.tiles.length-2,'pair saved');
}
const offline=(p,on)=>p.cmd('Network.emulateNetworkConditions',{offline:on,latency:0,
  downloadThroughput:-1,uploadThroughput:-1,connectionType:on?'none':'wifi'});
try{
  await poll(async()=>{try{return (await fetch(base)).ok;}catch{return false;}},'server');
  for(const mobile of [false,true]){
    const {browserContextId:id}=await b.send('Target.createBrowserContext');
    const p=await b.target('about:blank',id);
    b.on(m=>{
      if(m.sessionId!==p.sessionId)return;
      if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
      if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(JSON.stringify(m.params.args));
      if(m.method==='Page.backForwardCacheNotUsed')bfReasons.push(m.params);
    });
    await p.cmd('Network.enable');
    await p.cmd('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:800,deviceScaleFactor:1,mobile});
    await p.cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    if(mobile)await p.cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await p.cmd('Page.addScriptToEvaluateOnNewDocument',{source:expr(base=>{
      if(!location.href.startsWith(base))return;
      window.__life=[];
      for(const [target,names] of [[window,['pagehide','pageshow','blur','focus']],[document,['visibilitychange','freeze','resume']]])
        for(const type of names)target.addEventListener(type,e=>{
          const item={type,hidden:document.hidden,persisted:e.persisted??null};__life.push(item);
          const log=JSON.parse(sessionStorage.getItem('__mahjong_life')||'[]');log.push(item);
          sessionStorage.setItem('__mahjong_life',JSON.stringify(log));
        });
    },base)});
    await p.activate();await p.cmd('Page.navigate',{url:base});
    await poll(()=>p.evaluate("!!document.querySelector('.tile') && !!navigator.serviceWorker.controller && !document.hidden && document.hasFocus()"),'initial control');
    const time=await p.evaluate('performance.timeOrigin');
    await p.evaluate("caches.open('unrelated-lifecycle-qa').then(()=>true)");
    console.log('visible before pair',mobile,await p.evaluate('({hidden:document.hidden,focus:document.hasFocus(),life:window.__life})'));await pair(p,mobile);
    const before=await saved(p);
    const awayTab=await b.target('about:blank',id);await awayTab.activate();
    await poll(()=>p.evaluate('document.hidden'),'hidden');
    await p.cmd('Page.setWebLifecycleState',{state:'frozen'});await sleep(Number(process.env.MAHJONG_FREEZE_MS)||(mobile?90000:30000));
    await p.cmd('Page.setWebLifecycleState',{state:'active'});await p.activate();
    await poll(()=>p.evaluate("!document.hidden && !document.querySelector('.tile-ghost')"),'resumed');
    assert.equal(await p.evaluate('performance.timeOrigin'),time);
    assert.deepEqual(await saved(p),before);
    const life=await p.evaluate('window.__life');
    assert.ok(life.some(x=>x.type==='freeze')&&life.some(x=>x.type==='resume')&&life.some(x=>x.type==='visibilitychange'&&x.hidden),JSON.stringify(life));
    await pair(p,mobile);
    const preBack=await saved(p);
    await p.cmd('Page.navigate',{url:away});
    await poll(()=>p.evaluate('location.href==='+JSON.stringify(away)),'away');
    const hist=await p.cmd('Page.getNavigationHistory');
    await p.cmd('Page.navigateToHistoryEntry',{entryId:hist.entries[hist.currentIndex-1].id});
    await poll(()=>p.evaluate('location.href.startsWith('+JSON.stringify(base)+") && !!document.querySelector('.tile')"),'back');
    await poll(()=>p.evaluate('!document.hidden'),'back visible');
    const history=await p.evaluate("({time:performance.timeOrigin,life:JSON.parse(sessionStorage.getItem('__mahjong_life')||'[]')})");
    const bf=history.life.some(x=>x.type==='pageshow'&&x.persisted===true);
    assert.ok(bf,'BFCache not used '+JSON.stringify(bfReasons));
    assert.equal(history.time,time);assert.deepEqual(await saved(p),preBack);
    await offline(p,true);await p.cmd('Page.reload');
    await poll(()=>p.evaluate('performance.timeOrigin!=='+JSON.stringify(time)+" && !!document.querySelector('.tile') && !!navigator.serviceWorker.controller && !document.hidden && document.hasFocus() && window.__life.some(x=>x.type==='pageshow')"),'offline reload');
    assert.deepEqual(await saved(p),preBack);await pair(p,mobile);
    await offline(p,false);const final=await saved(p);
    const cat=await p.evaluate(expr(async()=>{
      let n=0,jumps=0,error=0,lo=Infinity,hi=-Infinity;
      const start=performance.now(),modes=new Set();
      await new Promise(resolve=>{function frame(){
        const c=document.querySelector('#cat'),im=c.querySelector('img'),r=im.getBoundingClientRect(),
          t=document.querySelector('#table').getBoundingClientRect(),m=c.dataset.mode;modes.add(m);
        if(m==='jump')jumps++;
        else if(!c.hidden){error=Math.max(error,Math.abs(r.top+29-t.top-1));lo=Math.min(lo,r.left);hi=Math.max(hi,r.left);n++;}
        if(performance.now()-start>12000)resolve();else requestAnimationFrame(frame);
      }requestAnimationFrame(frame);});
      return {frames:n,jumps,error,distance:hi-lo,modes:[...modes]};
    }));
    assert.ok(cat.frames>20&&cat.error<1.2&&cat.distance>10&&cat.jumps>0,JSON.stringify(cat));
    await p.close();
    const reopened=await b.target('about:blank',id);await reopened.cmd('Network.enable');await offline(reopened,true);
    await reopened.cmd('Page.navigate',{url:base});
    await poll(()=>reopened.evaluate("!!document.querySelector('.tile')"),'offline reopen');
    assert.deepEqual(await saved(reopened),final);
    const keys=await reopened.evaluate('caches.keys()');assert.ok(keys.includes('unrelated-lifecycle-qa'));
    console.log('PASS',mobile?'mobile':'desktop',{freezeSeconds:(Number(process.env.MAHJONG_FREEZE_MS)||(mobile?90000:30000))/1000,bfcache:bf,cat,offlineReopen:true});
    await b.send('Target.disposeBrowserContext',{browserContextId:id});
  }
  assert.deepEqual(errors,[]);
}finally{await b.close();server?.kill();}
