const $=id=>document.getElementById(id),root=new URL('./',location.href),prefix='fairy-kingdom:'+root.pathname;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));let working=false;
function status(text,detail='',value=null){$('status').textContent=text;$('details').textContent=detail;if(value==null)$('progress').removeAttribute('value');else $('progress').value=Math.max(0,Math.min(100,value));}
function workerVersion(worker){return new Promise(resolve=>{if(!worker)return resolve(null);const ch=new MessageChannel();const timer=setTimeout(()=>{ch.port1.close();resolve(null)},550);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data?.version??null);};try{worker.postMessage({type:'FAIRY_VERSION'},[ch.port2]);}catch{clearTimeout(timer);resolve(null);}})}
async function latest(){const u=new URL('update-release.json',root);u.searchParams.set('check',String(Date.now()));const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('Нет ответа от сервера');const d=await r.json();if(!/^[a-f0-9]{16}$/.test(d.id)||!Number.isInteger(d.files)||d.files<10||d.files>10000)throw Error('Некорректная версия');return d;}
async function cacheStatus(d){const key=prefix+d.id+':'+d.id,names=await caches.keys();if(!names.includes(key))return {count:0,complete:false};const c=await caches.open(key),count=(await c.keys()).length,manifest=await c.match(new URL('precache.json',root).href);let complete=false;if(manifest){try{const m=await manifest.json();complete=m.id===d.id&&m.files?.length===d.files&&count>=d.files+1&&!!(await c.match(root.href));}catch{}}return {count,complete};}
async function finishIfReady(release){const [cached,version]=await Promise.all([cacheStatus(release),workerVersion(navigator.serviceWorker.controller)]);if(cached.complete&&version===release.id&&navigator.serviceWorker.controller?.state==='activated'){
 status('✓ Новая версия установлена','Версия: '+release.id+' · все '+release.files+' игровых файлов проверены. Сохранения не изменялись.',100);$('open').hidden=false;$('back').hidden=true;$('retry').hidden=true;return true;}
 status('Загружаем и проверяем игру…',cached.count?Math.min(release.files,cached.count)+' / '+release.files+' файлов. Не закрывай страницу.':'Подключаемся к обновлению. Старая версия остаётся доступной.',cached.count?100*cached.count/(release.files+1):null);return false;}
async function update(){if(working)return;working=true;$('retry').hidden=true;$('open').hidden=true;$('back').hidden=false;try{
 if(!window.isSecureContext||!('serviceWorker'in navigator)||!('caches'in window))throw Error('Открой ссылку в обычном Safari с интернетом.');
 status('Проверяем новую версию…','Не удаляем приложение или сохранения.');
 const release=await latest();if(await finishIfReady(release))return;
 // Same scope and script, no unregister/reset. Old worker remains usable if a new, hash-verified install fails.
 const reg=await navigator.serviceWorker.register(new URL('sw.js',root).href,{scope:root.href,updateViaCache:'none'});
 let lastUpdate=0;for(let step=0;step<165;step++){
  if(await finishIfReady(release))return;
  if(Date.now()-lastUpdate>16000&&!reg.installing){lastUpdate=Date.now();await reg.update().catch(()=>null);}
  await sleep(850);
 }
 throw Error('Обновление пока не завершилось. Старая версия и прогресс сохранены. Оставь интернет включённым и повтори проверку.');
 }catch(e){status('Пока не удалось обновить',e.message||'Повтори проверку при стабильном интернете.');$('retry').hidden=false;}finally{working=false;}}
$('retry').onclick=update;update();
