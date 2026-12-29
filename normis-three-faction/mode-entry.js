const params=new URLSearchParams(location.search);
const mode=params.get('mode')==='campaign'||params.get('story')==='1'?'campaign':params.get('mode')==='free'?'free':null;
const menu=document.getElementById('modeMenu'),text=document.getElementById('menuOfflineText'),dot=document.getElementById('menuOfflineDot');
const scope=new URL('./',document.baseURI);
const appURL=new URL('app.js?asset=b9c5611b18886ae78136113cdd890d2c385a874be6efaee4c4dc8773f2818ae2',scope);
const appHash='b9c5611b18886ae78136113cdd890d2c385a874be6efaee4c4dc8773f2818ae2';
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
let statusPromise=null;
function status(label,kind=''){if(text)text.textContent=label;if(dot)dot.className=kind}
function query(worker,type='CHECK',timeout=8000){return new Promise((resolve,reject)=>{const ch=new MessageChannel(),tm=setTimeout(()=>{ch.port1.close();reject(Error('timeout'))},timeout);ch.port1.onmessage=e=>{clearTimeout(tm);ch.port1.close();resolve(e.data)};try{worker.postMessage({type},[ch.port2])}catch(e){clearTimeout(tm);ch.port1.close();reject(e)}})}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const ready=(x,target=null)=>x?.ready===true&&Array.isArray(x.missing)&&x.missing.length===0&&(!target||x.release===target.release&&x.count===Object.keys(target.files).length);
async function checkOffline(){if(statusPromise)return statusPromise;statusPromise=(async()=>{
 if(!('serviceWorker'in navigator)){status('Офлайн-кэш недоступен · нужен HTTPS','fail');return false}
 let reg=await navigator.serviceWorker.getRegistration(scope.href);
 if(!navigator.onLine){const reply=reg?.active?await query(reg.active).catch(()=>null):null;const ok=ready(reply);status(ok?'Кэш готов ✓ · без сети':'Для загрузки игры нужен интернет',ok?'ready':'fail');return ok}
 status('Подготовка офлайн-кэша…');
 const res=await fetch(new URL('release.json?check='+Date.now(),scope),{cache:'no-store'});
 if(!res.ok)throw Error('release metadata');
 const target=await res.json();
 if(!/^[a-f0-9]{16}$/.test(target?.release||'')||!target.files||target.files['app.js']!==appHash)throw Error('version mismatch');
 // The release digest is content-addressed; old verified cache stays until
 // the new service worker completes all mandatory assets.
 const canonical=JSON.stringify(Object.fromEntries(Object.entries(target.files).sort(([a],[b])=>a<b?-1:a>b?1:0)));
 if((await hash(new TextEncoder().encode(canonical))).slice(0,16)!==target.release)throw Error('manifest integrity');
 const sw=new URL('sw.js',scope);sw.searchParams.set('release',target.release);
 const existing=reg&&(reg.installing||reg.waiting||reg.active);
 if(!existing||existing.scriptURL!==sw.href)reg=await navigator.serviceWorker.register(sw.href,{scope:scope.href,updateViaCache:'none'});
 let repaired=false;
 for(let attempt=0;attempt<280;attempt++){
    reg=await navigator.serviceWorker.getRegistration(scope.href)||reg;
    const worker=reg?.active;
    if(worker?.scriptURL===sw.href&&worker.state==='activated'){
      const reply=await query(worker).catch(()=>null);
      if(ready(reply,target)&&navigator.serviceWorker.controller?.scriptURL===sw.href){
         status('Кэш готов ✓ · можно играть без сети','ready');navigator.storage?.persist?.().catch(()=>{});return true
      }
      if(reply?.release===target.release&&!ready(reply,target)&&!repaired){repaired=true;await query(worker,'REPAIR',120000).catch(()=>{})}
    }
    await delay(1000);
 }
 status('Кэш ещё загружается · нажмите обновить','fail');return false
 })().catch(()=>{status('Не удалось проверить кэш · нажмите обновить','fail');return false}).finally(()=>{statusPromise=null});return statusPromise}
function saveInfo(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
const free=saveInfo('normis-three-faction-preview-free-v1'),story=saveInfo('normis-three-faction-preview-story-v1');
if(free?.roster?.length)document.getElementById('freeStatus').textContent='Продолжить свободную игру →';
if(story?.story?.heroId)document.getElementById('campaignStatus').textContent=story.story.finished?'Продолжить кампанию →':'Продолжить кампанию →';
document.getElementById('menuRefreshOffline').onclick=()=>checkOffline();
window.__normisMenu={mode,checkOffline};
if(!mode){menu.hidden=false;window.addEventListener('online',checkOffline);checkOffline()}
else{
 // Prevent a stale SW from serving old app.js in campaign, thereby touching
 // the legacy free save; we authenticate the exact module before importing.
 const verify=async()=>{try{const r=await fetch(appURL,{cache:'no-cache'});return r.ok&&await hash(await r.arrayBuffer())===appHash}catch{return false}};
 let verified=await verify();
 if(!verified&&navigator.onLine){status('Подготовка новой версии игры…');await checkOffline();verified=await verify()}
 if(verified){menu.hidden=true;document.body.classList.remove('mode-pending');await import(appURL.href)}
 else{status('Версия игры ещё обновляется. Выберите режим после загрузки кэша.','fail');menu.hidden=false}
}
