import {start,launch,step,hint,pos,COLUMNS,TRACK,plan} from './engine.js';
import {samplePhoto,reducePhoto,photoPreview} from './photo.js';
const $=id=>document.getElementById(id), stage=$('stage'),d=document.querySelector('dialog'), canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const W=440,H=650, size=7.5, X=70,Y=41, baseY=Y+COLUMNS*size, r=window.devicePixelRatio||1;canvas.width=W*Math.min(r,3);canvas.height=H*Math.min(r,3);c.scale(Math.min(r,3),Math.min(r,3));
const key='sand-flow-v1',read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return{}}}, old=read();
let level=0,unlocked=Math.max(0,Math.min(9,+old.unlocked||0)),g,art,cups,name,pal,ppu=[],last=0,acc=0,frame=0,mode='intro',blink=-1,ttl=0,vol=!!old.vol,ac,visible=!document.hidden,visual=0,dust=[];
const ids=Array.from({length:10},(_,i)=>i);
const file=i=>new URL(`./levels/${i+1}.json`,import.meta.url);
const levels=await Promise.all(ids.map(i=>fetch(file(i)).then(r=>{if(!r.ok)throw new Error('Level asset unavailable');return r.json()})));
const albumKey='sand-flow-photos-v1', maxPhotos=6;
const parse=(k,v)=>{try{return JSON.parse(localStorage.getItem(k))??v}catch{return v}};
const valid=x=>x&&Number.isSafeInteger(x.id)&&x.id>=10&&x.art?.length===40&&x.pal?.length>=1&&x.pal?.length<=9&&x.pal.every(v=>/^#[0-9a-f]{6}$/i.test(v))&&x.art.every(a=>a.length===40&&a.every(c=>Number.isInteger(c)&&c>=0&&c<x.pal.length))&&Array.isArray(x.cups);
const rawAlbum=parse(albumKey,[]);
let album=(Array.isArray(rawAlbum)?rawAlbum:[]).filter(valid).slice(0,maxPhotos),pending=null,draft=null,deleting=-1,revision=0,samples=new Map();
for(const item of album)levels[item.id]=item;
const photoRun=i=>'sand-flow-photo-run-'+i;
const marks=['●','■','▲','◆','✚','⬟','✦','♥','◎'];
const save=()=>{if(!g)return;try{
 localStorage.setItem(key,JSON.stringify({g,unlocked,vol}));if(level>=10)localStorage.setItem(photoRun(level),JSON.stringify(g));
 }catch{}};
function load(i,restore=false){
 level=i;({art,pal,cups,name}=levels[i]);g=start(i,art,cups);
 const s=i>=10?parse(photoRun(i),old.g):old.g;
 if(restore&&s?.level===i&&s.h?.length===COLUMNS&&s.lanes?.length===4&&Array.isArray(s.track)&&s.h.every((h,j)=>Number.isInteger(h)&&h>=0&&h<=art[j].length))g=s;
 ppu=[];dust=[];blink=-1;visual=0;update();
}
const colorCache=new Map();
const color=(k,t=0)=>{const h=pal[k], id=h+':'+t; if(colorCache.has(id))return colorCache.get(id); const val= '#'+[1,3,5].map(i=>{const q=parseInt(h.slice(i,i+2),16);return Math.round(t<0?q*(1+t):q+(255-q)*t).toString(16).padStart(2,'0')}).join('');if(colorCache.size<10000)colorCache.set(id,val);return val};
function box(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function oval(x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function word(s,x,y,z,fill='#fff5e6'){c.font=`900 ${z}px system-ui`;c.textAlign='center';c.fillStyle=fill;c.fillText(s,x,y)}
function grad(x,y,xx,yy,a,b){const l=c.createLinearGradient(x,y,xx,yy);l.addColorStop(0,a);l.addColorStop(1,b);return l}
function bucket(k,x,y,scale=1,fill=0,met=''){
 c.save();c.translate(x,y);c.scale(scale,scale);
 oval(1,15.7,22,4.9,'#100a1e62');oval(.5,15.2,16,2.2,'#0a091e96');
 c.lineWidth=3.2;c.strokeStyle=color(k,-.46);c.beginPath();c.arc(0,-4,14.55,Math.PI,0);c.stroke();
 c.lineWidth=1.1;c.strokeStyle=color(k,.66);c.beginPath();c.arc(-.1,-4.9,14.15,Math.PI,Math.PI*1.88);c.stroke();
 c.beginPath();c.moveTo(-20,-5);c.lineTo(-14.7,12);c.quadraticCurveTo(0,18.8,14.7,12);c.lineTo(20,-5);
 const skin=c.createLinearGradient(-21,-5,20,13);skin.addColorStop(0,color(k,-.38));skin.addColorStop(.25,color(k,.52));skin.addColorStop(.55,color(k,.04));skin.addColorStop(1,color(k,-.52));c.fillStyle=skin;c.fill();
 c.strokeStyle=color(k,-.5);c.lineWidth=.72;c.stroke();c.beginPath();c.moveTo(-13.2,2);c.lineTo(-9.8,10.8);c.strokeStyle='#fff5d36d';c.lineWidth=.9;c.stroke();
 oval(0,-5.2,20.1,5.8,color(k,.49));oval(0,-5.45,16.4,3.6,color(k,-.75));
 if(fill){
  const hw=15.6*Math.min(1,.27+fill*.73);
  oval(0,-5.2,hw,2.78,color(k,-.04));
  for(let i=0;i<27;i++){const xx=((i*17)%41-20)*hw/20, yy=(((i*11)%21)-10)/4.2;
   if((xx/hw)**2+(yy/2.69)**2<.85)oval(xx,-5.3+yy,.6,.4,color(k,i%2?.45:-.37));}
 }
 word(marks[k],0,8,10.5,color(k,-.73));if(met)word(met,0,27,10);
 c.restore();
}
function blip(long=false){
 if(!vol||!ac||ac.state!=='running')return;
 const length=long?.21:.10,n=Math.round(length*ac.sampleRate), buf=ac.createBuffer(1,n,ac.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**2;
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(), gain=ac.createGain();src.buffer=buf;filter.type='bandpass';filter.frequency.value=long?1200:2100;filter.Q.value=.55;gain.gain.value=.15;src.connect(filter).connect(gain).connect(ac.destination);src.start();
}
function bucketAt(b,smooth=0){
 const p=(pos(g,b)+smooth)%TRACK, x=p<132?64+p/132*312:376-(p-132)/48*312,y=p<132?391:423;
 if(b.in){const f=(24-b.in+smooth)/24,e=f*f*(3-2*f);return [52+b.lane*111+(x-52-b.lane*111)*e,504+(y-504)*e]}
 if(b.out){const f=(24-b.out+smooth)/24;return [x+(449-x)*f*f,y-f*13]}
 return[x,y];
}
const boardLayer=document.createElement('canvas');boardLayer.width=880;boardLayer.height=1300;const q=boardLayer.getContext('2d');q.scale(2,2);
let boardSig='', boardLevel=-1;
const grains=document.createElement('canvas');grains.width=grains.height=600;const gc=grains.getContext('2d',{alpha:false});
function picture(){
 if(boardLevel!==level){
  boardLevel=level;const px=gc.createImageData(600,600),d=px.data, rgb=pal.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const sample=(x,y)=>art[Math.max(0,Math.min(39,x|0))][Math.max(0,Math.min(39,y|0))];
  // Dense sub-grains. Adjacent logical grains remain distinct in the solver;
  // staggered color sampling and sub-pixel sand scatter hide their grid.
  for(let y=0;y<600;y++)for(let x=0;x<600;x++){
   let n=(Math.imul(x+1,1597334677)^Math.imul(y+1,229028971));n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=(n^(n>>>12))>>>0;const f=(n%128)/128;
   const da=((n>>>11)%11-5)*.059,db=((n>>>18)%11-5)*.059;
   const k=sample(x/15+da,y/15+db),v=rgb[k],j=(f-.48)*54+(f>.96?21:0), i=(y*600+x)*4;
   d[i]=v[0]+j;d[i+1]=v[1]+j*.95;d[i+2]=v[2]+j*.83;d[i+3]=255;
  }
  gc.putImageData(px,0,0);
 }
 const sig=level+':'+g.left;if(sig===boardSig)return;boardSig=sig;q.clearRect(0,0,W,H);
 for(let x=0;x<COLUMNS;x++)if(g.h[x]){
  const h=g.h[x]*size,dx=x*size,y=baseY-h,k=art[x][0];
  q.drawImage(grains,dx*2,0,size*2,h*2,X+dx,y,size,h);
  if(g.left<1600)for(let j=0;j<8;j++){
   const dot=(x*441+j*47)%101, ex=X+dx+dot%14*.5,ey=y-((dot*37)%30)/11;
   q.fillStyle=color(k,(dot%15-6)/26);q.fillRect(ex,ey,.49+(dot%4)*.16,.6+(dot%3)*.12);
  }
 }
}
function render(f=0){
 c.clearRect(0,0,W,H);box(0,0,W,H,18,grad(0,0,W,H,'#2d2347','#442d4b'));
 box(42,15,356,350,19,'#524166');box(55,25,330,329,17,'#1d192c');box(61,33,318,317,12,'#120f22');
 word(name.toUpperCase(),220,23,11,'#dcc3d7');
 let seed=5;
 for(let i=0;i<170;i++){seed=(seed*3691+823)%65521;const x=63+seed%312,y=37+((seed*19)%307);oval(x,y,.65,.65,'#a98fb72a')}
 picture();c.drawImage(boardLayer,0,0,W,H);
 for(let x=0;x<374;x+=16)oval(30+x,372,1.15,1.15,'#886a9c');
 box(38,372,364,68,27,'#1a152a');box(44,378,352,56,24,'#6f557e');box(49,383,342,46,23,'#362743');box(59,397,322,17,8,'#4d3a56');
 for(let i=0;i<27;i++){const x=61+(i*13+g.phase*.71)%319;box(x,400,5,1.5,.6,'#a284a99f')}
 for(let j=0;j<g.max;j++){const [x,y]=bucketAt({slot:j},f);oval(x,y,12,3,'#b897c23f')}
 for(const b of g.track){const [x,y]=bucketAt(b,f);bucket(b.color,x,y,.84,b.fill/b.cap,b.fill+'/'+b.cap)}
 for(const p of ppu){
  const [tx,ty]=bucketAt(p.target,f),t=Math.max(0,p.t),pow=t*t, x=p.x+(tx-p.x)*t*.97+p.dx*Math.sin(t*Math.PI),y=p.y+(ty-5-p.y)*pow;
  c.fillStyle=p.fill;oval(x,y,p.sz,p.sz*(1+t*1.42),p.fill);
  if(p.trail)oval(x-p.dx*.105,y-2.7,p.sz*.57,p.sz*.61,p.fill);
 }
 for(const p of dust){c.globalAlpha=1-p.t;c.fillStyle=p.fill;c.fillRect(p.x+p.dx*p.t,p.y-12*p.t*(1-p.t),2,2);}c.globalAlpha=1;
 box(33,432,374,5,2,'#aa8b9b');box(34,437,372,3,1,'#58455e');
 word('ПОДАЙ ВЁДРА',220,465,12,'#ceaeca');
 for(const [i,l] of g.lanes.entries()){
  const x=54+i*111;box(x-46,479,92,143,13,'#272039');box(x-43,482,86,58,10,blink===i?'#775475':'#503b60');
  if(!l.length){word('·',x,526,24,'#755a84');continue;}
  bucket(l[0].color,x,504,1.05,0,''+l[0].cap);
  for(let j=1;j<Math.min(4,l.length);j++){
    const y=532+j*23,k=l[j].color;bucket(k,x-13,y,.45,0);word(l[j].cap,x+13,y+3,9,'#f0e3ed');
  }
  if(l.length>4)word('+'+(l.length-4),x,616,9,'#b8a1c0');
 }
 word('ЦВЕТ К ЦВЕТУ',220,636,10,'#bca3b9');
 const u=matchMedia('(prefers-reduced-motion: reduce)').matches?0:visual;
 $('cat').style.setProperty('--x',`${18+((Math.sin(u/210)+1)/2)*56}%`);$('cat').style.setProperty('--face',Math.cos(u/210)>=0?1:-1);const img=$('cat').firstElementChild, src=u?`cat/run-${Math.floor(u/5)%5}.png`:'cat/idle-0.png';if(!img.src.endsWith(src))img.src=src;
}
function update(){
 $('level').textContent=level>=10?'◈':String(level+1).padStart(2,'0');const all=art.reduce((n,v)=>n+v.length,0);
 $('stats').textContent=`Песок ${Math.round(100*(all-g.left)/all)}% · Лента ${g.track.length}/${g.max}`;
 for(const [i,l] of g.lanes.entries()){const b=$('buttons').children[i];b.disabled=!l.length;b.setAttribute('aria-label',l[0]?`Ведро ${marks[l[0].color]}: ${l[0].cap} зёрен`:'Пустой ряд');b.classList.toggle('flash',blink===i)}
 $('sound').textContent=vol?'♫':'♩';$('sound').setAttribute('aria-pressed',String(vol));
}
function personalList(){
 const row=$('personal');row.replaceChildren();
 const header=document.createElement('div');header.className='personal-head';
 const tag=document.createElement('strong');tag.textContent='Мои картины';const add=document.createElement('button');
 add.textContent='Своя картина';add.disabled=album.length>=maxPhotos;add.onclick=()=>openImport();header.append(tag,add);row.append(header);
 if(add.disabled)tag.textContent='Мои картины · 6/6';
 for(const photo of album){
  const card=document.createElement('div');card.className='personal-row';
  const b=document.createElement('button'),thumb=document.createElement('canvas');thumb.width=thumb.height=40;photoPreview(thumb,photo);
  b.append(thumb,document.createTextNode(photo.name));b.onclick=()=>{load(photo.id,true);g.status==='play'?play():result()};
  const rm=document.createElement('button');rm.textContent='×';rm.setAttribute('aria-label','Удалить '+photo.name);rm.onclick=()=>{deleting=photo.id;modal('delete')};
  card.append(b,rm);row.append(card);
 }
}
function clearDraft(){pending=draft=null;samples.clear();revision++;$('photo-file').value='';$('photo-settings').hidden=true}
function openImport(){
 clearDraft();$('photo-colors').value='5';$('photo-count').value='5';$('photo-fit').value='fit';$('photo-status').textContent='Оригинал никуда не отправляется. На устройстве сохранится только игровая мозаика.';
 modal('upload');
}
async function importPreview(){
 const id=++revision,amount=+$('photo-colors').value;$('photo-count').value=String(amount);draft=null;$('go').disabled=true;
 if(!pending){$('photo-settings').hidden=true;return}
 try{
  const fit=$('photo-fit').value;if(!samples.has(fit))samples.set(fit,samplePhoto(pending,fit));
  const pixels=await samples.get(fit);if(id!==revision)return;
  draft=reducePhoto(pixels,amount);$('photo-settings').hidden=false;photoPreview($('photo-preview'),draft);
  $('swatches').replaceChildren(...draft.pal.map(c=>{const e=document.createElement('span');e.style.background=c;return e}));
  $('photo-status').textContent='В результате цветов: '+draft.pal.length+'. Только на этом устройстве.';
  $('go').disabled=false;
 }catch(e){if(id!==revision)return;$('photo-settings').hidden=true;$('photo-status').textContent=e.message||'Не удалось открыть картинку.'}
}
function createPhoto(){
 if(mode!=='upload'||!draft||album.length>=maxPhotos)return;
 let id=10;while(levels[id])id++;
 const photo={...draft,id,name:'Моя картина '+(id-9),cups:plan(draft.art,id)};
 const next=[...album,photo];
 try{localStorage.setItem(albumKey,JSON.stringify(next));localStorage.removeItem(photoRun(id))}catch{$('photo-status').textContent='Не хватает места на устройстве. Удали одну картину и попробуй снова.';return}
 album=next;levels[id]=photo;boardLevel=-1;
 clearDraft();load(id);play();
}
function removePhoto(){
 if(deleting<10||!levels[deleting])return;
 const next=album.filter(x=>x.id!==deleting);
 try{localStorage.setItem(albumKey,JSON.stringify(next));localStorage.removeItem(photoRun(deleting))}catch{return}
 album=next;delete levels[deleting];
 if(level===deleting)load(Math.min(unlocked,9));
 deleting=-1;modal('choose');
}
function modal(reason){
 mode=reason;last=acc=0;
 const prompts={intro:['Песочный поток','Нажимай верхние вёдра. На ленте мало мест: ведро забирает только свой цвет и уходит, когда наполнится. Очисти картину целиком.','Играть'],pause:['Пауза','Партия сохранена на этом устройстве.','Продолжить'],reset:['Начать заново?','Сбросится только текущая картина.','Заново'],blocked:['Лента перегружена','Ни одно ведро не подходит к песку на нижнем крае. При новом запуске начни с открытого цвета.','Заново'],win:[level===9?'Все картины очищены!':'Картина очищена!',name,level>=9?'К уровням':'Дальше'],choose:['Галерея','Выбери готовую или создай свою.','Закрыть'],upload:['Своя картина','Сделай головоломку из фото.','Создать и играть'],delete:['Удалить картину?','Мозаика и её партия будут удалены с устройства.','Удалить']};
 const v=prompts[reason];$('back').hidden=!['reset','upload','delete'].includes(reason);$('go').disabled=reason==='upload'&&!draft;d.querySelector('h1').textContent=v[0];d.querySelector('p').textContent=v[1];$('go').textContent=v[2];$('choices').replaceChildren();
 $('personal').hidden=reason!=='choose';$('importer').hidden=reason!=='upload';
 if(reason==='choose'){
  personalList();
  for(const i of ids){const b=document.createElement('button');const im=document.createElement('img');im.src=`./levels/${i+1}.png`;im.alt='';const label=document.createElement('span');label.textContent=''+(i+1);b.append(im,label);b.setAttribute('aria-label',`Уровень ${i+1}: ${levels[i].name}`);b.title=levels[i].name;b.disabled=i>unlocked;b.onclick=()=>{boardSig='';load(i);play()};$('choices').append(b)}
 }
 save();if(!d.open)d.showModal();
}
function play(){if(d.open)d.close();mode='play';last=acc=0;save();arm()}
function reset(){boardSig='';load(level);play()}
function result(){if(g.status==='win'){if(level<10)unlocked=Math.max(unlocked,Math.min(9,level+1));blip(true);modal('win')}else if(g.status==='blocked')modal('blocked')}
function add(lane){if(mode!=='play')return;if(launch(g,lane)){blink=-1;blip(true);update();save()}else{ttl=40;$('stats').textContent='Лента занята — дождись свободного места'}}
function captures(i,y,b){
 for(let j=0;j<3&&ppu.length<580;j++)ppu.push({
  x:X+i*size+size*.5+(Math.random()-.5)*6,
  y:baseY-size*.21,t:-j*.058,dx:(Math.random()-.5)*28,
  fill:color(b.color,Math.round((Math.random()-.32)*29)/56),
  sz:.53+Math.random()*.86,trail:j===0,target:b
 });
 if(g.ticks%15===0&&ppu.length%7===0)blip()
}
function tick(){const n=g.left, t=g.track.length;step(g,art,captures);if(g.left!==n||g.track.length!==t)update();
 for(const p of ppu){p.t+=.045;if(p.t>=1){const[x,y]=bucketAt(p.target);if(dust.length<114)dust.push({x,y,dx:(Math.random()-.5)*15,t:0,fill:p.fill})}}
 ppu=ppu.filter(p=>p.t<1);canvas.dataset.falling=String(ppu.filter(p=>p.t>.45&&p.t<.96).length);for(const p of dust)p.t+=.11;dust=dust.filter(p=>p.t<1);
 if(ttl&&!--ttl)update();
 if(g.ticks%120===0)save();
 if(g.status!=='play')result();
}
function loop(now){frame=0;if(!visible)return;if(mode==='play'){
 if(last)acc+=Math.min(45,now-last);last=now;while(acc>=1000/60&&mode==='play'){acc-=1000/60;visual++;tick()}
 render(acc/(1000/60));
 }else if(!last){last=now;render()}
 arm()}
function arm(){if(visible&&!frame)frame=requestAnimationFrame(loop)}
function suspend(){visible=false;cancelAnimationFrame(frame);frame=last=acc=0;save();ac?.suspend().catch(()=>{})}
function resume(){if(document.hidden)return;visible=true;last=acc=0;ac?.resume().catch(()=>{});arm()}
function audio(){try{ac||=new AudioContext();ac.resume().catch(()=>{})}catch{}}
for(let i=0;i<4;i++){const b=document.createElement('button');b.style.left=(i*25.22+1.8)+'%';b.onclick=()=>{if(vol)audio();add(i)};$('buttons').append(b)}
$('level').onclick=()=>modal('choose');$('pause').onclick=()=>modal('pause');$('reset').onclick=()=>modal('reset');$('back').onclick=()=>{if(mode==='upload'){clearDraft();modal('choose')}else if(mode==='delete'){deleting=-1;modal('choose')}else play()};$('sound').onclick=()=>{vol=!vol;if(vol){audio();blip(true)}update();save()};
$('hint').onclick=()=>{if(mode!=='play')return;blink=hint(g,art);update();if(blink<0){ttl=100;$('stats').textContent='Дождись, пока открывается новый цвет.'}};
$('photo-file').onchange=e=>{pending=e.target.files?.[0]||null;samples.clear();importPreview()};$('photo-colors').oninput=importPreview;$('photo-fit').onchange=importPreview;
$('go').onclick=()=>{if(mode==='upload')createPhoto();else if(mode==='delete')removePhoto();else if(mode==='win'){if(level<9){load(level+1);play()}else modal('choose')}else if(mode==='blocked'||mode==='reset')reset();else if(g.status!=='play')result();else play()};
d.addEventListener('cancel',e=>{e.preventDefault();if(mode==='upload'||mode==='delete')$('back').click();else if(g.status==='play')play()});
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
for(const e of ['pagehide','blur'])window.addEventListener(e,suspend);
for(const e of ['pageshow','focus'])window.addEventListener(e,resume);
document.addEventListener('freeze',suspend);document.addEventListener('resume',resume);
const previous=Number(old.g?.level);load(Number.isInteger(previous)&&levels[previous]?previous:0,true);
if(!old.g)modal('intro');else if(g.status!=='play')result();else play();
arm();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.error);
