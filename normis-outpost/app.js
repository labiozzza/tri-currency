import {MAP,TYPES,RESOURCE_KEYS,footprint,key,coords,occupied,validatePlacement,place,newState,loadState,advance,storageCapacity,phaseLabel,MOVEMENT_PHASES,RESOURCE_NODES,RESOURCE_NAMES,PHASE_SECONDS,setAssignment} from './core.js';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d'),SAVE='normis.outpost.m1.v1';
let state=newState(),storageOK=true;
try{const raw=localStorage.getItem(SAVE),saved=loadState(raw);if(saved)state=saved;else if(raw){localStorage.setItem(SAVE+'.corrupt-backup',raw);state.events.unshift('Предыдущее сохранение повреждено; резервная копия оставлена.');}}
catch{storageOK=false}
let active=null,rotation=0,selected=null,hover=null,showGrid=true;let mapTransform={scale:1,dx:0,dy:0};const RAD=54,SQUASH=.54,OX=500,OY=371,W=1000,H=680;
const sorted=MAP.slice().sort((a,b)=>a.r+a.q/2-b.r-b.q/2||a.q-b.q);
const imgNames=['hall','depot','sawmill','spruce','oak','stump','logs','construction','tools','rocks','grass','food','metal','ore','peasant','peasant-walk','peasant-work','peasant-portrait','farm','metalmine','oremine','harvest','metalnode','orenode'];
const art={};let assetFail=0;
await Promise.all(imgNames.map(n=>new Promise(resolve=>{const img=new Image();img.onload=()=>{art[n]=img;resolve()};img.onerror=()=>{assetFail++;resolve()};img.src='assets/'+n+'.webp'})));
if(assetFail){$('mapHint').textContent='Не удалось загрузить часть игровых ресурсов. Обновите страницу.'}
function point(q,r){return [OX+RAD*1.5*q,OY+RAD*Math.sqrt(3)*(r+q/2)*SQUASH]}
function vertices(q,r,offset=0){const [x,y]=point(q,r);return Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return[x+Math.cos(a)*RAD,y+Math.sin(a)*RAD*SQUASH+offset]})}
function polygon(points){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}
function fillPoly(points,color){polygon(points);ctx.fillStyle=color;ctx.fill()}
function strokePoly(points,color,width=1){polygon(points);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function inside(x,y,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit}return hit}
function cellAt(clientX,clientY){const b=canvas.getBoundingClientRect(),x=(clientX-b.left-mapTransform.dx)/mapTransform.scale,y=(clientY-b.top-mapTransform.dy)/mapTransform.scale;return MAP.find(t=>inside(x,y,vertices(t.q,t.r)))||null}
function sprite(n,x,y,w,h=null,alpha=1){const im=art[n];if(!im)return;h=h??w*im.naturalHeight/im.naturalWidth;ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,x-w/2,y-h,w,h);ctx.restore()}
function shadow(x,y,width,height,alpha=.36){ctx.save();ctx.beginPath();ctx.ellipse(x,y,width,height,0,0,Math.PI*2);ctx.fillStyle='rgba(12,17,9,'+alpha+')';ctx.fill();ctx.restore()}
function textLabel(x,y,text,color='#ead6a8',size=12){ctx.save();ctx.font='bold '+size+'px Arial';ctx.textAlign='center';const w=ctx.measureText(text).width+14;ctx.fillStyle='#171a13d9';ctx.strokeStyle='#9b8859ad';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-w/2,y-14,w,22,4);ctx.fill();ctx.stroke();ctx.fillStyle=color;ctx.fillText(text,x,y+1);ctx.restore()}
const turf=['#6e7e43','#65783f','#708045','#728048','#687b40','#718747','#647941','#6f8148','#74834d','#687d44'];
function terrain(t){
 const [x,y]=point(t.q,t.r),v=vertices(t.q,t.r);
 fillPoly(vertices(t.q,t.r,9),'#3d492d');fillPoly(v,t.terrain==='water'?'#355c5d':t.terrain==='stone'?'#747367':t.terrain==='forest'?'#4c6437':turf[t.variant]);
 // Fine procedural texture is terrain shading only; all objects are raster sprites.
 ctx.save();polygon(v);ctx.clip();let r=(t.q+7)*19123+(t.r+7)*83543;
 function random(){r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296}
 for(let i=0;i<40;i++){const xx=x+(random()-.5)*106,yy=y+(random()-.5)*55;
  ctx.fillStyle=t.terrain==='water'?(i%2?'#a1b8a321':'#143c452d'):(i%3?'#e0db785c':'#273e2c57');
  if(t.terrain==='water'){ctx.fillRect(xx,yy,7+random()*12,1)}
  else {ctx.globalAlpha=.42;ctx.fillRect(xx,yy,1+random()*2,1+random()*2)}
 }
 ctx.restore();
 if(showGrid)strokePoly(v,'#2b422d80',1);
}
function buildingCenter(b){const cells=footprint(b.type,b.q,b.r,b.rotation),ps=cells.map(c=>point(...c));return[ps.reduce((a,p)=>a+p[0],0)/ps.length,ps.reduce((a,p)=>a+p[1],0)/ps.length]}
function workerRenderPos(w){const p=point(w.q,w.r);if(w.path.length&&MOVEMENT_PHASES.has(w.phase)){const n=point(...w.path[0]);return[p[0]+(n[0]-p[0])*w.step,p[1]+(n[1]-p[1])*w.step,w.dir]}let goal=null,remaining=0,reach=.48;if(['chop','gather'].includes(w.phase)&&w.nodeKey){goal=point(...coords(w.nodeKey));remaining=PHASE_SECONDS[w.phase]-w.elapsed;reach=.65}else if(['build','saw','harvest','sortOre'].includes(w.phase)){const b=state.buildings.find(b=>b.id===w.jobId);if(b){const pts=footprint(b.type,b.q,b.r,b.rotation).map(c=>point(...c));goal=pts.sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0];remaining=w.phase==='build'?(1-b.progress)*TYPES[b.type].seconds:PHASE_SECONDS[w.phase]-w.elapsed;reach=.51}}if(goal){const ease=Math.max(0,Math.min(1,w.elapsed/.27,remaining/.27)),shift=reach*ease;return[p[0]+(goal[0]-p[0])*shift,p[1]+(goal[1]-p[1])*shift,Math.abs(goal[0]-p[0])<2?w.dir:goal[0]>p[0]?1:-1]}return[p[0],p[1],w.dir]}
function drawWorker(w,x,y,face){
 const walking=MOVEMENT_PHASES.has(w.phase)&&w.path.length>0,work=['build','chop','saw','harvest','gather','sortOre'].includes(w.phase);let im,i;
 if(walking){im=art['peasant-walk'];i=Math.floor(state.clock*18)%12}else if(work){im=art['peasant-work'];i=Math.floor(state.clock*12)%12}else{im=art.peasant;i=Math.floor(state.clock*2)%2;}
 shadow(x,y+1,15,5,.55);
 if(w.cargo)sprite({wood:'logs',food:'harvest',metal:'metalnode',ore:'orenode'}[w.cargoType]||'logs',x-face*10,y-24,35,24);
 if(im){ctx.save();ctx.translate(x,y);ctx.scale(face||1,1);const cell=256,D=85;ctx.drawImage(im,(i%4)*cell,Math.floor(i/4)*cell,cell,cell,-D/2,-D*212/256,D,D);ctx.restore()}
 if(work){const u=(state.clock*3)%1;ctx.fillStyle='#edd399b5';for(let j=0;j<3;j++){const px=x+(face||1)*(15+j*4+u*14),py=y-24-u*14+j*4;ctx.fillRect(px,py,2,2);}}
 if(active||w.phase!=='idle'){const label=w.cargo?'+'+w.cargo+' '+RESOURCE_NAMES[w.cargoType]:phaseLabel[w.phase];textLabel(x,y-67,'#'+w.id.slice(1)+' '+label,w.cargo?'#dbeeb2':'#f4d7a1',10)}
}
function render(){
 const cw=canvas.clientWidth,ch=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(cw*dpr)||canvas.height!==Math.round(ch*dpr)){canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr)}
 const scale=Math.min(cw/W,ch/H),dx=(cw-W*scale)/2,dy=(ch-H*scale)/2;mapTransform={scale,dx,dy};
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);
 const bg=ctx.createRadialGradient(cw/2,ch/2,15,cw/2,ch/2,Math.max(cw,ch)*.6);bg.addColorStop(0,'#465037');bg.addColorStop(1,'#161d12');ctx.fillStyle=bg;ctx.fillRect(0,0,cw,ch);
 ctx.translate(dx,dy);ctx.scale(scale,scale);
 // Base island masks and depth, then projected tile surfaces.
 for(const t of sorted){fillPoly(vertices(t.q,t.r,13),'#202a1e')}
 for(const t of sorted)terrain(t);
 for(const b of state.buildings)for(const c of footprint(b.type,b.q,b.r,b.rotation)){fillPoly(vertices(...c),'#4d44243c');strokePoly(vertices(...c),'#a6936070',1.5)}
 // Small decorative raster grass clumps, no visual colliders.
 for(const t of sorted){if(t.terrain==='grass'&&!occupied(state,t.q,t.r)&&t.variant%3===0){const [x,y]=point(t.q,t.r);sprite('grass',x+22,y+8,19,14,.85)}}
 const draw=[];
 for(const t of sorted){const [x,y]=point(t.q,t.r);if(t.terrain==='forest'){
  const remaining=state.trees[t.k];const n=remaining>0?(t.variant%3===0?'oak':'spruce'):'stump';
  draw.push({y:y+8,fn:()=>{shadow(x,y+1,28,9,.5);const wobble=state.workers.some(w=>w.phase==='chop'&&w.nodeKey===t.k)?Math.sin(state.clock*18)*2:0;const size=remaining>0?75:55;sprite(n,x+wobble,y+6,size,remaining>0?99:40);if(state.workers.some(w=>w.nodeKey===t.k)&&remaining)textLabel(x,y-89,'Лес · '+remaining,'#d4e7af',10)}});
 }else if(t.terrain==='stone'){draw.push({y:y+4,fn:()=>{shadow(x,y,27,8);const r=['metal','ore'].find(r=>RESOURCE_NODES[r].some(c=>key(...c)===t.k));const amount=r?state.nodes[r][t.k]:0;const n=amount>0?(r==='metal'?'metalnode':'orenode'):'rocks';sprite(n,x,y+4,73,55);if(amount&&state.workers.some(w=>w.nodeKey===t.k))textLabel(x,y-48,RESOURCE_NAMES[r]+' · '+amount,'#f1d8af',10)}})}}
 for(const b of state.buildings){const [x,y]=buildingCenter(b);const w=b.type==='hall'?172:TYPES[b.type].cells.length>1?154:103;
  draw.push({y:y+13,fn:()=>{shadow(x,y+7,w*.37,14,.5);if(!b.finished){sprite('construction',x,y+12,w,w*.7);if(b.progress>.55){ctx.save();const im=art[b.type];if(im){const h=w*im.naturalHeight/im.naturalWidth;ctx.globalAlpha=(b.progress-.55)/.45*.7;ctx.drawImage(im,x-w/2,y+10-h,w,h)}ctx.restore()}textLabel(x,y-95,'Стройка '+Math.floor(b.progress*100)+'%','#f6d68a',12);ctx.fillStyle='#20261b';ctx.fillRect(x-45,y-82,90,6);ctx.fillStyle='#d6ab5a';ctx.fillRect(x-45,y-82,90*b.progress,6);sprite('tools',x+30,y+14,42,30)}else{
   sprite(b.type,x,y+13,w);
   if(b.type==='depot'){sprite('logs',x+24,y+16,39,24);textLabel(x,y+24,'Склад','#efdb9f',10)}
   if(b.type==='sawmill'){textLabel(x,y+22,'Лесопилка','#efdb9f',10);if(state.workers.some(w=>w.phase==='saw')){const px=x+29,py=y-27;ctx.strokeStyle='#e0cb8760';ctx.beginPath();ctx.arc(px,py,9,0,Math.PI*2);ctx.stroke();}}
   if(['farm','metalmine','oremine'].includes(b.type))textLabel(x,y+22,TYPES[b.type].title,'#efdb9f',10);if(b.type==='hall')textLabel(x,y+24,'Ратуша','#efdb9f',10)
  }}});
 }
 for(const w of state.workers){const pos=workerRenderPos(w);const peers=state.workers.filter(o=>o.q===w.q&&o.r===w.r);if(peers.length>1){const i=peers.indexOf(w);pos[0]+=(i-(peers.length-1)/2)*21;pos[1]+=(i%2)*6}draw.push({y:pos[1]+3,fn:()=>drawWorker(w,...pos)})}draw.sort((a,b)=>a.y-b.y);for(const d of draw)d.fn();
 // Active selection overlay above scene, retains unobscured hex boundaries.
 const t=hover||selected;if(active&&t){const v=validatePlacement(state,active,t.q,t.r,rotation);const cells=footprint(active,t.q,t.r,rotation);
  for(const c of cells){fillPoly(vertices(...c),v.ok?'#b1d98740':'#e45f4442');strokePoly(vertices(...c),v.ok?'#c6ec93':'#ff846b',3)}
  if(selected&&selected.k===t.k&&v.ok){const b={type:active,q:t.q,r:t.r,rotation};const [x,y]=buildingCenter(b);sprite(active,x,y+12,TYPES[active].cells.length>1?147:100,null,.48);}
 }else if(selected){strokePoly(vertices(selected.q,selected.r),'#f2d997',3)}
}
function info(){
 for(const k of RESOURCE_KEYS){$(k).textContent=state.resources[k];$(k+'Cap').textContent='/ '+storageCapacity(state,k)}
 const done=RESOURCE_KEYS.filter(k=>state.delivered[k]>0),built=state.buildings.filter(b=>b.finished&&TYPES[b.type].resource);
 $('objective').textContent=done.length===4?'Поселение работает':'Развивай добычу';
 $('objectiveHint').textContent='Ресурсы начисляются только при доставке на склад. Назначай рабочих на постройки или добычу.';
 Array.from($('checklist').children).forEach((el,i)=>{const k=RESOURCE_KEYS[i];el.classList.toggle('done',state.delivered[k]>0);el.textContent=RESOURCE_NAMES[k]+' · '+(state.delivered[k]>0?'доставлено '+state.delivered[k]:built.some(b=>TYPES[b.type].resource===k)?'добыча готова':'нужно построить');});
 for(const w of state.workers){const row=$('worker-'+w.id);if(!row)continue;row.querySelector('.phase').textContent=phaseLabel[w.phase];row.querySelector('.cargo').textContent=w.cargo?'Носит '+w.cargo+' '+RESOURCE_NAMES[w.cargoType]:'Без груза';const sel=row.querySelector('select');if(sel.value!==w.assignment)sel.value=w.assignment;const job=state.buildings.find(b=>b.id===w.jobId),pc=w.phase==='build'?(job?.progress||0)*100:PHASE_SECONDS[w.phase]?Math.min(100,w.elapsed/PHASE_SECONDS[w.phase]*100):MOVEMENT_PHASES.has(w.phase)?w.step*100:0;row.querySelector('.progress span').style.width=pc+'%';}
 const journal=state.events.join('\n');if(journal!==$('log').dataset.journal){$('log').replaceChildren(...state.events.map(t=>{const li=document.createElement('li');li.textContent=t;return li}));$('log').dataset.journal=journal}
 updatePlacement();
}
function updatePlacement(){
 for(const b of document.querySelectorAll('[data-build]')){b.classList.toggle('active',b.dataset.build===active);b.setAttribute('aria-pressed',b.dataset.build===active?'true':'false');if(b.dataset.build!=='depot')b.disabled=state.buildings.some(x=>x.type===b.dataset.build);}
 $('rotate').disabled=!active||TYPES[active].cells.length<2;$('cancel').disabled=!active;
 const el=$('placementMessage');let message='Выберите здание',valid=false;
 if(active){message='Выберите свободный участок на карте';if(selected){const v=validatePlacement(state,active,selected.q,selected.r,rotation);message=v.reason+' · '+selected.q+', '+selected.r;valid=v.ok;}}
 el.textContent=message;el.classList.toggle('bad',!!active&&!!selected&&!valid);$('confirm').disabled=!valid;$('mapActions').hidden=!active;$('mapConfirm').disabled=!valid;$('mapRotate').disabled=$('rotate').disabled;
 $('selectedCell').textContent=selected?'Гекс '+selected.q+', '+selected.r:'Участок не выбран';
 if(active)$('mapHint').textContent=TYPES[active].title+' · '+(selected?'Подтвердите размещение':'Выберите гекс');else $('mapHint').textContent=state.buildings.some(b=>b.type==='sawmill')?'Рабочий выполняет задание':'Выберите постройку и свободный участок';
}
function persist(){if(!storageOK)return;try{localStorage.setItem(SAVE,JSON.stringify(state));$('saveState').textContent='Сохранено';}catch{$('saveState').textContent='Сохранение недоступно';storageOK=false}}
for(const btn of document.querySelectorAll('[data-build]'))btn.addEventListener('click',()=>{active=btn.dataset.build;rotation=0;selected=null;hover=null;updatePlacement();if(innerWidth<760)canvas.scrollIntoView({block:'nearest',behavior:'smooth'})});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hover=cellAt(e.clientX,e.clientY)});
canvas.addEventListener('pointerleave',()=>hover=null);
canvas.addEventListener('pointerup',e=>{if(e.button!==0)return;selected=cellAt(e.clientX,e.clientY);hover=null;updatePlacement()});
$('rotate').addEventListener('click',()=>{rotation=(rotation+1)%6;updatePlacement()});
$('cancel').addEventListener('click',()=>{active=null;selected=null;hover=null;updatePlacement()});
$('confirm').addEventListener('click',()=>{if(!active||!selected)return;const result=place(state,active,selected.q,selected.r,rotation);if(result.ok){active=null;selected=null;hover=null;persist();info()}else updatePlacement()});
$('grid').addEventListener('click',()=>{showGrid=!showGrid;$('grid').textContent='Гексы: '+(showGrid?'вкл.':'выкл.');$('grid').setAttribute('aria-pressed',String(showGrid))});
canvas.addEventListener('keydown',e=>{if(e.key==='Escape'){$('cancel').click();return}if(e.key.toLowerCase()==='r'&&!$('rotate').disabled){$('rotate').click();return}const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta){e.preventDefault();const t=selected||MAP.find(p=>p.q===2&&p.r===0);selected=MAP.find(p=>p.q===t.q+delta[0]&&p.r===t.r+delta[1])||selected||t;updatePlacement()}if(e.key==='Enter'&&!$('confirm').disabled){e.preventDefault();$('confirm').click()}});
$('mapRotate').addEventListener('click',()=>$('rotate').click());$('mapConfirm').addEventListener('click',()=>$('confirm').click());$('mapCancel').addEventListener('click',()=>$('cancel').click());
function connectivity(){$('connection').textContent=navigator.onLine?'Онлайн':'Офлайн';$('connection').style.color=navigator.onLine?'#b8d0a3':'#e0c28c'}
addEventListener('online',connectivity);addEventListener('offline',connectivity);connectivity();
addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
let prev=performance.now(),uiTime=0,saveTime=0;
function loop(t){const dt=Math.min(.1,(t-prev)/1000);prev=t;if(!document.hidden){const prevPhase=state.workers.map(w=>w.phase).join(),prevDelivery=state.deliveries;advance(state,dt);uiTime+=dt;saveTime+=dt;if(uiTime>.17||state.workers.map(w=>w.phase).join()!==prevPhase||state.deliveries!==prevDelivery){info();uiTime=0}if(saveTime>.65){persist();saveTime=0}}render();requestAnimationFrame(loop)}
for(const w of state.workers){const row=document.createElement('article');row.className='worker-row';row.id='worker-'+w.id;row.innerHTML='<img src="assets/peasant-portrait.webp" alt=""><div><b>Рабочий #'+w.id.slice(1)+'</b><span class="phase"></span><span class="cargo"></span><div class="progress"><span></span></div></div><select aria-label="Назначение рабочего '+w.id.slice(1)+'"><option value="auto">Авто</option><option value="build">Строить</option><option value="wood">Дерево</option><option value="food">Еда</option><option value="metal">Металл</option><option value="ore">Руда</option><option value="idle">Без работы</option></select>';row.querySelector('select').addEventListener('change',e=>{setAssignment(state,w.id,e.target.value);persist();info()});$('workerList').append(row);}
info();persist();requestAnimationFrame(loop);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{$('connection').textContent='Кэш недоступен'});
if(new URLSearchParams(location.search).has('qa'))window.__normisOutpostQA={snapshot:()=>JSON.parse(JSON.stringify(state)),cellPoint:(q,r)=>{const b=canvas.getBoundingClientRect(),p=point(q,r);return[b.left+mapTransform.dx+p[0]*mapTransform.scale,b.top+mapTransform.dy+p[1]*mapTransform.scale]},getPlacement:()=>({active,rotation,selected,valid:!!(active&&selected&&validatePlacement(state,active,selected.q,selected.r,rotation).ok)}),validSites:(type,rotation=0)=>MAP.filter(t=>validatePlacement(state,type,t.q,t.r,rotation).ok).map(t=>[t.q,t.r]),assetFail:()=>assetFail};
