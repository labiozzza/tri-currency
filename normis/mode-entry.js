const params=new URLSearchParams(location.search);
const mode=params.get('mode')==='campaign'||params.get('story')==='1'?'campaign':params.get('mode')==='free'?'free':null;
const menu=document.getElementById('modeMenu'),text=document.getElementById('menuOfflineText'),dot=document.getElementById('menuOfflineDot');
const scope=new URL('./',document.baseURI);
const appURL=new URL('app.js?asset=352ebf30e4426c0a0b62c5cf90de22ce1181f439f475e2a1e6d44176b1b398f9',scope);
const appHash='352ebf30e4426c0a0b62c5cf90de22ce1181f439f475e2a1e6d44176b1b398f9';
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
let statusPromise=null,installError=null,reloading=false;const shellHash=new URL(import.meta.url).searchParams.get("asset");const updater=document.getElementById("menuUpdaterLink");navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==='NORMIS_INSTALL_ERROR')installError=e.data});
function status(label,kind=''){if(text)text.textContent=label;if(dot)dot.className=kind;if(updater)updater.hidden=kind!=='fail'||!navigator.onLine}
function query(worker,type='CHECK',timeout=8000){return new Promise((resolve,reject)=>{const ch=new MessageChannel(),tm=setTimeout(()=>{ch.port1.close();reject(Error('timeout'))},timeout);ch.port1.onmessage=e=>{clearTimeout(tm);ch.port1.close();resolve(e.data)};try{worker.postMessage({type},[ch.port2])}catch(e){clearTimeout(tm);ch.port1.close();reject(e)}})}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const ready=(x,target=null)=>x?.ready===true&&Array.isArray(x.missing)&&x.missing.length===0&&(!target||x.release===target.release&&x.count===Object.keys(target.files).length);
async function exactRegistration(){const r=await navigator.serviceWorker.getRegistration(scope.href);return r?.scope===scope.href?r:null}
async function getTarget(){let error;for(let i=0;i<2;i++){const c=new AbortController(),tm=setTimeout(()=>c.abort(),60000);try{const r=await fetch(new URL('release.json?check='+Date.now(),scope),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('Сервер недоступен');const t=await r.json(),entries=Object.entries(t?.files||{});if(!/^[a-f0-9]{16}$/.test(t?.release||'')||!entries.length||entries.length>10000||!['index.html','app.js','mode-entry.js','engine.js'].every(k=>typeof t.files[k]==='string')||!entries.every(([k,v])=>/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+$/.test(k)&&!k.split('/').some(p=>p==='.'||p==='..')&&/^[a-f0-9]{64}$/.test(v)))throw Error('Неверный манифест');const canonical=JSON.stringify(Object.fromEntries(entries.sort(([a],[b])=>a<b?-1:a>b?1:0)));if((await hash(new TextEncoder().encode(canonical))).slice(0,16)!==t.release)throw Error('Контрольная сумма манифеста');return t}catch(e){error=e;if(!navigator.onLine)break;if(i===0)status('Сервер отвечает медленно · повторяю…')}finally{clearTimeout(tm)}}throw error}
async function progress(target){try{const key='normis:'+scope.href+target.release;const names=await caches.keys(),max=Object.keys(target.files).length;if(!names.includes(key))return '0/'+max;const c=await caches.open(key);return Math.min((await c.keys()).length,max)+'/'+max}catch{return ''}}
function failure(reason){const m=String(reason?.message||reason||'');if(/quota|storage.*full/i.test(m))return 'Недостаточно места для новой версии. Сохранения не удалены.';if(/integrity|checksum|контрольн/i.test(m))return 'Файлы новой версии ещё не совпали. Повторите чуть позже.';return 'Не удалось завершить обновление. Старая версия и сохранения остаются.'}
async function checkOffline(){if(statusPromise)return statusPromise;statusPromise=(async()=>{
 if(!('serviceWorker'in navigator)){status('Офлайн-кэш недоступен · нужен HTTPS','fail');return false}
 let reg=await exactRegistration();
 if(!navigator.onLine){const reply=reg?.active?await query(reg.active).catch(()=>null):null;const ok=ready(reply);status(ok?'Кэш готов ✓ · без сети':'Для загрузки игры нужен интернет',ok?'ready':'fail');return ok}
 status('Проверяю новую версию…');installError=null;const target=await getTarget();
 // New releases must never be rejected solely because the old menu is cached.
 // Only authenticated bytes and the verified new service worker determine readiness.
 const sw=new URL('sw.js',scope);sw.searchParams.set('release',target.release);let registering=false,registerError=null,repairing=false,repaired=false,tracked=null,settled=0;
 const existing=reg&&(reg.installing||reg.waiting||reg.active);if(!existing||existing.scriptURL!==sw.href){registering=true;navigator.serviceWorker.register(sw.href,{scope:scope.href,updateViaCache:'none'}).then(r=>{reg=r;registering=false},e=>{registerError=e;registering=false})}
 const until=Date.now()+600000;while(Date.now()<until){
  if(!navigator.onLine){status('Нет интернета · старая версия и сохранения остаются','fail');return false}
  reg=await exactRegistration()||reg;const installing=reg?.installing||reg?.waiting,worker=reg?.active,p=await progress(target);if(installing||registering||repairing){if(installing)tracked=installing;settled=0;status((p?p+' · ':'')+(worker?'обновление · старая версия сохранена':'загрузка · дождитесь ✓'));await delay(1200);continue}
  if(worker?.scriptURL===sw.href&&worker.state==='activated'){
   const reply=await query(worker).catch(()=>null);
   if(ready(reply,target)&&navigator.serviceWorker.controller?.scriptURL===sw.href){
    status('Кэш готов ✓ · можно играть без сети','ready');navigator.storage?.persist?.().catch(()=>{});
    if(target.files['app.js']!==appHash||target.files['mode-entry.js']!==shellHash){
      // The newly activated worker is verified, and request navigation is now
      // served by its own exact index.html. Preserve search/mode and both saves.
      reloading=true;status('Новая версия готова ✓ · открываю меню','ready');setTimeout(()=>location.replace(location.href),100);
    }return true;
   }
   if(reply?.release===target.release&&!reply.ready&&!repaired){repairing=true;repaired=true;query(worker,'REPAIR',600000).then(r=>{repairing=false;if(r?.error)installError={release:target.release,message:r.error}},e=>{repairing=false;installError={release:target.release,message:String(e)}});continue}
  }
  if(registerError||installError?.release===target.release){status(failure(registerError||installError.message),'fail');return false}
  if(tracked?.state==='redundant'&&++settled>=4){status('Загрузка прервана. Старая версия сохранена.','fail');return false}
  status((p?p+' · ':'')+'Подготавливаю новую версию…');await delay(1200);
 }
 status('Загрузка ещё не подтверждена · нажмите обновить','fail');return false;
 })().catch(e=>{status(failure(e),'fail');return false}).finally(()=>{statusPromise=null});return statusPromise}
function saveInfo(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
const free=saveInfo('normis-save-v1'),story=saveInfo('normis-story-save-v1');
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
 if(reloading){/* verified new shell will replace this page */}
 else if(verified){menu.hidden=true;document.body.classList.remove('mode-pending');await import(appURL.href)}
 else{status('Версия игры ещё обновляется. Выберите режим после загрузки кэша.','fail');menu.hidden=false}
}

// Outpost third mode menu revision.

// Complete sprite classes 100020 and 100100.
