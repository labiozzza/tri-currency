/* Exact immutable Normis optional class assets; shared CacheStorage namespace.
 * No dependency on the campaign's application or save data.
 * Load only classes encountered in settlement/combat; offline fallback remains.
 */
import * as E from './tactics-engine.js';
const CATALOG_SHA='e66186d6dcd1f5e5bb287df979a51e8ac10f2366f321e1d5bbe63e368d5270ca';
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const scope=new URL('../normis/',location.href).href.replace(/\?.*$/,'');
const catalogURL=new URL('assets/optional-packs.json?asset='+CATALOG_SHA,scope).href;
const packURL=(d,name,sha)=>new URL('packs/'+d.sha256+'/'+name+(sha?'?asset='+sha:''),scope).href;
const cacheName=d=>'normis-packs:'+scope+d.sha256;
const response=(b,mime)=>new Response(b,{headers:{'Content-Type':mime,'Content-Length':String(b.byteLength)}});
const read=async(r,sha,n)=>{if(!r?.ok)throw Error('Файл недоступен');const b=await r.arrayBuffer();if((n!==undefined&&b.byteLength!==n)||await digest(b)!==sha)throw Error('Контрольная сумма не совпала');return b};
const supported=()=>!!(globalThis.caches&&globalThis.crypto?.subtle);
const unitKey=u=>u&&!u.heroId&&!u.undead&&!u.summoned&&!u.illusion?E.vectorKey(u):null;
export function createCanonicalPacks(){
 const descriptors=new Map(),entries=new Map(),jobs=new Map(),statuses=new Map(),images=new Map(),imageJobs=new Map(),audioBuffers=new Map(),audioJobs=new Map(),played=[],draws=new Map();
 let catalogState='loading',catalogJob=null,lastCatalogTry=0,audio=null,sound=true,tick=0;
 try{sound=localStorage.getItem('normis.outpost.classSound')!=='off'}catch{}
 const fetchExact=(url,asha,n)=>fetch(url,{cache:'no-store'}).then(r=>read(r,asha,n));
 function validDescriptor(d){return d?.kind==='vector'&&d.complete===true&&d.id==='vector-'+d.key&&!!E.vectorSkills(d.key)&&hex(d.sha256)&&Number.isSafeInteger(d.manifestBytes)&&d.manifestBytes>0&&d.manifestBytes<1e6&&Number.isSafeInteger(d.payloadBytes)&&d.payloadBytes>0&&d.payloadBytes<=50*1024*1024&&Number.isInteger(d.fileCount)&&d.fileCount<=100&&Number.isInteger(d.frames)&&Array.isArray(d.roles)}
 function catalogue(){
   if(catalogJob)return catalogJob;
   if(catalogState==='ready'||!supported()||Date.now()-lastCatalogTry<3000)return Promise.resolve(false);lastCatalogTry=Date.now();
   catalogJob=(async()=>{try{
    const c=await caches.open('normis-class-catalog:'+scope);
    let b; try{b=await read(await c.match(catalogURL),CATALOG_SHA)}catch{if(!navigator.onLine)throw Error('offline');b=await fetchExact(catalogURL,CATALOG_SHA);await c.put(catalogURL,response(b,'application/json'))}
    const raw=JSON.parse(new TextDecoder().decode(b));if(raw.schema!==1||!Array.isArray(raw.packs)||raw.packs.length>1000)throw Error('Неверный каталог');
    for(const d of raw.packs)if(validDescriptor(d)&&!descriptors.has(d.key))descriptors.set(d.key,d);
    catalogState='ready';return true;
   }catch{catalogState=navigator.onLine?'error':'offline';return false}finally{catalogJob=null}})();return catalogJob;
 }
 function validate(d,m){
  if(m?.schema!==1||m.id!==d.id||m.key!==d.key||m.kind!=='vector'||m.vector?.key!==d.key||m.vector?.delivery!=='optional'||m.files?.length!==d.fileCount)throw Error('Неверный пакет');
  const files=new Map();let n=0;for(const f of m.files){if(!/^[a-zA-Z0-9_-]+\.(webp|wav)$/.test(f.name)||files.has(f.name)||!hex(f.sha256)||!Number.isSafeInteger(f.bytes)||f.bytes<=0||f.bytes>12*1024*1024||f.mime!==(f.name.endsWith('.webp')?'image/webp':'audio/wav'))throw Error('Неверный файл');files.set(f.name,f);n+=f.bytes}
  const pages=E.vectorPages(m.vector),roles=Object.keys(m.vector.sequences||{}),coverage=E.vectorCoverage({packs:{[d.key]:m.vector}});if(n!==d.payloadBytes||!pages.length||pages.some(p=>files.get(p.file)?.sha256!==p.sha256)||roles.length!==d.roles.length||roles.some(r=>!d.roles.includes(r)||!E.vectorPackRole(m.vector,r))||coverage.complete!==1||coverage.frames!==d.frames)throw Error('Неполные роли');
  const sounds=Object.entries(m.sounds||{});if(sounds.length!==d.audioCount||sounds.some(([k,v])=>!/^[a-zA-Z][a-zA-Z0-9]+$/.test(k)||files.get(v.file)?.mime!=='audio/wav'||!Number.isFinite(v.gain)||v.gain<0||v.gain>1))throw Error('Неверный звук');
  if(new Set([...pages.map(p=>p.file),...sounds.map(([,v])=>v.file)]).size!==files.size)throw Error('Лишние файлы');
  return{manifest:m,files,pages,descriptor:d}
 }
 async function ensure(u){
  const key=typeof u==='string'?u:unitKey(u);if(!key)return null;if(entries.has(key))return entries.get(key);if(jobs.has(key))return jobs.get(key);
  if(catalogState!=='ready'){await catalogue();if(catalogState!=='ready')return null}
  const d=descriptors.get(key);if(!d)return null;
  if(statuses.get(key)?.failedAt&&Date.now()-statuses.get(key).failedAt<4000)return null;
  if(jobs.has(key))return jobs.get(key);
  const job=(async()=>{try{
   const c=await caches.open(cacheName(d));const manifestURL=packURL(d,'manifest.json',d.sha256);let b;try{b=await read(await c.match(manifestURL),d.sha256,d.manifestBytes)}catch{if(!navigator.onLine)throw Error('offline');b=await fetchExact(manifestURL,d.sha256,d.manifestBytes);await c.put(manifestURL,response(b,'application/json'))}
   const entry={...validate(d,JSON.parse(new TextDecoder().decode(b))),cache:c};let done=0;statuses.set(key,{state:'loading',done,total:d.fileCount});
   for(const f of entry.files.values()){const url=packURL(d,f.name,f.sha256);try{await read(await c.match(url),f.sha256,f.bytes)}catch{if(!navigator.onLine)throw Error('offline');let b=await fetchExact(url,f.sha256,f.bytes);await c.put(url,response(b,f.mime))}statuses.set(key,{state:'loading',done:++done,total:d.fileCount})}
   await c.put(packURL(d,'__complete__'),new Response(JSON.stringify({sha256:d.sha256,fileCount:d.fileCount}),{headers:{'Content-Type':'application/json'}}));
   entries.set(key,entry);if(audio&&sound)warmAudio(entry);statuses.set(key,{state:'ready',done,total:d.fileCount,bytes:d.payloadBytes,hash:d.sha256});return entry;
  }catch(e){statuses.set(key,{state:navigator.onLine?'error':'offline',failedAt:Date.now(),message:String(e.message||e)});return null}finally{jobs.delete(key)}})();jobs.set(key,job);return job
 }
 async function bytes(entry,file){const f=entry.files.get(file);if(!f)throw Error('unknown');return read(await entry.cache.match(packURL(entry.descriptor,f.name,f.sha256)),f.sha256,f.bytes)}
 async function loadImage(entry,page){
  const id=entry.descriptor.sha256+':'+page.file;if(images.has(id))return images.get(id).im;if(imageJobs.has(id))return imageJobs.get(id);
  const job=(async()=>{try{const im=await createImageBitmap(new Blob([await bytes(entry,page.file)],{type:'image/webp'}));if(im.width!==1024||im.height!==page.rows*256){im.close();throw Error('dimensions')}
    images.set(id,{im,tick:++tick});while(images.size>24){let [old,v]=[...images].sort((a,b)=>a[1].tick-b[1].tick)[0];images.delete(old);v.im.close()}return im
  }catch{return null}finally{imageJobs.delete(id)}})();imageJobs.set(id,job);return job;
 }
 async function preload(u,roles){const e=await ensure(u);if(!e)return false;await Promise.all(roles.flatMap(r=>{const seq=E.vectorPackRole(e.manifest.vector,r);return seq?e.pages.filter(p=>seq.some(i=>i>=p.start&&i<p.start+p.rows*4)).map(p=>loadImage(e,p)):[]}));return true}
 function frame(u,role,t,progress=null){const k=unitKey(u);if(!k)return null;const e=entries.get(k);if(!e){if(!jobs.has(k))ensure(k);return null}const v=e.manifest.vector,seq=E.vectorPackRole(v,role);if(!seq)return null;
  const loop=progress===null;let i=loop?Math.floor(t*(v.fpsByRole?.[role]||v.fps||8)):Math.floor(Math.max(0,Math.min(.999999,progress))*seq.length);
  if(loop&&role==='death')i=seq.length-1;else if(loop&&role==='guard'&&Number.isInteger(v.timing?.guard?.holdSlot))i=v.timing.guard.holdSlot;else if(loop&&v.pingPongRoles?.includes(role)){const period=seq.length*2-2;i=((i%period)+period)%period;i=i>=seq.length?period-i:i}else if(loop)i=((i%seq.length)+seq.length)%seq.length;
  const slot=seq[Math.max(0,Math.min(seq.length-1,i))],page=e.pages.find(p=>slot>=p.start&&slot<p.start+p.rows*4);if(!page)return null;
  const id=e.descriptor.sha256+':'+page.file,cached=images.get(id);if(!cached){loadImage(e,page);return null}cached.tick=++tick;const local=slot-page.start;
  return{im:cached.im,sx:local%4*256,sy:Math.floor(local/4)*256,slot,role,key:k,file:page.file};
 }
 function draw(ctx,f,x,y,D,face=1,alpha=1){if(!f)return false;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.globalAlpha=alpha;ctx.drawImage(f.im,f.sx,f.sy,256,256,-D/2,-D*212/256,D,D);ctx.restore();const id=f.key+':'+f.role+':'+face;draws.set(id,(draws.get(id)||0)+1);return true}
 function bufferFor(e,kind,v){const id=e.descriptor.sha256+':'+kind;let b=audioBuffers.get(id);if(b)return Promise.resolve(b);let job=audioJobs.get(id);if(!job){job=bytes(e,v.file).then(x=>audio.decodeAudioData(x)).then(x=>{audioBuffers.set(id,x);while(audioBuffers.size>80)audioBuffers.delete(audioBuffers.keys().next().value);return x}).finally(()=>audioJobs.delete(id));audioJobs.set(id,job)}return job}
 function warmAudio(e){if(!audio||!sound)return;for(const [kind,v] of Object.entries(e.manifest.sounds))if(/(Overhead|Lunge|Shot|Throw|Guard|Step|Effort|MeleeImpact|ArrowImpact|BoltImpact|Dodge|Duck|Parry|Hurt|Fall|Heal|Cleanse|Bless|Ward|Focus|Haste|Curse|Frailty)$/.test(kind))bufferFor(e,kind,v).catch(()=>{})}
 function unlock(){if(!sound)return;try{if(!audio){audio=new AudioContext();for(const e of entries.values())warmAudio(e)}if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
 function setSound(x){sound=!!x;try{localStorage.setItem('normis.outpost.classSound',sound?'on':'off')}catch{}if(sound)unlock();return sound}
 async function cue(u,suffix){const k=unitKey(u);if(!k||!sound||!audio)return false;const e=entries.get(k);if(!e)return false;const pair=Object.entries(e.manifest.sounds).find(([name])=>name.endsWith(suffix))||(suffix==='BoltImpact'?Object.entries(e.manifest.sounds).find(([name])=>name.endsWith('ArrowImpact')):null);if(!pair)return false;const [kind,v]=pair,start=performance.now();
  try{const b=await bufferFor(e,kind,v);if(!sound||audio.state!=='running'||performance.now()-start>450)return false;const src=audio.createBufferSource(),gain=audio.createGain();src.buffer=b;gain.gain.value=v.gain*.72;src.connect(gain);gain.connect(audio.destination);src.start();played.push({key:k,kind,played:true});if(played.length>100)played.shift();return true
  }catch{return false}
 }
 function status(u){const k=typeof u==='string'?u:unitKey(u);if(!k)return'';const d=descriptors.get(k),s=statuses.get(k);if(!d)return'';return s?.state==='ready'?'Авторский облик · офлайн':s?.state==='loading'?'Облик загружается '+s.done+'/'+s.total:'Авторский облик · загрузка при сети'}
 window.addEventListener('online',()=>{lastCatalogTry=0;catalogue()});document.addEventListener('pointerdown',unlock,{passive:true});
 catalogue();
 return{ensure,preload,frame,draw,cue,status,setSound,sound:()=>sound,qa:()=>({catalogState,catalogHash:CATALOG_SHA,descriptors:descriptors.size,statuses:Object.fromEntries(statuses),played:played.slice(),draws:Object.fromEntries(draws),decoded:images.size,audioState:audio?.state||'locked',audioBuffers:audioBuffers.size,sound})}
}
