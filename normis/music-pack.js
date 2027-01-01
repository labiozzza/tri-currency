/* Original Sound recordings 06–11. Optional verified package, no network until opt-in. */
export const PACK_SPEC={"sha":"dbe38ceeca30271a09d609d2dc638f251d0635d31b485f76dfe65376e78a3951","manifestBytes":1538,"schema":1,"id":"music-campaign-06-11","tracks":[{"kind":"musicMapHills","file":"normis_music_06_map_hills.wav","title":"За зелёными холмами","context":"map","bytes":10240044,"sha":"b96c1b7e68c49cd6e88de9923c162e5865a05bef7e8b17e86027aae59e58624f","end":53.333333333333336,"gain":1},{"kind":"musicTavernFox","file":"normis_music_07_tavern_fox.wav","title":"У медной лисицы","context":"tavern","bytes":8861584,"sha":"678a6f01496b6e907a932c61a7ba906b4130d22672c12ef2b3e915f1d7fcb509","end":46.15385416666667,"gain":1},{"kind":"musicCastleOath","file":"normis_music_08_castle_oath.wav","title":"Зал клятв","context":"city","bytes":9216044,"sha":"f1822113d85bdc512561280756b61a2de0f438a07b5a8cde5f42ba3bdfd64522","end":48.0,"gain":1},{"kind":"musicScoutReeds","file":"normis_music_09_scout_reeds.wav","title":"Шорох в камышах","context":"map-choice","bytes":8192044,"sha":"a5ee3ba968b1d218d978b0d93c651247203b691541da8154468805e879ec0919","end":42.666666666666664,"gain":1},{"kind":"musicBattleFlank","file":"normis_music_10_battle_flank.wav","title":"Прорыв на фланге","context":"battle","bytes":9830444,"sha":"31fa5c0f801e2355446bbc13db7b69a685ca0b944198e1ed361d8557950cea13","end":51.2,"gain":1},{"kind":"musicVictoryBanners","file":"normis_music_11_victory_banners.wav","title":"Знамёна на рассвете","context":"victory","bytes":9216044,"sha":"949e7f2ed589439b79145be889ae04c94e15914fab2467e2718cf9abd9685890","end":48.0,"gain":1}],"payloadBytes":55556204};
export const MUSIC_TRACKS=Object.freeze(Object.fromEntries(PACK_SPEC.tracks.map(t=>[t.kind,Object.freeze(t)])));
const ROOT=new URL('./',import.meta.url), MANIFEST_URL=new URL('packs/'+PACK_SPEC.sha+'/manifest.json',ROOT).href;
const META='normis-music-pack:'+ROOT.href+PACK_SPEC.sha+':receipt', MARKER=new URL('packs/'+PACK_SPEC.sha+'/installed',ROOT).href;
const PREFIX='normis-music-pack:'+ROOT.href+PACK_SPEC.sha+':data:';
const trackURL=kind=>new URL('packs/'+PACK_SPEC.sha+'/'+MUSIC_TRACKS[kind].file,ROOT).href;
const supported=()=>typeof caches!=='undefined'&&!!globalThis.crypto?.subtle;
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function digest(bytes){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))}
async function verify(bytes,len,sha){if(bytes.byteLength!==len||await digest(bytes)!==sha)throw Error('Контрольная сумма SHA-256 не совпала');return bytes}
async function fetchVerified(url,len,sha,signal){const u=new URL(url);u.searchParams.set('asset',sha);const r=await fetch(u.href,{cache:'reload',credentials:'same-origin',signal});if(!r.ok)throw Error('HTTP '+r.status);return verify(await r.arrayBuffer(),len,sha)}
async function receipt(){if(!(await caches.keys()).includes(META))return null;const r=await(await caches.open(META)).match(MARKER);if(!r)return null;try{const value=await r.json();return value.sha===PACK_SPEC.sha&&typeof value.cache==='string'&&value.cache.startsWith(PREFIX)?value.cache:null}catch{return null}}
export function createMusicPack(){
 let installed=false,key=null,checking=null,controller=null,broken=null,error='',loaded=0;const listeners=new Set();
 const status=()=>({supported:supported(),installed,loading:!!controller,loaded,total:PACK_SPEC.payloadBytes,error,sha:PACK_SPEC.sha,manifestBytes:PACK_SPEC.manifestBytes});
 function emit(){for(const fn of listeners){try{fn(status())}catch{}}}
 async function check(){
  if(checking)return checking;
  checking=(async()=>{if(!supported()){installed=false;emit();return false}
   try{const k=await receipt();key=k;installed=false;
    if(k&&k!==broken&&(await caches.keys()).includes(k)){const c=await caches.open(k),r=await c.match(MANIFEST_URL);
     if(r){await verify(await r.arrayBuffer(),PACK_SPEC.manifestBytes,PACK_SPEC.sha);installed=(await Promise.all(PACK_SPEC.tracks.map(t=>c.match(trackURL(t.kind))))).every(Boolean)}}
   }catch{installed=false;error='Пакет нуждается в повторной загрузке'}
   emit();return installed;
  })().finally(()=>{checking=null});return checking
 }
 async function install(){
  if(!supported()||controller)return false;
  if(await check())return true;if(controller)return false;
  const ctrl=new AbortController();controller=ctrl;error='';loaded=0;emit();
  const candidate=PREFIX+hex(crypto.getRandomValues(new Uint8Array(12)));let committed=false;
  try{const cache=await caches.open(candidate);
   const manifest=await fetchVerified(MANIFEST_URL,PACK_SPEC.manifestBytes,PACK_SPEC.sha,ctrl.signal);
   await cache.put(MANIFEST_URL,new Response(manifest,{headers:{'Content-Type':'application/json'}}));
   for(const t of PACK_SPEC.tracks){
    if(ctrl.signal.aborted)throw Error('Загрузка отменена');
    const bytes=await fetchVerified(trackURL(t.kind),t.bytes,t.sha,ctrl.signal);
    if(ctrl.signal.aborted)throw Error('Загрузка отменена');
    await cache.put(trackURL(t.kind),new Response(bytes,{headers:{'Content-Type':'audio/wav'}}));loaded+=t.bytes;emit()
   }
   if(ctrl.signal.aborted)throw Error('Загрузка отменена');
   const previous=await receipt(),meta=await caches.open(META);
   await meta.put(MARKER,new Response(JSON.stringify({sha:PACK_SPEC.sha,cache:candidate}),{headers:{'Content-Type':'application/json'}}));
   committed=true;key=candidate;broken=null;installed=true;
   if(previous&&previous!==candidate&&previous.startsWith(PREFIX))await caches.delete(previous).catch(()=>{});
   return true
  }catch(e){error=ctrl.signal.aborted?'Загрузка отменена':'Пакет не установлен: '+(e.message||String(e));return false}
  finally{if(!committed)await caches.delete(candidate).catch(()=>{});controller=null;emit()}
 }
 async function read(kind){if(!MUSIC_TRACKS[kind])throw Error('Неизвестная тема');if(!installed||!key)throw Error('Пакет не скачан');
  try{const cache=await caches.open(key),r=await cache.match(trackURL(kind));if(!r)throw Error('Файл отсутствует');return await verify(await r.arrayBuffer(),MUSIC_TRACKS[kind].bytes,MUSIC_TRACKS[kind].sha)}
  catch(e){broken=key;installed=false;error='Запись повреждена, скачайте пакет снова';emit();throw e}
 }
 return {status,check,install,read,cancel:()=>controller?.abort(),subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}}
}
const descriptors=[['Карта','За зелёными холмами'],['Таверна','У медной лисицы'],['Замок','Зал клятв'],['Карта (выбор игрока)','Шорох в камышах'],['Бой','Прорыв на фланге'],['Победа','Знамёна на рассвете']];
export function mountMusicPackPanel(host,pack,getSettings,onChange){
 function render(){
  const st=pack.status(),s=getSettings()||{}, mb=(n)=>(n/1e6).toFixed(1);
  host.innerHTML='<b>Музыка кампании · 6 оригинальных тем</b><p class="hint">Дополнительный пакет '+mb(st.total+st.manifestBytes)+' МБ; без скачивания новые файлы не загружаются. '+(st.installed?'✓ Офлайн, SHA-256 проверен.':st.loading?'Проверено '+mb(st.loaded)+' / '+mb(st.total)+' МБ.':'Не скачан.')+'</p>'+descriptors.map(([place,title])=>'<div class="campaign-music-track"><small>'+place+'</small> · '+title+'</div>').join('')+
   (st.supported?(!st.installed?'<button type="button" data-music-pack-action>'+ (st.loading?'Отменить загрузку':'↓ Скачать 6 тем · '+mb(st.total+st.manifestBytes)+' МБ')+'</button>':''):'<small>Проверяемый офлайн-кэш недоступен в этом браузере.</small>')+
   '<label class="campaign-music-choice">Карта <select data-music-map-choice '+(!st.installed?'disabled':'')+'><option value="musicMapHills">За зелёными холмами</option><option value="musicScoutReeds">Шорох в камышах</option></select></label>'+
   '<label class="campaign-music-choice">Бой <select data-music-battle-choice '+(!st.installed?'disabled':'')+'><option value="auto">Чередование всех скачанных</option><option value="musicBattleFlank">Прорыв на фланге</option></select></label><p class="hint" data-music-pack-error></p>';
  host.querySelector('[data-music-pack-error]').textContent=st.error||'';
  const map=host.querySelector('[data-music-map-choice]'),battle=host.querySelector('[data-music-battle-choice]');
  map.value=s.mapMusicChoice==='musicScoutReeds'?'musicScoutReeds':'musicMapHills';battle.value=s.battleMusicChoice==='musicBattleFlank'?'musicBattleFlank':'auto';
  map.onchange=()=>{if(st.installed){getSettings().mapMusicChoice=map.value;onChange();render()}};
  battle.onchange=()=>{if(st.installed){getSettings().battleMusicChoice=battle.value;onChange();render()}};
  const btn=host.querySelector('[data-music-pack-action]');if(btn)btn.onclick=()=>{if(pack.status().loading)pack.cancel();else pack.install()};
 }
 pack.subscribe(render);render();return render
}
// Dedicated campaign document audio. Navigation ends its source, leaving the
// tactical document's independent effects bus and music engine unchanged.
export function createCampaignPlayer(pack,getSettings){
 let scene='map',audio=null,gain=null,active=null,pending=null,serial=0,record=null,failed=new Set();
 const volume=()=>Math.max(0,Math.min(1,Number(getSettings()?.musicVolume??.65)));
 const track=()=>{if(!pack.status().installed)return 'music';const k=scene==='tavern'?'musicTavernFox':scene==='city'?'musicCastleOath':getSettings()?.mapMusicChoice==='musicScoutReeds'?'musicScoutReeds':'musicMapHills';return failed.has(k)?'music':k};
 const stop=()=>{serial++;pending=null;if(active){const a=active;active=null;try{a.src.stop()}catch{}}};
 async function sync(){const k=track();if(!audio||audio.state!=='running'||document.hidden||getSettings()?.music===false||volume()<=0){stop();return}
  gain.gain.value=volume();if(active?.kind===k||pending===k)return;
  stop();const token=serial;pending=k;
  try{let buf=record?.kind===k&&record.buf;
   if(!buf){const bytes=k==='music'?await(await fetch(new URL('assets/sfx/normis_music_01_medieval_tactics.mp3',ROOT))).arrayBuffer():await pack.read(k);buf=await audio.decodeAudioData(bytes)}
   if(serial!==token||document.hidden||getSettings()?.music===false||volume()<=0||track()!==k)return;
   record={kind:k,buf};const src=audio.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=0;src.loopEnd=Math.min(buf.duration,MUSIC_TRACKS[k]?.end??57.25);src.connect(gain);active={kind:k,src};src.onended=()=>{if(active?.src===src)active=null};src.start(0)
  }catch{failed.add(k);if(k!=='music')queueMicrotask(sync)}
  finally{if(serial===token)pending=null}
 }
 const unlock=()=>{if(getSettings()?.music===false||volume()<=0)return;try{if(!audio){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=new C();gain=audio.createGain();gain.gain.value=volume();gain.connect(audio.destination)}if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().then(sync).catch(()=>{});else sync()}catch{}};
 const setScene=next=>{if(next!==scene){scene=next;sync()}};
 window.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('keydown',unlock);window.addEventListener('pagehide',()=>{stop();audio?.suspend().catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(audio&&getSettings()?.music!==false){audio.resume().then(sync).catch(()=>{})}});
 pack.subscribe(s=>{if(s.installed)failed.clear();sync()});
 return {setScene,unlock,sync,stop,status:()=>({scene,selected:track(),playing:!!active,track:active?.kind??null,pending,volume:volume(),context:audio?.state??null})}
}
