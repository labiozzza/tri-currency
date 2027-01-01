import './sfx.js?v=20261228-native-sfx-hidden';
import {items,levels,KEY,hydrate,find,complete} from './model.js?v=20261228-native-sfx-hidden';
const el=id=>document.getElementById(id);
let stored=null;try{stored=localStorage.getItem(KEY)}catch{}
let state=hydrate(stored), scale=1,x=0,y=0, drag=null,hinted=null,hintTimer=0, audio,catTimer=0;
const art=el('art'),scene=el('scene'),objects=el('objects'),targetList=el('targets'),picker=el('picker');

// Safari <16 lacks container-relative units: measure the real game slot.
if(!window.CSS||!CSS.supports('width','1cqw')){
 const slot=document.querySelector('.play-area'),surface=document.querySelector('#scene');
 const fitLegacy=()=>{const w=slot.clientWidth,h=slot.clientHeight;if(!w||!h)return;const width=Math.floor(Math.min(w,h*1,Infinity));if(width<1)return;surface.style.width=width+'px';surface.style.height=(width/1)+'px';};
 if(typeof ResizeObserver==='function')new ResizeObserver(fitLegacy).observe(slot);
 window.addEventListener('resize',fitLegacy);window.addEventListener('orientationchange',fitLegacy);window.addEventListener('pageshow',fitLegacy);
 window.visualViewport?.addEventListener('resize',fitLegacy);fitLegacy();
}

// A missing/evicted image must not leave the player tapping invisible targets.
const bg=el('background'),imageNotice=document.createElement('button');
imageNotice.type='button';imageNotice.setAttribute('aria-live','polite');imageNotice.className='image-retry';imageNotice.hidden=true;imageNotice.textContent='Картинка не загрузилась · повторить';scene.append(imageNotice);
function setImageFailed(value){scene.classList.remove('is-loading');if(!value){scene.classList.remove('scene-ready');requestAnimationFrame(()=>scene.classList.add('scene-ready'))}imageNotice.hidden=!value;imageNotice.disabled=false;imageNotice.textContent='Картинка не загрузилась · повторить';scene.classList.toggle('image-failed',value);}
function startImage(){scene.classList.remove('scene-ready');scene.classList.add('is-loading');imageNotice.hidden=false;imageNotice.disabled=true;imageNotice.textContent='Загружается картинка…';scene.classList.add('image-failed');bg.src=levels[state.level].art;if(bg.complete&&bg.naturalWidth)setImageFailed(false);}
bg.addEventListener('load',()=>setImageFailed(false));
bg.addEventListener('error',()=>setImageFailed(true));
imageNotice.onclick=()=>{if(navigator.onLine){try{navigator.serviceWorker?.controller?.postMessage({type:'OFFLINE_REPAIR'})}catch{};setTimeout(()=>{if(!imageNotice.hidden){bg.removeAttribute('src');startImage()}},1100)}else{imageNotice.textContent='Нет картинки в кэше. Подключись к интернету и повтори.'}};
window.addEventListener('online',()=>{if(!imageNotice.hidden)imageNotice.click()});
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
const huntSfx=window.GameSFX.create(['found','complete','hint'],{enabled:()=>!state.muted&&!document.hidden,volume:.72});
function ping(done=false){if(state.muted)return;huntSfx.unlock();huntSfx.play(done?'complete':'found')}
function clearHint(){clearTimeout(hintTimer);if(hinted!==null)objects.querySelector('[data-id="'+hinted+'"]')?.classList.remove('hinted');hinted=null}
function clamp(){const max=scene.clientWidth*(scale-1)/2;x=Math.max(-max,Math.min(max,x));y=Math.max(-max,Math.min(max,y));art.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';el('reset-view').textContent=Number(scale.toFixed(1))+'×';el('zoom-out').disabled=scale<=1;el('zoom-in').disabled=scale>=3}
function zoom(k){scale=Math.max(1,Math.min(3,k));clamp()}
function resetView(){scale=1;x=0;y=0;clamp()}
function update(){const current=levels[state.level],found=state.found[state.level];el('progress').textContent=found.length+' / '+current.targets.length;for(const n of objects.children)n.classList.toggle('found',found.includes(+n.dataset.id));for(const n of targetList.children)n.classList.toggle('found',found.includes(+n.dataset.id));
 const left=current.targets.length-found.length;targetList.style.setProperty('--cols',Math.max(1,Math.min(9,Math.ceil(left/2))));el('hint').disabled=complete(state);el('mute').textContent=state.muted?'♪̸':'♪';el('mute').setAttribute('aria-pressed',String(state.muted));el('mute').setAttribute('aria-label',state.muted?'Включить звук':'Выключить звук')}
async function sharePlay(button,message){
 try{if(navigator.share){await navigator.share({title:'Игры Свята',text:message,url:location.href});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(message+' '+location.href);button.textContent='Скопировано';setTimeout(()=>button.textContent='Поделиться результатом',1800)}catch{button.textContent='Не удалось скопировать'}
}
function followOffer(game){
 const box=document.createElement('aside');box.className='follow-offer';
 const key='follow-dismissed-'+game;try{box.hidden=localStorage.getItem(key)==='1'}catch{}
 const a=document.createElement('a');a.href='https://www.instagram.com/bysviat/';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Ещё разработки и разборы · @bysviat';
 const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Скрыть предложение');x.onclick=()=>{box.hidden=true;try{localStorage.setItem(key,'1')}catch{}};
 box.append(a,x);return box;
}
function showComplete(){
 if(!el('complete').querySelector('.follow-offer'))el('complete').firstElementChild.append(followOffer('hidden-hunt'));
 
 const button=el('share-result')||document.createElement('button');button.id='share-result';button.type='button';button.className='quiet';button.textContent='Поделиться результатом';
 if(!button.parentNode)el('complete').firstElementChild.append(button);
 button.onclick=()=>sharePlay(button,'Ищи и найди · '+levels[state.level].title+' · '+state.found[state.level].length+' находок. Игры Свята.');
 el('summary').textContent=state.level===levels.length-1?'Все предметы в чайном саду найдены!':levels[state.level].title+' · все предметы найдены';el('next').textContent=state.level===levels.length-1?'Все уровни':'Следующий уровень →';el('complete').hidden=false}
function choose(id){if(scene.classList.contains('image-failed')||!bg.complete||!bg.naturalWidth||!find(state,id))return;
 const t=levels[state.level].targets.find(x=>x.id===id),thumb=targetList.querySelector('[data-id="'+id+'"]');
 thumb?.classList.add('just-found');
 if(t&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const fx=document.createElement('span');fx.className='find-spark';fx.setAttribute('aria-hidden','true');fx.style.left=t.x+'%';fx.style.top=t.y+'%';fx.style.width=(t.w||t.size)*1.25+'%';fx.style.height=(t.h||t.size)*1.25+'%';art.append(fx);setTimeout(()=>fx.remove(),750)}
 setTimeout(()=>thumb?.classList.remove('just-found'),440);
 save();if(hinted===id)clearHint();const done=complete(state);update();ping(done);catCelebrate();if(done)setTimeout(()=>{if(complete(state))showComplete()},320)}
function catCelebrate(){clearInterval(catTimer);const img=el('cat').querySelector('img');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;let frame=0;catTimer=setInterval(()=>{img.src='./assets/jump-'+frame+'.png';if(++frame===4){clearInterval(catTimer);img.src='./assets/idle-0.png'}},105)}
// Render a cropped preview of the actual artwork, never a separate icon.
// SVG viewBox coordinates are the same percentages as the invisible hit area.
function previewFor(art,t,label){
 const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image');
 const w=t.w||t.size,h=t.h||t.size;
 svg.setAttribute('viewBox',[t.x-w/2,t.y-h/2,w,h].join(' '));svg.setAttribute('role','img');svg.setAttribute('aria-label',label);
 image.setAttribute('href',art);image.setAttribute('width','100');image.setAttribute('height','100');
 svg.append(image);return svg;
}
function render(){clearGesture();clearHint();art.querySelectorAll('.find-spark').forEach(n=>n.remove());el('complete').hidden=true;const current=levels[state.level];el('number').textContent=state.level+1;el('title').textContent=current.title;startImage();el('background').alt=current.title;targetList.replaceChildren();objects.replaceChildren();targetList.style.setProperty('--cols',current.targets.length>9?Math.ceil(current.targets.length/2):current.targets.length);
 for(const t of current.targets){const label=t.label||items[t.id];const thumb=document.createElement('div');thumb.className='target';thumb.dataset.id=t.id;thumb.title=label;thumb.setAttribute('aria-label',label);thumb.append(previewFor(current.art,t,label));targetList.append(thumb);
 const button=document.createElement('button');button.className='object';button.dataset.id=t.id;button.style.left=t.x+'%';button.style.top=t.y+'%';button.style.width=(t.w||t.size)+'%';button.style.height=(t.h||t.size)+'%';button.setAttribute('aria-label','Предмет: '+label);button.addEventListener('click',e=>{if(!e.detail)choose(t.id)});objects.append(button)}
 resetView();update();el('prev').disabled=state.level===0;el('forward').disabled=state.level===levels.length-1;save();}
function loadLevel(l){state.level=Math.min(levels.length-1,Math.max(0,l));render();picker.close();if(complete(state))showComplete()}
let pickerPage=0;function drawPicker(){const list=el('level-list');list.replaceChildren();levels.forEach((l,i)=>{if(Math.floor(i/10)!==pickerPage)return;const card=document.createElement('button');card.className='level-card'+(state.level===i?' current':'');const image=document.createElement('img');image.src=l.art;image.alt='';const text=document.createElement('span');text.textContent=(i+1)+'. '+l.title;const status=document.createElement('small');status.textContent=complete(state,i)?'✓ Найдено всё':state.found[i].length+' / '+l.targets.length;text.append(status);card.append(image,text);card.onclick=()=>loadLevel(i);list.append(card)});for(const [i,btn] of ['page-1','page-2'].entries())el(btn).setAttribute('aria-pressed',String(i===pickerPage));list.scrollTop=0;}function openPicker(){pickerPage=Math.floor(state.level/10);drawPicker();picker.showModal()}el('page-1').onclick=()=>{pickerPage=0;drawPicker()};el('page-2').onclick=()=>{pickerPage=1;drawPicker()};
el('levels').onclick=openPicker;el('close-picker').onclick=()=>picker.close();el('mute').onclick=()=>{state.muted=!state.muted;if(state.muted)huntSfx.mute();else huntSfx.unmute();save();update()};el('zoom-out').onclick=()=>zoom(scale-.5);el('zoom-in').onclick=()=>zoom(scale+.5);el('reset-view').onclick=resetView;el('prev').onclick=()=>loadLevel(state.level-1);el('forward').onclick=()=>loadLevel(state.level+1);el('next').onclick=()=>{if(state.level===levels.length-1){el('complete').hidden=true;openPicker()}else loadLevel(state.level+1)};el('review').onclick=()=>el('complete').hidden=true;el('replay').onclick=()=>{state.found[state.level]=[];save();render()};
el('hint').onclick=()=>{if(scene.classList.contains('image-failed'))return;clearHint();const t=levels[state.level].targets.find(t=>!state.found[state.level].includes(t.id));if(!t)return;huntSfx.unlock();huntSfx.play('hint');hinted=t.id;if(scale>1){x=scene.clientWidth*(.5-t.x/100)*scale;y=scene.clientHeight*(.5-t.y/100)*scale;clamp()}objects.querySelector('[data-id="'+t.id+'"]').classList.add('hinted');hintTimer=setTimeout(clearHint,2500)};
// Suppress page zoom without interfering with ordinary keys or picker scrolling.
window.addEventListener('keydown', e => {
  const editable = e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  if (!editable && (e.ctrlKey || e.metaKey) && ['+', '=', '-', '0'].includes(e.key)) e.preventDefault();
}, { capture:true });
// Translate modifier-wheel/trackpad zoom to illustration zoom only. Never
// magnify the page, even when the pointer is over the header or item list.
window.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  if (!scene.contains(e.target) || e.target.closest('.complete') || picker.open || !e.deltaY) return;
  const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scene.clientHeight : 1);
  zoom(scale * Math.exp(-Math.max(-500, Math.min(500, pixels)) * .002));
}, { capture:true, passive:false });
// Artwork is the only visible source of the objects. Invisible rectangular
// targets share the transformed image coordinate system, including pan and zoom.
function hitAt(clientX,clientY){
 const rect=art.getBoundingClientRect(),px=(clientX-rect.left)/rect.width*100,py=(clientY-rect.top)/rect.height*100;
 const found=state.found[state.level];
 const options=levels[state.level].targets.filter(t=>!found.includes(t.id)&&Math.abs(px-t.x)<=Math.max((t.w||t.size)/2,7/rect.width*100)&&Math.abs(py-t.y)<=Math.max((t.h||t.size)/2,7/rect.height*100));
 const distance=t=>((px-t.x)/(t.w||t.size))**2+((py-t.y)/(t.h||t.size))**2;
 return options.sort((a,b)=>distance(a)-distance(b))[0]?.id;
}
const pointers=new Map();let pinch=null;
function clearGesture(){const ids=[...pointers.keys()];pointers.clear();drag=null;pinch=null;for(const id of ids){try{if(scene.hasPointerCapture(id))scene.releasePointerCapture(id)}catch{}}}
document.addEventListener('visibilitychange',()=>{clearGesture();if(document.hidden)huntSfx.stopAll()});for(const event of ['pagehide','pageshow','blur'])window.addEventListener(event,()=>{clearGesture();if(event!=='pageshow')huntSfx.stopAll()});for(const event of ['freeze','resume'])document.addEventListener(event,clearGesture);
scene.addEventListener('pointerdown',e=>{if(e.target.closest('.complete,.image-retry')||scene.classList.contains('image-failed'))return;scene.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=pointers.values();pinch={d:Math.hypot(a.x-b.x,a.y-b.y),scale};drag=null;return}if(pointers.size===1)drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x,y,target:hitAt(e.clientX,e.clientY),moved:false};});
scene.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&pointers.size===2){const [a,b]=pointers.values();zoom(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.d));return}if(drag?.id!==e.pointerId)return;let dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(Math.hypot(dx,dy)>7)drag.moved=true;if(drag.moved&&scale>1){x=drag.x+dx;y=drag.y+dy;clamp()}});
function release(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pinch&&drag?.id===e.pointerId&&!drag.moved&&drag.target!==undefined&&e.type==='pointerup')choose(+drag.target);drag=null;if(!pointers.size)pinch=null}
scene.addEventListener('pointerup',release);scene.addEventListener('pointercancel',release);scene.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))release(e)});window.addEventListener('resize',clamp);
render();if(complete(state))showComplete();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
