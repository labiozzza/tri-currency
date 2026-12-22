import {start,launch,step,hint,pos,COLUMNS,TRACK} from './engine.js';
const $=id=>document.getElementById(id), stage=$('stage'),d=document.querySelector('dialog'), canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const W=440,H=650, size=7.5, X=70,Y=41, baseY=Y+COLUMNS*size, r=window.devicePixelRatio||1;canvas.width=W*Math.min(r,3);canvas.height=H*Math.min(r,3);c.scale(Math.min(r,3),Math.min(r,3));
const key='sand-flow-v1',read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return{}}}, old=read();
let level=0,unlocked=Math.max(0,Math.min(9,+old.unlocked||0)),g,art,cups,name,pal,ppu=[],last=0,acc=0,frame=0,mode='intro',blink=-1,ttl=0,vol=!!old.vol,ac,visible=!document.hidden,visual=0,dust=[];
const ids=Array.from({length:10},(_,i)=>i);
const file=i=>new URL(`./levels/${i+1}.json`,import.meta.url);
const levels=await Promise.all(ids.map(i=>fetch(file(i)).then(r=>{if(!r.ok)throw new Error('Level asset unavailable');return r.json()})));
const marks=['●','■','▲','◆','✚','⬟','✦','♥','◎'];
const save=()=>{if(!g)return;try{localStorage.setItem(key,JSON.stringify({g,unlocked,vol}))}catch{}};
function load(i,restore=false){
 level=i;({art,pal,cups,name}=levels[i]);g=start(i,art,cups);
 const s=old.g;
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
 oval(0,15,21,4,'#100e1b88');c.lineWidth=2;c.strokeStyle=color(k,.55);c.beginPath();c.arc(0,-5,15,Math.PI,0);c.stroke();
 c.beginPath();c.moveTo(-20,-5);c.lineTo(-15,12);c.quadraticCurveTo(0,18,15,12);c.lineTo(20,-5);c.fillStyle=grad(-20,0,24,5,color(k,.44),color(k,-.46));c.fill();
 oval(0,-5,20,5.8,color(k,.35));oval(0,-5,16.4,3.6,color(k,-.65));
 if(fill)oval(0,-5,14.75*Math.min(1,.45+fill),3.0,color(k,.11));
 word(marks[k],0,8,11,color(k,-.7));if(met)word(met,0,27,10);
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
const boardLayer=document.createElement('canvas');boardLayer.width=440;boardLayer.height=650;const q=boardLayer.getContext('2d');
let boardSig='', boardLevel=-1;
const grains=document.createElement('canvas');grains.width=grains.height=300;const gc=grains.getContext('2d');
function picture(){
 if(boardLevel!==level){
  boardLevel=level;gc.clearRect(0,0,300,300);
  for(let x=0;x<COLUMNS;x++)for(let y=0;y<art[x].length;y++){
   const k=art[x][y], j=((x*93+y*71)%27-13)/160, px=x*size,py=y*size;
   gc.fillStyle=color(k,j);gc.fillRect(px,py,size+.05,size+.05);
   for(let f=0;f<5;f++){
    const m=(x*169+y*113+f*79)%997,jitter=(m%23-11)/77;
    gc.fillStyle=color(k,jitter);gc.fillRect(px+(m%13)/2,py+((m*3)%13)/2,.72+(m%4)/4,.7+(m%5)/6);
   }
  }
 }
 const sig=level+':'+g.left;if(sig===boardSig)return;boardSig=sig;q.clearRect(0,0,W,H);
 for(let x=0;x<COLUMNS;x++)if(g.h[x]){
  const h=g.h[x]*size,dx=x*size;
  q.drawImage(grains,dx,0,size,h,X+dx,baseY-h,size,h);
 }
}
function render(f=0){
 c.clearRect(0,0,W,H);box(0,0,W,H,18,grad(0,0,W,H,'#2d2347','#442d4b'));
 box(42,15,356,350,19,'#524166');box(55,25,330,329,17,'#1d192c');box(61,33,318,317,12,'#120f22');
 word(name.toUpperCase(),220,23,11,'#dcc3d7');
 let seed=5;
 for(let i=0;i<170;i++){seed=(seed*3691+823)%65521;const x=63+seed%312,y=37+((seed*19)%307);oval(x,y,.65,.65,'#a98fb72a')}
 picture();c.drawImage(boardLayer,0,0);
 for(let x=0;x<374;x+=16)oval(30+x,372,1.15,1.15,'#886a9c');
 box(38,372,364,68,27,'#1a152a');box(44,378,352,56,24,'#6f557e');box(49,383,342,46,23,'#362743');box(59,397,322,17,8,'#4d3a56');
 for(let i=0;i<27;i++){const x=61+(i*13+g.phase*.71)%319;box(x,400,5,1.5,.6,'#a284a99f')}
 for(let j=0;j<g.max;j++){const [x,y]=bucketAt({slot:j},f);oval(x,y,12,3,'#b897c23f')}
 for(const b of g.track){const [x,y]=bucketAt(b,f);bucket(b.color,x,y,.84,b.fill/b.cap,b.fill+'/'+b.cap)}
 for(const p of ppu){const [tx,ty]=bucketAt(p.target,f),t=p.t,pow=t*t;const x=p.x+(tx-p.x)*pow*.93+p.dx*Math.sin(t*Math.PI),y=p.y+(ty-ty*.002-p.y)*pow; c.fillStyle=p.fill;c.fillRect(x,y,p.sz,p.sz);}
 for(const p of dust){c.globalAlpha=1-p.t;c.fillStyle=p.fill;c.fillRect(p.x+p.dx*p.t,p.y-12*p.t*(1-p.t),2,2);}c.globalAlpha=1;
 box(33,432,374,5,2,'#aa8b9b');box(34,437,372,3,1,'#58455e');
 word('ПОДАЙ ВЁДРА',220,465,12,'#ceaeca');
 for(const [i,l] of g.lanes.entries()){
  const x=54+i*111;box(x-46,479,92,143,13,'#272039');box(x-43,482,86,58,10,blink===i?'#775475':'#503b60');
  if(!l.length){word('·',x,526,24,'#755a84');continue;}
  bucket(l[0].color,x,504,1.05,0,''+l[0].cap);
  for(let j=1;j<Math.min(4,l.length);j++){
    const y=542+j*17,k=l[j].color;box(x-20,y-9,40,15,6,color(k,-.37));word(marks[k]+' '+l[j].cap,x,y+2,8);
  }
  if(l.length>4)word('+'+(l.length-4),x,616,9,'#b8a1c0');
 }
 word('ЦВЕТ К ЦВЕТУ',220,636,10,'#bca3b9');
 const u=matchMedia('(prefers-reduced-motion: reduce)').matches?0:visual;
 $('cat').style.setProperty('--x',`${18+((Math.sin(u/210)+1)/2)*56}%`);$('cat').style.setProperty('--face',Math.cos(u/210)>=0?1:-1);const img=$('cat').firstElementChild, src=u?`cat/run-${Math.floor(u/5)%5}.png`:'cat/idle-0.png';if(!img.src.endsWith(src))img.src=src;
}
function update(){
 $('level').textContent=String(level+1).padStart(2,'0');const all=art.reduce((n,v)=>n+v.length,0);
 $('stats').textContent=`Песок ${Math.round(100*(all-g.left)/all)}% · Лента ${g.track.length}/${g.max}`;
 for(const [i,l] of g.lanes.entries()){const b=$('buttons').children[i];b.disabled=!l.length;b.setAttribute('aria-label',l[0]?`Ведро ${marks[l[0].color]}: ${l[0].cap} зёрен`:'Пустой ряд');b.classList.toggle('flash',blink===i)}
 $('sound').textContent=vol?'♫':'♩';$('sound').setAttribute('aria-pressed',String(vol));
}
function modal(reason){
 mode=reason;last=acc=0;
 const prompts={intro:['Песочный поток','Нажимай верхние вёдра. На ленте мало мест: ведро забирает только свой цвет и уходит, когда наполнится. Очисти картину целиком.','Играть'],pause:['Пауза','Партия сохранена на этом устройстве.','Продолжить'],reset:['Начать заново?','Сбросится только текущая картина.','Заново'],blocked:['Лента перегружена','Ни одно ведро не подходит к песку на нижнем крае. При новом запуске начни с открытого цвета.','Заново'],win:[level===9?'Все картины очищены!':'Картина очищена!',name,level===9?'К уровням':'Дальше'],choose:['Галерея','Нажми, чтобы выбрать картину.','Закрыть']};
 const v=prompts[reason];$('back').hidden=reason!=='reset';d.querySelector('h1').textContent=v[0];d.querySelector('p').textContent=v[1];$('go').textContent=v[2];$('choices').replaceChildren();
 if(reason==='choose')for(const i of ids){const b=document.createElement('button');const im=document.createElement('img');im.src=`./levels/${i+1}.png`;im.alt='';const label=document.createElement('span');label.textContent=''+(i+1);b.append(im,label);b.setAttribute('aria-label',`Уровень ${i+1}: ${levels[i].name}`);b.title=levels[i].name;b.disabled=i>unlocked;b.onclick=()=>{boardSig='';load(i);play();save()};$('choices').append(b)}
 save();if(!d.open)d.showModal();
}
function play(){if(d.open)d.close();mode='play';last=acc=0;save();arm()}
function reset(){boardSig='';load(level);play()}
function result(){if(g.status==='win'){unlocked=Math.max(unlocked,Math.min(9,level+1));blip(true);modal('win')}else if(g.status==='blocked')modal('blocked')}
function add(lane){if(mode!=='play')return;if(launch(g,lane)){blink=-1;blip(true);update();save()}else{ttl=40;$('stats').textContent='Лента занята — дождись свободного места'}}
function captures(i,y,b){if(ppu.length<350)ppu.push({x:X+i*size+size*.5,y:baseY-size*.5,t:0,dx:(Math.random()-.5)*21,fill:color(b.color,Math.round((Math.random()-.5)*16)/80),sz:1.7+Math.random()*1.9,target:b});if(g.ticks%15===0&&ppu.length%7===0)blip()}
function tick(){const n=g.left, t=g.track.length;step(g,art,captures);if(g.left!==n||g.track.length!==t)update();
 for(const p of ppu){p.t+=.068;if(p.t>=1){const[x,y]=bucketAt(p.target);if(dust.length<76)dust.push({x,y,dx:(Math.random()-.5)*15,t:0,fill:p.fill})}}
 ppu=ppu.filter(p=>p.t<1);for(const p of dust)p.t+=.11;dust=dust.filter(p=>p.t<1);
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
$('level').onclick=()=>modal('choose');$('pause').onclick=()=>modal('pause');$('reset').onclick=()=>modal('reset');$('back').onclick=play;$('sound').onclick=()=>{vol=!vol;if(vol){audio();blip(true)}update();save()};
$('hint').onclick=()=>{if(mode!=='play')return;blink=hint(g,art);update();if(blink<0){ttl=100;$('stats').textContent='Дождись, пока открывается новый цвет.'}};
$('go').onclick=()=>{if(mode==='win'){if(level<9){load(level+1);play()}else modal('choose')}else if(mode==='blocked'||mode==='reset')reset();else if(g.status!=='play')result();else play()};
d.addEventListener('cancel',e=>{e.preventDefault();if(g.status==='play')play()});
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
for(const e of ['pagehide','blur'])window.addEventListener(e,suspend);
for(const e of ['pageshow','focus'])window.addEventListener(e,resume);
document.addEventListener('freeze',suspend);document.addEventListener('resume',resume);
load(Math.max(0,Math.min(9,+old.g?.level||0)),true);
if(!old.g)modal('intro');else if(g.status!=='play')result();else play();
arm();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.error);
