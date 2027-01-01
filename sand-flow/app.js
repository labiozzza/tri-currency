import './sfx.js';
import {start,launch,step,hint,pos,COLUMNS,TRACK,plan} from './engine.js';
import {mix,clamp,ease,belt,entering,exitDuration,exiting,queueAdvance,queuePose,settle} from './motion.js?v=sand-detail-12';
import {samplePhoto,makePhoto,photoPreview,safeTexture,decodedPhoto,forgetPhoto} from './photo.js?v=sand-detail-12';
const $=id=>document.getElementById(id), stage=$('stage'),d=document.querySelector('dialog'), canvas=document.querySelector('canvas');let c=canvas.getContext('2d');
const W=440,H=650, size=7.5, X=70,Y=41, baseY=Y+COLUMNS*size, r=window.devicePixelRatio||1;canvas.width=W*Math.min(r,3);canvas.height=H*Math.min(r,3);c.scale(Math.min(r,3),Math.min(r,3));

// Safari <16 lacks container-relative units: measure the real game slot.
if(!window.CSS||!CSS.supports('width','1cqw')){
 const slot=document.querySelector('#stage-slot'),surface=document.querySelector('#stage');
 const fitLegacy=()=>{const w=slot.clientWidth,h=slot.clientHeight;if(!w||!h)return;const width=Math.floor(Math.min(w,h*(440/650),Infinity));if(width<1)return;surface.style.width=width+'px';surface.style.height=(width/(440/650))+'px';};
 if(typeof ResizeObserver==='function')new ResizeObserver(fitLegacy).observe(slot);
 window.addEventListener('resize',fitLegacy);window.addEventListener('orientationchange',fitLegacy);window.addEventListener('pageshow',fitLegacy);
 window.visualViewport?.addEventListener('resize',fitLegacy);fitLegacy();
}

const BUILD='12 · HD';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const key='sand-flow-v1', timedKey='sand-flow-timed-v1', modeKey='sand-flow-game-mode-v1';
const read=(k=key)=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};
let timed=read(modeKey).timed===true;
const old=read(timed?timedKey:key);
const normalState=read(key), timedState=read(timedKey);
let records=timedState.records&&typeof timedState.records==='object'?timedState.records:{};
const labelTime=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
const duration=(art,cups,pal)=>1000*Math.max(55,Math.ceil(22+cups.length*3.2+pal.length*2.5+art.reduce((a,l)=>a+l.length,0)/160));
let guide=false,texture=null,activeRaster=null,appearance='mosaic';
let level=0,unlocked=Math.max(0,Math.min(9,Math.max(+normalState.unlocked||0,+timedState.unlocked||0))),g,art,cups,name,pal,ppu=[],last=0,acc=0,frame=0,mode='intro',blink=-1,ttl=0,vol=!!old.vol,visible=!document.hidden,visual=0,dust=[];
let heights=[],previous=[],shifts=[],fading=new Map(),fills=new Map(),nextSandSound=0;
const ids=Array.from({length:10},(_,i)=>i);
const file=i=>new URL(`./levels/${i+1}.json`,import.meta.url);
const levels=await Promise.all(ids.map(i=>fetch(file(i)).then(r=>{if(!r.ok)throw new Error('Level asset unavailable');return r.json()})));
const albumKey='sand-flow-photos-v1', maxPhotos=6;
const parse=(k,v)=>{try{return JSON.parse(localStorage.getItem(k))??v}catch{return v}};
const valid=x=>x&&Number.isSafeInteger(x.id)&&x.id>=10&&x.art?.length===40&&x.pal?.length>=1&&x.pal?.length<=9&&x.pal.every(v=>/^#[0-9a-f]{6}$/i.test(v))&&x.art.every(a=>a.length===40&&a.every(c=>Number.isInteger(c)&&c>=0&&c<x.pal.length))&&Array.isArray(x.cups);
const rawAlbum=parse(albumKey,[]);
let album=(Array.isArray(rawAlbum)?rawAlbum:[]).filter(valid).slice(0,maxPhotos).map(x=>safeTexture(x.texture)?x:{...x,texture:undefined}),pending=null,draft=null,deleting=-1,revision=0,samples=new Map();
for(const item of album)levels[item.id]=item;
const photoRun=i=>'sand-flow-photo-run-'+i;
const timedRun=i=>'sand-flow-timed-run-'+i;
const modeState=()=>read(timed?timedKey:key);
const marks=['●','■','▲','◆','✚','⬟','✦','♥','◎'];
const save=()=>{if(!g)return;try{
 if(timed){localStorage.setItem(timedKey,JSON.stringify({g,unlocked,vol,records}));localStorage.setItem(timedRun(level),JSON.stringify(g))}
 else{localStorage.setItem(key,JSON.stringify({g,unlocked,vol}));if(level>=10)localStorage.setItem(photoRun(level),JSON.stringify(g))}
 localStorage.setItem(modeKey,JSON.stringify({timed}));
 }catch{}};
function load(i,restore=false){
 level=i;({art,pal,cups,name}=levels[i]);texture=safeTexture(levels[i].texture)?levels[i].texture:null;
 appearance=texture?levels[i].appearance??'natural':'mosaic';guide=false;activeRaster=null;
 if(texture){const wanted=texture;void decodedPhoto(wanted).then(img=>{if(texture===wanted)activeRaster=img})}
 g=start(i,art,cups);
 const active=modeState().g;
 const s=timed?parse(timedRun(i),active):i>=10?parse(photoRun(i),active):active;
 if(restore&&s?.level===i&&s.h?.length===COLUMNS&&s.lanes?.length===4&&Array.isArray(s.track)&&s.h.every((h,j)=>Number.isInteger(h)&&h>=0&&h<=art[j].length))g=s;
 if(timed){
  const limit=duration(art,cups,pal),t=g.timer;
  g.timer=t&&Number.isFinite(t.limit)&&t.limit>0&&Number.isFinite(t.remaining)?{limit:t.limit,remaining:Math.max(0,Math.min(t.limit,t.remaining))}:{limit,remaining:limit};
  if(g.status==='play'&&g.timer.remaining<=0)g.status='timeout';
 }else delete g.timer;
 visual=0;resetMotion();blink=-1;update();
}
const colorCache=new Map();
const color=(k,t=0)=>{const h=pal[k], id=h+':'+t; if(colorCache.has(id))return colorCache.get(id); const val= '#'+[1,3,5].map(i=>{const q=parseInt(h.slice(i,i+2),16);return Math.round(t<0?q*(1+t):q+(255-q)*t).toString(16).padStart(2,'0')}).join('');if(colorCache.size<10000)colorCache.set(id,val);return val};
function legacyRoundRect(ctx,x,y,w,h,r){
 if(typeof ctx.roundRect==='function'){ctx.roundRect(x,y,w,h,r);return;}
 const x2=x+w,y2=y+h,l=Math.min(x,x2),t=Math.min(y,y2),right=Math.max(x,x2),bottom=Math.max(y,y2);
 r=Math.max(0,Math.min(Number(r)||0,(right-l)/2,(bottom-t)/2));
 if(!r){ctx.rect(l,t,right-l,bottom-t);return;}
 ctx.moveTo(l+r,t);ctx.arcTo(right,t,right,bottom,r);ctx.arcTo(right,bottom,l,bottom,r);ctx.arcTo(l,bottom,l,t,r);ctx.arcTo(l,t,right,t,r);ctx.closePath();
}
function box(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();legacyRoundRect(c,x,y,w,h,r);c.fill()}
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
  const surfaceY=-5.2+(1-fill)*1.1;oval(0,surfaceY,hw,2.78,color(k,-.04));
  for(let i=0;i<27;i++){const xx=((i*17)%41-20)*hw/20, yy=(((i*11)%21)-10)/4.2;
   if((xx/hw)**2+(yy/2.69)**2<.85)oval(xx,surfaceY-.1+yy,.6,.4,color(k,i%2?.45:-.37));}
 }
 word(marks[k],0,8,11,color(k,-.73));if(met){box(-19,16.5,38,14,6,'#21172f');word(met,0,27,11,'#fff4dc');}
 c.restore();
}
const sandSfx=window.GameSFX.create(['launch','sand','blocked','win','timeout'],{enabled:()=>vol&&!document.hidden,volume:.60});
function blip(cue){sandSfx.play(cue)}
function beltPose(b,f=0){return belt(pos(g,b)+f)}
function rememberExit(b){
 if(fading.has(b.id))return;
 const elapsed=24-b.out;
 fading.set(b.id,{b,t:visual-elapsed,from:belt(pos(g,b)-elapsed)});
}
function resetMotion(){
 heights=[...g.h];previous=[...g.h];shifts=Array(g.lanes.length).fill(-1e6);ppu=[];dust=[];
 fading=new Map();fills=new Map();nextSandSound=visual;
 for(const b of g.track){if(b.out)rememberExit(b);fills.set(b.id,{at:b.fill,old:b.fill})}
}
function bucketAt(b,f=0){
 const exit=fading.get(b.id);
 if(exit)return exiting(exit.from,visual-exit.t+f);
 if(b.in)return entering(b.lane,beltPose(b,f),24-b.in+f);
 return beltPose(b,f);
}
function mouth(b,f=0){
 const p=bucketAt(b,f);return {x:p.x,y:p.y-5.2*p.scale};
}
const boardLayer=document.createElement('canvas'),sampleScale=Math.min(r,3);
boardLayer.width=W*sampleScale;boardLayer.height=H*sampleScale;const q=boardLayer.getContext('2d');q.scale(sampleScale,sampleScale);q.imageSmoothingQuality='high';
let boardSig='', boardLevel=-1, boardRaster=null, boardGuide=false;
const grains=document.createElement('canvas');grains.width=grains.height=600;const gc=grains.getContext('2d',{alpha:false});
const furniture=document.createElement('canvas');furniture.width=880;furniture.height=1300;
let placed=false, boardMoving=false;
function staticScene(){
 if(placed)return;
 placed=true;const real=c;c=furniture.getContext('2d');c.scale(2,2);
 box(0,0,W,H,18,grad(0,0,W,H,'#2d2347','#442d4b'));
 box(42,15,356,350,19,'#524166');box(55,25,330,329,17,'#1d192c');box(61,33,318,317,12,'#120f22');
 let seed=5;
 for(let i=0;i<170;i++){seed=(seed*3691+823)%65521;const x=63+seed%312,y=37+((seed*19)%307);oval(x,y,.65,.65,'#a98fb72a')}
 for(let x=0;x<374;x+=16)oval(30+x,372,1.15,1.15,'#886a9c');
 box(38,372,364,69,27,'#1a152a');box(44,378,352,56,24,'#6f557e');box(49,383,342,46,23,'#362743');box(59,396,322,17,8,'#4d3a56');
 // A lower return lane and upper loading lane share the two rounded turns.
 box(61,416,318,8,4,'#22192d7a');box(380,379,60,17,6,'#514164');
 box(33,432,374,5,2,'#aa8b9b');box(34,437,372,3,1,'#58455e');
 for(let i=0;i<4;i++){const x=54+i*111;box(x-46,479,92,143,13,'#272039');box(x-43,482,86,58,10,'#503b60')}
 word('ПОДАЙ ВЁДРА',220,465,12,'#ceaeca');word('ЦВЕТ К ЦВЕТУ',220,636,10,'#bca3b9');
 c=real;
}
function picture(f){
 const raster=guide?null:activeRaster;
 const exact=!!raster&&appearance==='natural',surface=exact?raster:grains,rate=surface.width/(COLUMNS*size);
 if(boardLevel!==level||boardRaster!==raster||boardGuide!==guide){
  boardLevel=level;boardRaster=raster;boardGuide=guide;boardSig='';
  canvas.dataset.appearance=guide?'colors':raster?appearance:'mosaic';
  canvas.dataset.photoResolution=raster?String(raster.width):guide||texture?'40':'';
  $('colors').title=raster?'Показать сетку цветов вёдер (40 × 40)':'Переключить иллюстрацию и точные цвета песка';
  if(!exact){
  if(raster){gc.imageSmoothingEnabled=true;gc.imageSmoothingQuality='high';gc.drawImage(raster,0,0,600,600)}
  const px=raster?gc.getImageData(0,0,600,600):gc.createImageData(600,600),d=px.data,rgb=pal.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const weights=new Float32Array(rgb.length);
  const sample=(x,y)=>art[Math.max(0,Math.min(39,x|0))][Math.max(0,Math.min(39,y|0))];
  for(let y=0;y<600;y++)for(let x=0;x<600;x++){
   let n=(Math.imul(x+1,1597334677)^Math.imul(y+1,229028971));n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=(n^(n>>>12))>>>0;const u=(n%128)/128;
   const da=((n>>>11)%11-5)*.059,db=((n>>>18)%11-5)*.059;
   const i=(y*600+x)*4;
   if(raster){
    const amount=appearance==='sand'?15:6.5,j=(u-.48)*amount+(u>.97?amount*.25:0);
    d[i]+=j;d[i+1]+=j;d[i+2]+=j;
   }else{
    if(guide){const v=rgb[art[x/15|0][y/15|0]],j=(u-.5)*10;d[i]=v[0]+j;d[i+1]=v[1]+j;d[i+2]=v[2]+j;d[i+3]=255;continue}
    const fx=clamp((x+.5)/15-.5,0,39),fy=clamp((y+.5)/15-.5,0,39),xx=fx|0,yy=fy|0;
    const tx=fx-xx,ty=fy-yy;
    weights.fill(0);
    // Smooth a narrow neighborhood around the original cell boundaries, then
    // sharpen the color masks so the artwork stays crisp, not pixel-blocky.
    for(let oy=-1;oy<=2;oy++)for(let ox=-1;ox<=2;ox++){
     const dist=(ox-tx)**2+(oy-ty)**2,w=Math.exp(-dist/0.57);
     weights[sample(xx+ox,yy+oy)]+=w;
    }
    let total=0;
    for(let z=0;z<weights.length;z++){weights[z]**=4.2;total+=weights[z]}
    const glow=1-Math.min(1,Math.hypot((x-245)/430,(y-205)/470));
    const grain=(u-.5)*10+(u>.985?5:0),ambient=8*glow-5;
    for(let z=0;z<3;z++){
     let value=0;
     for(let k=0;k<rgb.length;k++){
      let v=rgb[k][z],w=weights[k]/total;
      // First sun: warm light and deep blue sky; no gameplay colors/plan change.
      if(level===0){
       const shine=k===1?0.19*glow:k===0?0.09*glow:0.08*glow;
       v=v+(255-v)*shine-(1-glow)*(k===0?10:6);
      }
      value+=v*w;
     }
     d[i+z]=value+grain+ambient;
    }
    d[i+3]=255;
   }
  }
  gc.putImageData(px,0,0);
  if(level===0&&!raster&&!guide){
   // Illustrated sun over the original puzzle grid. The exact cell mask is
   // still available from the color guide, and the solver uses only art/cups.
   gc.save();gc.clearRect(0,0,600,600);
   const sky=gc.createLinearGradient(0,0,600,600);sky.addColorStop(0,'#51b8ff');sky.addColorStop(.55,'#0089ff');sky.addColorStop(1,'#0066c8');
   gc.fillStyle=sky;gc.fillRect(0,0,600,600);
   const warm=gc.createLinearGradient(150,70,480,550);warm.addColorStop(0,'#ffc57a');warm.addColorStop(.38,'#ff8b2a');warm.addColorStop(1,'#e95100');
   const moss=gc.createLinearGradient(0,30,600,580);moss.addColorStop(0,'#c9df9d');moss.addColorStop(1,'#80a65c');
   function sunShape(){gc.fillStyle=warm;gc.strokeStyle=moss;gc.lineWidth=10;gc.lineJoin='round';gc.stroke();gc.fill()}
   for(let k=0;k<8;k++){
    const a=k*Math.PI/4-Math.PI/2,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
    gc.beginPath();gc.moveTo(300+ux*288,300+uy*288);
    gc.quadraticCurveTo(300+ux*262+vx*23,300+uy*262+vy*23,300+ux*194+vx*43,300+uy*194+vy*43);
    gc.quadraticCurveTo(300+ux*187,300+uy*187,300+ux*194-vx*43,300+uy*194-vy*43);
    gc.quadraticCurveTo(300+ux*262-vx*23,300+uy*262-vy*23,300+ux*288,300+uy*288);gc.closePath();sunShape();
   }
   gc.beginPath();gc.arc(300,300,151,0,Math.PI*2);sunShape();
   const light=gc.createRadialGradient(245,243,0,300,300,151);light.addColorStop(0,'#ffe0aa78');light.addColorStop(.8,'#ff900000');light.addColorStop(1,'#d44c0015');
   gc.fillStyle=light;gc.fill();
   // Fine sand grain, not square pixels or heavy poster noise.
   const grain=gc.getImageData(0,0,600,600);for(let i=0;i<grain.data.length;i+=4){const hash=Math.imul(i+11,0x45d9f3b)>>>0,j=(hash%13-6)*0.54;for(let z=0;z<3;z++)grain.data[i+z]+=j}
   gc.putImageData(grain,0,0);gc.restore();
  }
  }
 }
 const moving=boardMoving&&!reduced.matches,sig=level+':'+g.left+':'+moving;
 if(!moving&&sig===boardSig)return;
 boardSig=sig;q.clearRect(0,0,W,H);
 const hpx=heights.map((h,i)=>mix(previous[i],h,f)*size);
 for(let x=0;x<COLUMNS;x++){
  const h=hpx[x];if(h<.04)continue;
  const dx=x*size,y=baseY-h,k=art[x][0];
  const left=hpx[x-1]??h,right=hpx[x+1]??h;
  if(g.left<1600&&Math.max(Math.abs(left-h),Math.abs(right-h))>1.5){
   for(let j=0;j<3;j++){
    const adjacent=j===0?left:j===2?right:h;
    const edge=clamp((adjacent-h)*.13,-2.4,2.4);
    const sh=Math.max(.04,h+edge),sx=dx+j*2.5;
    q.drawImage(surface,sx*rate,0,2.5*rate,Math.min(surface.height,h*rate),X+sx,baseY-sh,2.5,sh);
   }
  }else q.drawImage(surface,dx*rate,0,size*rate,Math.min(surface.height,h*rate),X+dx,y,size,h);
  if(g.left<1600)for(let j=0;j<(raster?3:6);j++){
   const dot=(x*441+j*47)%101,ex=X+dx+dot%14*.5,ey=y-((dot*37)%30)/13;
   const side=j%2===0?(hpx[x-1]??h):(hpx[x+1]??h),fan=clamp((h-side)/25,0,1);
   q.fillStyle=color(k,(dot%15-6)/30);
   q.fillRect(ex+(j%2===0?-1:1)*fan*((dot%9)/6),ey+fan*((dot%6)/6),.48+(dot%4)*.15,.52+(dot%3)*.12);
  }
 }
}
function drawQueue(f){
 for(const [i,l] of g.lanes.entries()){
  const x=54+i*111,age=visual-shifts[i]+f;
  if(blink===i)box(x-43,482,86,58,10,'#775475');
  if(!l.length){c.globalAlpha=ease(age/14);word('·',x,526,24,'#755a84');c.globalAlpha=1;continue}
  for(let j=Math.min(3,l.length-1);j>=0;j--){
   const to=queuePose(i,j),from=queuePose(i,j+1),p=queueAdvance(from,to,age),cup=l[j];
   c.globalAlpha=j===3?mix(.14,1,p.t):1;
   const sway=Math.sin(p.t*Math.PI)*(j===0?2:.8);
   bucket(cup.color,p.x,p.y-sway,p.scale,0);
   if(j===0){
    c.globalAlpha=1-p.t;word(cup.cap,p.x+26*p.scale,p.y+3,9,'#f0e3ed');
    c.globalAlpha=p.t;word(cup.cap,p.x,p.y+27*p.scale,10);
   } else word(cup.cap,p.x+26*p.scale,p.y+3,9,'#f0e3ed');
  }
  c.globalAlpha=1;if(l.length>4)word('+'+(l.length-4),x,616,9,'#b8a1c0');
 }
}
function render(f=0){
 staticScene();c.clearRect(0,0,W,H);c.drawImage(furniture,0,0,W,H);
 word(name.toUpperCase(),220,23,11,'#dcc3d7');
 picture(f);c.drawImage(boardLayer,0,0,W,H);
 for(let i=0;i<32;i++){
   const p=belt(g.phase+f+i*180/32);oval(p.x,p.y+6,.95,.55,'#aa88b38c');
 }
 for(let j=0;j<g.max;j++){const {x,y}=beltPose({slot:j},f);oval(x,y,11,2.2,'#b897c23f')}
 drawQueue(f);
 const buckets=[...g.track,...[...fading.values()].map(a=>a.b).filter(b=>!g.track.includes(b))];
 for(const b of buckets){
  const p=bucketAt(b,f),v=fills.get(b.id),n=v?mix(v.old,v.at,f):b.fill,shown=Math.min(b.fill,Math.round(n));
  if(p.x>W+22)continue;
  bucket(b.color,p.x,p.y,p.scale,n/b.cap,shown+'/'+b.cap);
 }
 for(const p of ppu){
  const t=(p.age+f)/p.span;if(t<0||t>=1)continue;
  const lip=mouth(p.target,f),lead=ease((t-.51)/.49),arc=Math.sin(t*Math.PI);
  const x=mix(mix(p.x,p.aim,t)+p.dx*arc,lip.x+p.land,lead);
  const y=mix(p.y,lip.y,.15*t+.85*t*t);
  c.globalAlpha=mix(.78,1,ease(t/.2));
  oval(x,y,p.sz,p.sz*(1+t*.52),p.fill);
  if(p.trail&&t>.3){c.globalAlpha=.40;oval(x-p.dx*.06,y-2.2,p.sz*.63,p.sz*.61,p.fill);c.globalAlpha=.22;c.strokeStyle=p.fill;c.lineWidth=.65;c.beginPath();c.moveTo(x-p.dx*.16,y-5*(1-t));c.quadraticCurveTo(x-p.dx*.08,y-2,x,y);c.stroke()}
 }
 for(const p of dust){
  const age=p.age+f,fade=1-clamp(age/p.span);c.globalAlpha=fade*fade;oval(p.x+p.dx*age,p.y-p.lift*age+.12*age**2,p.sz,p.sz*.85,p.fill);
 }
 c.globalAlpha=1;
 const u=reduced.matches?0:visual+f, cat=$('cat');
 cat.style.setProperty('--x',`${18+((Math.sin(u/210)+1)/2)*56}%`);
 const face=Math.cos(u/210);if(Math.abs(face)>.045)cat.style.setProperty('--face',face>=0?1:-1);
 const img=cat.firstElementChild,src=u?`cat/run-${Math.floor(u/5)%5}.png`:'cat/idle-0.png';
 if(!img.src.endsWith(src))img.src=src;
}
function updateTimer(){
 const b=$('timer-hud'),t=g?.timer;
 b.hidden=!timed||!t;if(!t||!timed)return;
 const text='⏱ '+labelTime(t.remaining);if(b.textContent!==text)b.textContent=text;
 b.classList.toggle('urgent',t.remaining<=15000);
 b.setAttribute('aria-label','Осталось '+labelTime(t.remaining));
}
function advanceTimer(elapsed){
 if(!timed||!g.timer||g.status!=='play')return;
 // The counter measures active gameplay only; lifecycle events reset last.
 // A suspended/throttled frame cannot cost more than one second.
 g.timer.remaining=Math.max(0,g.timer.remaining-Math.min(1000,Math.max(0,elapsed)));
 updateTimer();
 if(g.timer.remaining<=0){g.status='timeout';result()}
}
function update(){
 updateTimer();$('colors').hidden=false;
 $('colors').setAttribute('aria-pressed',String(guide));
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
  const b=document.createElement('button'),thumb=document.createElement('canvas');thumb.width=thumb.height=40;photoPreview(thumb,photo,true);
  b.append(thumb,document.createTextNode(photo.name));b.onclick=()=>{load(photo.id,true);g.status==='play'?play():result()};
  const rm=document.createElement('button');rm.textContent='×';rm.setAttribute('aria-label','Удалить '+photo.name);rm.onclick=()=>{deleting=photo.id;modal('delete')};
  card.append(b,rm);row.append(card);
 }
}
function clearDraft(){pending=draft=null;samples.clear();revision++;$('photo-file').value='';$('photo-settings').hidden=true}
function openImport(){
 clearDraft();$('photo-colors').value='5';$('photo-count').value='5';$('photo-fit').value='fit';$('photo-look').value='natural';$('photo-status').textContent='«Почти фото» до 960 × 960. Старые загрузки не увеличатся: выбери исходное фото ещё раз. Оригинал остаётся на устройстве.';
 modal('upload');
}
async function importPreview(){
 const id=++revision,amount=+$('photo-colors').value;$('photo-count').value=String(amount);draft=null;$('go').disabled=true;
 if(!pending){$('photo-settings').hidden=true;return}
 try{
  const fit=$('photo-fit').value;if(!samples.has(fit))samples.set(fit,samplePhoto(pending,fit));
  const pixels=await samples.get(fit);if(id!==revision)return;
  const result=await makePhoto(pixels,amount,$('photo-look').value);if(id!==revision)return;
  draft=result;$('photo-settings').hidden=false;photoPreview($('photo-preview'),draft);
  $('swatches').replaceChildren(...draft.pal.map(c=>{const e=document.createElement('span');e.style.background=c;return e}));
  const raster=await decodedPhoto(result.texture);if(id!==revision)return;
  const px=raster?.width??40;
  $('photo-status').textContent=px+' × '+px+' · цветов вёдер: '+result.pal.length+'. Фото остаётся на устройстве.';
  $('go').disabled=false;
 }catch(e){if(id!==revision)return;$('photo-settings').hidden=true;$('photo-status').textContent=e.message||'Не удалось открыть картинку.'}
}
function createPhoto(){
 if(mode!=='upload'||!draft||album.length>=maxPhotos)return;
 let id=10;while(levels[id])id++;
 const photo={...draft,id,name:'Моя картина '+(id-9),cups:plan(draft.art,id)};
 const next=[...album,photo];
 try{localStorage.setItem(albumKey,JSON.stringify(next));localStorage.removeItem(photoRun(id));localStorage.removeItem(timedRun(id));delete records[id]}catch{$('photo-status').textContent='Не хватает места на устройстве. Удали одну картину и попробуй снова.';return}
 album=next;levels[id]=photo;boardLevel=-1;
 clearDraft();load(id);play();
}
function removePhoto(){
 if(deleting<10||!levels[deleting])return;
 const next=album.filter(x=>x.id!==deleting);
 try{localStorage.setItem(albumKey,JSON.stringify(next));localStorage.removeItem(photoRun(deleting));localStorage.removeItem(timedRun(deleting));delete records[deleting]}catch{return}
 if(!timed){const saved=read(timedKey);if(saved.records){delete saved.records[deleting];try{localStorage.setItem(timedKey,JSON.stringify(saved))}catch{}}}
 forgetPhoto(levels[deleting].texture);album=next;delete levels[deleting];
 if(level===deleting)load(Math.min(unlocked,9));
 deleting=-1;modal('choose');
}
function changeDifficulty(want){
 if(timed===want)return;
 const reason=mode,previous=level;save();timed=want;
 const next=modeState(),i=Number(next.g?.level);
 load(Number.isInteger(i)&&levels[i]?i:previous,true);
 modal(reason);
}
function modeControls(reason){
 const controls=$('timer-options');controls.hidden=!['intro','pause','choose'].includes(reason);
 if(controls.hidden)return;
 const normal=$('untimed-mode'),rush=$('timed-mode');
 normal.setAttribute('aria-pressed',String(!timed));rush.setAttribute('aria-pressed',String(timed));
 $('mode-info').textContent=timed?'Время идёт только в игре. Максимум для этой картины: '+labelTime(g.timer.limit)+(Number.isFinite(records[level])?' · Рекорд: '+labelTime(records[level]):'')+'.':'Без ограничения времени. Прогресс режима сохраняется отдельно.';
}
async function sharePlay(button,message){
 try{if(navigator.share){await navigator.share({title:'Игры Свята',text:message,url:location.href});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(message+' '+location.href);button.textContent='Скопировано';setTimeout(()=>button.textContent='Поделиться результатом',1800)}catch{button.textContent='Не удалось скопировать'}
}
function followOffer(game){
 const box=document.createElement('aside');box.className='follow-offer';
 const key='follow-dismissed-'+game;try{box.hidden=localStorage.getItem(key)==='1';if(box.hidden)box.dataset.dismissed='1'}catch{}
 const a=document.createElement('a');a.href='https://www.instagram.com/bysviat/';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Ещё разработки и разборы · @bysviat';
 const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Скрыть предложение');x.onclick=()=>{box.hidden=true;box.dataset.dismissed='1';try{localStorage.setItem(key,'1')}catch{}};
 box.append(a,x);return box;
}
function modal(reason){
 if(!d.querySelector('.follow-offer'))d.append(followOffer('sand-flow'));
 const follow=d.querySelector('.follow-offer');follow.hidden=reason!=='win'||follow.dataset.dismissed==='1';
 
 let share=$('share-result');if(!share){share=document.createElement('button');share.id='share-result';share.type='button';share.textContent='Поделиться результатом';d.append(share)}
 share.hidden=reason!=='win';share.onclick=()=>sharePlay(share,'Песочный поток · '+name+'. Игры Свята.');
 
 d.dataset.kind=reason;
 sandSfx.loop('sand',false);if(!['win','blocked','timeout'].includes(reason))sandSfx.stopAll();mode=reason;last=acc=0;
 const prompts={intro:['Песочный поток','Нажимай верхние вёдра. На ленте мало мест: ведро забирает только свой цвет и уходит, когда наполнится. Очисти картину целиком.','Играть'],pause:['Пауза','Партия сохранена на этом устройстве.','Продолжить'],reset:['Начать заново?','Сбросится только текущая картина.','Заново'],blocked:['Лента перегружена','Ни одно ведро не подходит к песку на нижнем крае. При новом запуске начни с открытого цвета.','Заново'],timeout:['Время вышло!','Не удалось очистить картину вовремя. Попробуй снова или выбери спокойный режим в меню уровней.','Заново'],win:[level===9?'Все картины очищены!':'Картина очищена!',name+(timed&&g.timer?' · Время '+labelTime(g.timer.limit-g.timer.remaining):''),level>=9?'К уровням':'Дальше'],choose:['Галерея','Выбери готовую или создай свою.','Закрыть'],upload:['Своя картина','Сделай головоломку из фото.','Создать и играть'],delete:['Удалить картину?','Мозаика и её партия будут удалены с устройства.','Удалить']};
 modeControls(reason);const build=$('build-info');build.hidden=!['intro','pause'].includes(reason);$('version').textContent='Версия '+BUILD;
 const detail=$('current-photo-detail');detail.hidden=reason!=='pause'||level<10;
 if(!detail.hidden){
  const px=activeRaster?.width??40;
  detail.textContent=guide?'Включена сетка цветов 40 × 40. Выключи ▧ для просмотра фото.'
   :'Эта картина: '+px+' × '+px+'. Старые загрузки не увеличиваются автоматически.';
 }
 const v=prompts[reason];$('back').hidden=!['reset','upload','delete'].includes(reason);$('go').disabled=reason==='upload'&&!draft;d.querySelector('h1').textContent=v[0];d.querySelector('p').textContent=v[1];$('go').textContent=v[2];$('choices').replaceChildren();
 $('personal').hidden=reason!=='choose';$('importer').hidden=reason!=='upload';
 if(reason==='choose'){
  personalList();
  for(const i of ids){const b=document.createElement('button');const im=document.createElement('img');im.src=`./levels/${i+1}.png`;im.alt='';const label=document.createElement('span');label.textContent=''+(i+1);b.append(im,label);b.setAttribute('aria-label',`Уровень ${i+1}: ${levels[i].name}`);b.title=levels[i].name;b.disabled=i>unlocked;b.onclick=()=>{boardSig='';load(i,timed);g.status==='play'?play():result()};$('choices').append(b)}
 }
 save();if(!d.open)d.showModal();
}
function play(){if(d.open)d.close();mode='play';last=acc=0;save();arm()}
function reset(){boardSig='';load(level);play()}
function result(){if(g.status==='win'){
 if(level<10)unlocked=Math.max(unlocked,Math.min(9,level+1));
 if(timed&&g.timer){const spent=Math.round(g.timer.limit-g.timer.remaining);if(!Number.isFinite(records[level])||spent<records[level])records[level]=spent}
 blip('win');modal('win')
 }else if(g.status==='blocked'){blip('blocked');modal('blocked')}else if(g.status==='timeout'){blip('timeout');modal('timeout')}}
function add(lane){if(mode!=='play')return;if(launch(g,lane)){shifts[lane]=visual;blink=-1;blip('launch');update();save()}else{blip('blocked');ttl=40;$('stats').textContent='Лента занята — дождись свободного места'}}
function captures(i,y,b){
 const pipe=baseY-size*.15, detail=reduced.matches?1:3;
 for(let j=0;j<detail&&ppu.length<480;j++){
  const span=12+Math.random()*5.5,age=-1.8*j*Math.random();
  ppu.push({x:X+i*size+size*.5+(Math.random()-.5)*6,y:pipe,age,span,aim:mouth(b,span).x,
   land:(Math.random()-.5)*11,dx:(Math.random()-.5)*13,fill:color(b.color,Math.round((Math.random()-.34)*31)/59),
   sz:.49+Math.random()*.69,trail:j===0,target:b,impact:j===0});
 }
 nextSandSound=visual+8
}
function tick(){
 const n=g.left,t=g.track.length;
 step(g,art,captures);sandSfx.loop('sand',mode==='play'&&visual<nextSandSound);
 for(const b of g.track)if(b.out)rememberExit(b);
 previous=heights;
 heights=g.h.map((goal,x)=>reduced.matches?goal:settle(previous[x],goal));
 const moving=heights.some((x,i)=>x!==g.h[i]);boardMoving=moving||previous.some((x,i)=>x!==heights[i]);
 for(const b of new Set([...g.track,...[...fading.values()].map(x=>x.b)])){
  const seen=fills.get(b.id)?.at||0;fills.set(b.id,{old:seen,at:reduced.matches?b.fill:settle(seen,b.fill,.185)});
 }
 for(const p of ppu){
  p.age++;
  if(p.age>=p.span&&p.impact&&dust.length<82){
   const {x,y}=mouth(p.target);
   dust.push({x:x+p.land,y,dx:(Math.random()-.5)*1.6,lift:1.12+Math.random()*.68,age:0,span:7+Math.random()*3,sz:.61+Math.random()*.57,fill:p.fill});
  }
 }
 ppu=ppu.filter(p=>p.age<p.span);
 canvas.dataset.falling=String(ppu.filter(p=>p.age/p.span>.44).length);
 for(const p of dust)p.age++;dust=dust.filter(p=>p.age<p.span);
 for(const [id,exit] of fading)if(visual-exit.t>exitDuration+1){fading.delete(id);fills.delete(id);}
 if(g.left!==n||g.track.length!==t)update();
 if(ttl&&!--ttl)update();
 if(g.ticks%120===0&&g.status==='play')save();
 if(g.status==='blocked'||g.status==='win'&&!fading.size&&!ppu.length)result();
}
let offlineDialogWasOpen=false;
function loop(now){frame=0;if(!visible)return;
 // The readiness dialog must freeze the same run, including the timed mode.
 // Do not change play/pause state, spend timer time, or allow a result modal
 // to rise above the readiness dialog while its user is preparing offline.
 if($('offline-ready-dialog')?.open){
  if(!offlineDialogWasOpen){offlineDialogWasOpen=true;sandSfx.stopAll();save()}
  last=acc=0;arm();return;
 }
 if(offlineDialogWasOpen){offlineDialogWasOpen=false;last=acc=0}
 if(mode==='play'){
 if(last){const dt=now-last;acc+=Math.min(45,dt);advanceTimer(dt)}last=now;while(acc>=1000/60&&mode==='play'){acc-=1000/60;visual++;tick()}
 render(acc/(1000/60));
 }else if(!last){last=now;render()}
 arm()}
function arm(){if(visible&&!frame)frame=requestAnimationFrame(loop)}
function suspend(){visible=false;cancelAnimationFrame(frame);frame=last=acc=0;if(g)resetMotion();save();sandSfx.stopAll()}
function resume(){if(document.hidden)return;visible=true;last=acc=0;arm()}
function audio(){sandSfx.unlock()}
for(let i=0;i<4;i++){const b=document.createElement('button');b.style.left=(i*25.22+1.8)+'%';b.onclick=()=>{if(vol)audio();add(i)};$('buttons').append(b)}
$('untimed-mode').onclick=()=>changeDifficulty(false);$('timed-mode').onclick=()=>changeDifficulty(true);$('level').onclick=()=>modal('choose');$('pause').onclick=()=>modal('pause');$('reset').onclick=()=>modal('reset');$('back').onclick=()=>{if(mode==='upload'){clearDraft();modal('choose')}else if(mode==='delete'){deleting=-1;modal('choose')}else play()};$('sound').onclick=()=>{vol=!vol;if(vol)sandSfx.unmute();else sandSfx.mute();update();save()};
$('colors').onclick=()=>{if(mode!=='play')return;guide=!guide;update()};
$('hint').onclick=()=>{if(mode!=='play')return;blink=hint(g,art);update();if(blink<0){ttl=100;$('stats').textContent='Дождись, пока открывается новый цвет.'}};
$('photo-file').onchange=e=>{pending=e.target.files?.[0]||null;samples.clear();importPreview()};$('photo-colors').oninput=importPreview;$('photo-fit').onchange=importPreview;$('photo-look').onchange=importPreview;
$('go').onclick=()=>{if(vol)audio();if(mode==='upload')createPhoto();else if(mode==='delete')removePhoto();else if(mode==='win'){if(level<9){load(level+1,timed);g.status==='play'?play():result()}else modal('choose')}else if(mode==='blocked'||mode==='timeout'||mode==='reset')reset();else if(g.status!=='play')result();else play()};
d.addEventListener('cancel',e=>{e.preventDefault();if(mode==='upload'||mode==='delete')$('back').click();else if(g.status==='play')play()});
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
for(const e of ['gesturestart','gesturechange'])document.addEventListener(e,v=>v.preventDefault(),{capture:true,passive:false});
document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)e.preventDefault()},{capture:true,passive:false});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['+','=','-','0','Add','Subtract'].includes(e.key))e.preventDefault()});
for(const e of ['pagehide','blur'])window.addEventListener(e,suspend);
for(const e of ['pageshow','focus'])window.addEventListener(e,resume);
document.addEventListener('freeze',suspend);document.addEventListener('resume',resume);
const previousLevel=Number(old.g?.level),resumeIndex=Number.isInteger(previousLevel)&&levels[previousLevel]?previousLevel:0;
if(safeTexture(levels[resumeIndex].texture))await decodedPhoto(levels[resumeIndex].texture);
load(resumeIndex,true);
if(!old.g)modal('intro');else if(g.status!=='play')result();else play();
arm();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(console.error);
