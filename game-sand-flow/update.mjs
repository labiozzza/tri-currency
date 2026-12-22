const $=id=>document.getElementById(id),base=new URL('./',location.href);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const validHex=s=>typeof s==='string'&&/^[\da-f]{64}$/.test(s);
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
const versioned=new Set(['app.js','style.css','motion.js','photo.js']);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
$('where').textContent=standalone?'Проверяем установленную игру в этом окне. Удалять приложение или данные не нужно.'
 :'Проверяем игру в этом браузере. Игра с иконки «Домой» может хранить данные отдельно. Если в ней есть «Проверить обновление», открой эту кнопку внутри игры. Не удаляй иконку и данные Safari.';
let working=false;
function status(title,details,value=null){
 $('status').textContent=title;$('details').textContent=details;
 if(value===null)$('progress').removeAttribute('value');else $('progress').value=value;
}
function readWorker(worker){return new Promise(resolve=>{
 if(!worker)return resolve(null);
 const ch=new MessageChannel(),finish=d=>{clearTimeout(timer);ch.port1.close();resolve(d)};
 const timer=setTimeout(()=>finish(null),650);ch.port1.onmessage=e=>finish(e.data);
 try{worker.postMessage({type:'SAND_VERSION'},[ch.port2])}catch{finish(null)}
})}
async function latest(){
 const u=new URL('update-release.json',base);u.searchParams.set('check',String(Date.now()));
 const t=new AbortController(),timer=setTimeout(()=>t.abort(),12000);
 try{
  const r=await fetch(u,{cache:'no-store',signal:t.signal});
  if(!r.ok||r.redirected)throw Error('Сервер не ответил на проверку.');
  const d=await r.json();
  if(!/^sand-detail-[1-9]\d*$/.test(d.id)||d.cache!=='sand-flow-pwa-v'+d.id.slice('sand-detail-'.length)||
    !Number.isInteger(d.files)||d.files<10||d.files>300||!validHex(d.sha256))throw Error('Ответ сервера не подтверждает версию игры.');
  return d;
 }finally{clearTimeout(timer)}
}
async function verify(d,controller){
 if(controller?.state!=='activated')return false;
 const reply=await readWorker(controller);
 if(reply?.id!==d.id||reply?.cache!==d.cache||!(await caches.keys()).includes(d.cache))return false;
 const c=await caches.open(d.cache),proof=await c.match(new URL('_verified-offline',base));
 if(!proof)return false;
 const raw=await proof.json(),items=Object.entries(raw.hashes??{});
 if(raw.id!==d.id||items.length!==d.files||await hash(new TextEncoder().encode(JSON.stringify(raw.hashes)))!==d.sha256)return false;
 const exact=await Promise.all(items.map(async ([path,expected])=>{
  const u=new URL(path,base);
  if(!u.href.startsWith(base.href)||!validHex(expected))return false;
  if(versioned.has(path))u.searchParams.set('v',d.id);
  const match=await c.match(u);
  return !!match&&(await hash(await match.arrayBuffer()))===expected;
 }));
 return exact.every(Boolean)&&navigator.serviceWorker.controller===controller&&controller.state==='activated';
}
async function update(){
 if(working)return;working=true;$('open').hidden=true;$('back').hidden=false;$('retry').hidden=true;
 try{
  if(!window.isSecureContext||!('serviceWorker'in navigator)||!('caches'in window))throw Error('Открой эту страницу в Safari или Chrome с интернетом.');
  status('Проверяем обновление…','Игра и сохранения останутся на устройстве.');
  const release=await latest(),register=()=>navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href,updateViaCache:'none'});
  const reg=await register();
  let n=0,last=0;
  while(n++<75){
   if(await verify(release,navigator.serviceWorker.controller)){
    status('✓ Версия '+release.id.split('-').at(-1)+' проверена',release.files+' игровых файлов проверены. Сохранения не меняли.',100);
    $('open').hidden=false;$('back').hidden=true;return;
   }
   status('Ждём подтверждение новой версии…','Не закрывай страницу. Старую версию и сохранения не удаляем.');
   if(!reg.installing&&Date.now()-last>10500){last=Date.now();void reg.update().catch(()=>{});}
   await sleep(850);
  }
  throw Error('Проверка заняла слишком долго. Оставь интернет включённым и повтори. Сохранения на месте.');
 }catch(e){status('Обновление пока не проверено',e.name==='AbortError'?'Нет ответа с сервера. Повтори при стабильном интернете.':e.message);$('retry').hidden=false;}
 finally{working=false;}
}
$('retry').onclick=update;update();
