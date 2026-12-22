const variants={frost:{goblin:'frost-imp'},ember:{slime:'ember-salamander'},castle:{golem:'castle-construct',goblin:'skeleton'}};
const C={meadow:['#50704e','#56472d','#cd9d62'],forest:['#264745','#23382b','#8b9671'],frost:['#7896a4','#415c6a','#becbd1'],ember:['#654037','#321f2c','#a67858'],castle:['#454566','#201b33','#a59db9']};
const dirt={
 meadow:['#614d38','#b88d61','#c69c69','#f1ca87','#6f5335'],forest:['#202b21','#778664','#8c9069','#c9bb85','#354737'],
 frost:['#2c5670','#9eb8c5','#b2c7d2','#e0eaf1','#627b94'],ember:['#362323','#80594c','#976855','#dfaa80','#492e30'],
 castle:['#363146','#8d839e','#a29ab0','#dfcfe6','#594b69']};
const times={walk:112,idle:240,attack:90,windup:90,strike:80,recover:100,hit:70,defeat:100,heal:100,ultimate:100};
function atlasEntry(entry,state){if(!entry)return null;const states=entry.states??entry.frames??{};const f=states[state+'-cycle']??states[state]??(['windup','strike','recover','attack','hit','heal','ultimate'].includes(state)?states.attack??states.action:null)??states.idle??states.walk??entry.frames??entry.path??entry.file;return Array.isArray(f)?f:[f];}
export async function artLoad(){
 const raw=await fetch('./assets/art.json').then(r=>r.json());const all={...raw.terrain,...raw.backgrounds,...raw.towers,...raw.units,...raw.enemies,...raw.effects,...raw.sprites};
 for(const [k,v] of Object.entries(raw))if(!['terrain','backgrounds','towers','units','enemies','effects','sprites','provenance','version','anchors'].includes(k))all[k]=v;
 const cache=new Map();
 function locate(path){return path.startsWith('assets/')?'./'+path:path.startsWith('./')?path:'./assets/'+path;}
 async function preload(value){if(!value)return;if(Array.isArray(value))return Promise.all(value.map(preload));if(typeof value==='object'){await Promise.all(Object.entries(value).filter(([k])=>!['anchor','generatedSource','provenance'].includes(k)).map(([,v])=>preload(v)));return;}if(!/\.(png|jpe?g|webp)$/i.test(value))return;const url=locate(value);if(cache.has(url))return cache.get(url);const image=new Image();const p=new Promise((resolve,reject)=>{image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Unable to load original art '+url));});cache.set(url,p);image.src=url;await p;cache.set(url,image);}
 await Promise.all(Object.values(all).map(preload));
 function frame(key,state='idle',ms=0,progress=null){const rawEntry=all[key];const entry=typeof rawEntry==='string'?{file:rawEntry}:rawEntry;
 const frames=atlasEntry(entry,state)?.filter(Boolean);if(!frames?.length)return null;const f=frames[progress===null?Math.floor(Math.max(0,ms)/(times[state]??150))%frames.length:Math.min(frames.length-1,Math.floor(Math.max(0,Math.min(1,progress))*frames.length))];const path=typeof f==='string'?f:f.file??f.path??f.src??entry.file??entry.path; if(!path)return null;const image=cache.get(locate(path));if(!(image instanceof HTMLImageElement))return null;const meta=typeof f==='object'&&f!==null?f:{};const rawAnchor=meta.anchor??entry.anchor??[.5,.88];const anchor=Array.isArray(rawAnchor)?rawAnchor:[rawAnchor.x,rawAnchor.y];if(anchor.length!==2||!anchor.every(Number.isFinite))throw Error('Invalid sprite anchor: '+key);return {image,url:locate(path),anchor,crop:meta.rect??meta.crop??null};}
 return {frame};
}
const move=(c,x,y)=>c.moveTo(x,y);const stroke=(c,style,w)=>{c.strokeStyle=style;c.lineWidth=w;c.stroke();};
function dot(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function ellipse(c,x,y,w,h,color){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function draw(c,a,x,y,w,h){const [ax,ay]=a.anchor; const dx=x-w*ax,dy=y-h*ay;if(![dx,dy,w,h].every(Number.isFinite)||w<=0||h<=0)throw Error('Non-finite sprite draw');if(a.crop)c.drawImage(a.image,...a.crop,dx,dy,w,h);else c.drawImage(a.image,dx,dy,w,h);}
function ratio(a){return a.crop?a.crop[2]/a.crop[3]:a.image.naturalWidth/a.image.naturalHeight;}
const branchFX={'archer-rapid':'rapid-arrow','archer-longshot':'piercing-arrow','crystal-frost':'frost-crystal','crystal-burst':'arcane-burst','sun-beam':'sunbeam-ray','sun-nova':'sun-nova-ring','binding-wisp':'vine-bind','spark-wisp':'spirit-spark','healer-monk-heal':'monk-heal-field','caster-monk-heal':'monk-heal-field','caster-monk':'monk-arc-orb','duelist':'duelist-slash','swift-hound':'hound-pounce','guard-hound':'hound-pounce','marksman':'piercing-arrow','skirmisher':'rapid-arrow'};
const branchTravel=new Set(['archer-rapid','archer-longshot','sun-beam','caster-monk','marksman','skirmisher']);
const healType=type=>String(type??'').endsWith('-heal');
const arrowType=type=>['archer','ranger','archer-recruit','ranger-volley','marksman','skirmisher'].includes(type)||String(type??'').startsWith('archer-')||String(type??'').startsWith('archerBarracks-');
export function boardPainter(canvas,art,branches={}){
 const c=canvas.getContext('2d');let aim=[],visibleAim=[],history=new Map(),duelOffsets=new Map(),lastLevel=null,canvasDirty=true,land=null,lastEnemies=new Map(),lastUnits=new Map(),defeated=[];
 new ResizeObserver(()=>{canvasDirty=true;}).observe(canvas);
 function resize(){const b=canvas.getBoundingClientRect();const r=Math.min(2,devicePixelRatio||1);const w=Math.max(600,Math.round(b.width*r)),h=Math.round(w*640/600);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
 function paint(level,g,id,index,paused,selectedHero=null,rallyHero=null,rallyOrder=null,selectedRally=null,freePoint=null){
 if(!level||!g)return;const biome=level.biome??level.chapter,version=level.layoutVersion??g.layoutVersion??1,landKey=String(level.id)+'/'+version,paths=[level.path,...(level.routes??[])].filter(p=>Array.isArray(p?.[0])).filter((x,i,a)=>a.findIndex(v=>JSON.stringify(v)===JSON.stringify(x))===i);if(lastLevel!==landKey){history.clear();duelOffsets.clear();lastEnemies=new Map();lastUnits=new Map();defeated=[];lastLevel=landKey;}if(canvasDirty){resize();canvasDirty=false;}if(canvas.dataset.level!==String(level.id))canvas.dataset.level=String(level.id);const s=canvas.width/600;c.setTransform(s,0,0,s,0,0);
 const time=g.ticks*1000/60;
 if(!land||land.level!==landKey||land.width!==canvas.width){
  const bg=art.frame(biome), tones=dirt[biome]??dirt.meadow;
  const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
  const l=layer.getContext('2d');l.scale(s,s);
  // The arena supplies one continuous full-bleed biome background; logical map art is transparent.
  if(!bg){l.fillStyle=(C[biome]??C.meadow)[0];l.fillRect(0,0,600,640);}
  let seed=(String(level.id).split('').reduce((n,c)=>Math.imul(n,33)+c.charCodeAt(0),0)*17317+44711)>>>0;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  l.lineCap='round';l.lineJoin='round';
  function route(points){l.beginPath();l.moveTo(...points[0]);for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],prev=points[i-1],next=points[i+1];
    const a=Math.hypot(prev[0]-x,prev[1]-y),b=Math.hypot(next[0]-x,next[1]-y);const q=Math.min(13,a/3,b/3);
    l.lineTo(x+(prev[0]-x)*q/a,y+(prev[1]-y)*q/a);
    l.quadraticCurveTo(x,y,x+(next[0]-x)*q/b,y+(next[1]-y)*q/b);
   }l.lineTo(...points.at(-1));}
  l.shadowColor=tones[0]+'70';l.shadowBlur=4*s;for(const points of paths){route(points);stroke(l,tones[0]+'6b',41);}l.shadowBlur=0;
  for(const points of paths){route(points);stroke(l,tones[1]+'e6',36);}
  for(const points of paths){route(points);stroke(l,tones[2]+'d9',31);}
  for(const points of paths){for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],dx=u-x,dy=v-y,d=Math.hypot(dx,dy);
    for(let j=3;j<d;j+=3+rand()*6){
     const k=j/d,offset=(rand()-.5)*30,xx=x+dx*k-dy/d*offset,yy=y+dy*k+dx/d*offset;
     const size=.6+rand()*2.1;ellipse(l,xx,yy,size*(1+rand()),size*.45,(rand()<.56?tones[3]+'62':tones[4]+'4b'));
     if(biome==='castle'&&rand()<.18){l.save();l.translate(xx,yy);l.rotate(rand()*.9-.4);l.fillStyle=tones[3]+'44';l.strokeStyle=tones[4]+'51';l.lineWidth=.8;l.beginPath();l.roundRect(-4,-2,8,4,1.4);l.fill();l.stroke();l.restore();}
    }
   }
  }
  const entries=new Set(),exits=new Set();for(const route of paths){const from=route[0],to=route.at(-1);if(!entries.has(from.join(','))){dot(l,...from,11,'#8b4b43');dot(l,...from,4,'#ffcf9c');entries.add(from.join(','));}if(!exits.has(to.join(','))){dot(l,...to,11,'#32776d');dot(l,...to,4,'#f7f4c5');exits.add(to.join(','));}}
  // Terrain obstacles match their real engine geometry, rather than merely
  // placing decoration on a random valid build site.
  for(const o of level.obstacles??[]){const rect=o.shape==='rect',x=rect?o.x+o.w/2:o.x,y=rect?o.y+o.h/2:o.y,rx=rect?o.w/2:o.r,ry=rect?o.h/2:o.r;if(![x,y,rx,ry].every(Number.isFinite)||rx<=0||ry<=0)continue;l.save();l.translate(x,y);l.fillStyle='#152c2a55';l.beginPath();if(rect)l.roundRect(-rx,-ry,2*rx,2*ry,Math.min(7,rx,ry));else l.ellipse(0,0,rx,ry,0,0,Math.PI*2);l.fill();stroke(l,'#efe2b26a',1.5);
   const colors=biome==='forest'||biome==='meadow'?['#2c4937','#51704a','#779363']:biome==='frost'?['#5c8798','#8eabbf','#d4edf0']:biome==='ember'?['#4f3430','#986249','#d29e6b']:['#42485a','#737686','#abb0c2'];
   l.beginPath();l.moveTo(-rx*.78,ry*.53);l.lineTo(-rx*.64,-ry*.4);l.lineTo(-rx*.13,-ry*.82);l.lineTo(rx*.63,-ry*.62);l.lineTo(rx*.78,ry*.2);l.lineTo(rx*.37,ry*.72);l.closePath();l.fillStyle=colors[0];l.fill();stroke(l,'#1d292966',1.5);
   l.beginPath();l.moveTo(-rx*.61,-ry*.36);l.lineTo(-rx*.1,-ry*.79);l.lineTo(rx*.58,-ry*.55);l.lineTo(rx*.27,ry*.01);l.lineTo(-rx*.31,ry*.14);l.closePath();l.fillStyle=colors[1];l.fill();l.beginPath();l.moveTo(-rx*.09,-ry*.76);l.lineTo(rx*.59,-ry*.53);l.lineTo(rx*.26,-ry*.18);l.lineTo(-rx*.26,-ry*.15);l.closePath();l.fillStyle=colors[2];l.fill();l.restore();}
  land={level:landKey,width:canvas.width,layer};
 }
 c.clearRect(0,0,600,640);c.drawImage(land.layer,0,0,600,640);
 const first=level.path[0],last=level.path.at(-1),current=new Map(g.enemies.map(e=>[e.id,e])),unitsNow=new Map(g.units.map(u=>[u.id,u]));
 const deaths=new Set((g.combat??[]).filter(v=>v.kind==='defeat').map(v=>v.targetId));
 for(const [id,e] of lastEnemies)if(!current.has(id)&&(deaths.has(id)||!(g.combat?.length)&&Math.hypot(e.x-(paths[e.route??0]??paths[0]).at(-1)[0],e.y-(paths[e.route??0]??paths[0]).at(-1)[1])>8)){const key=variants[biome]?.[e.type]??e.type;defeated.push({key,x:e.x,y:e.y,tick:g.ticks,h:e.type==='boss'?95:55});}
 for(const [id,u] of lastUnits)if(!unitsNow.has(id)&&deaths.has(id)){defeated.push({key:art.frame(u.heroClass)?u.heroClass:u.type,x:u.x,y:u.y,tick:g.ticks,h:u.heroId?77:57});}
 lastEnemies=current;lastUnits=unitsNow;defeated=defeated.filter(d=>g.ticks-d.tick<26).slice(-26);
 for(const d of defeated){const a=art.frame(d.key,'defeat',0,Math.min(1,(g.ticks-d.tick)/26));if(a){c.save();c.globalAlpha=.85*(1-(g.ticks-d.tick)/26);draw(c,a,d.x,d.y,d.h*ratio(a),d.h);c.restore();}}
 function portal(at,near,exit){const dx=near[0]-at[0],dy=near[1]-at[1],d=Math.hypot(dx,dy)||1,x=Math.max(12,Math.min(588,at[0]+dx*13/d)),y=Math.max(15,Math.min(625,at[1]+dy*13/d));
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx)+Math.PI/2);const color=exit?'#486f79':'#86604d',light=exit?'#bde9d5':'#ffc5a0';ellipse(c,0,0,17,8,'#122b2470');
 c.fillStyle='#25382a';c.fillRect(-15,-14,5,17);c.fillRect(10,-14,5,17);c.strokeStyle=color;c.lineWidth=6;c.beginPath();c.moveTo(-12,0);c.lineTo(-12,-11);c.quadraticCurveTo(0,-28,12,-11);c.lineTo(12,0);c.stroke();c.strokeStyle=light;c.lineWidth=1.8;c.beginPath();c.moveTo(-12,0);c.lineTo(-12,-11);c.quadraticCurveTo(0,-28,12,-11);c.lineTo(12,0);c.stroke();dot(c,0,-17,3,light);c.restore();}
 const marked=new Set();for(const route of paths){for(const [at,near,exit] of [[route[0],route[1],false],[route.at(-1),route.at(-2),true]]){const mark=at.join(',')+'-'+exit;if(marked.has(mark))continue;marked.add(mark);portal(at,near,exit);}}
 canvas.dataset.routes=String(paths.length);
 aim=level.pads.map(p=>({id:p.id,x:p.x,y:p.y}));
 const markedIds=new Set(g.towers.map(t=>t.pad));for(const d of g.heroDeploys??[])markedIds.add(d.pad);
 if(version>=2&&!rallyHero){const guides=aim.filter(p=>!markedIds.has(p.id)&&!p.id.startsWith('plot-')),chosen=[];if(guides.length){chosen.push([...guides].sort((a,b)=>Math.hypot(a.x-300,a.y-320)-Math.hypot(b.x-300,b.y-320))[0]);while(chosen.length<Math.min(6,guides.length)){const remaining=guides.filter(x=>!chosen.includes(x));remaining.sort((a,b)=>Math.min(...chosen.map(p=>Math.hypot(p.x-b.x,p.y-b.y)))-Math.min(...chosen.map(p=>Math.hypot(p.x-a.x,p.y-a.y))));chosen.push(remaining[0]);}}for(const q of chosen)markedIds.add(q.id);if(id&&id!=='$free')markedIds.add(id);}
 else for(const p of aim)markedIds.add(p.id);
 visibleAim=aim.filter(p=>markedIds.has(p.id));
 const choose=freePoint??aim.find(p=>p.id===id);if(choose&&!rallyOrder){const radius=index??40;c.beginPath();c.arc(choose.x,choose.y,radius,0,Math.PI*2);c.fillStyle='#fbe3a313';c.fill();stroke(c,'#fbe3a3a6',2);}
 // A rally flag is a real world anchor, not a HUD overlay. Order radius applies only to the selected troop tower.
 function flag(p,active=false){const x=p.x,y=p.y;c.save();c.beginPath();c.ellipse(x,y,active?15:10,active?8:5,0,0,Math.PI*2);c.fillStyle=active?'#fff0a149':'#78e8c139';c.fill();stroke(c,active?'#ffe49b':'#90e7cc',active?2.5:1.5);c.beginPath();move(c,x,y);c.lineTo(x,y-24);stroke(c,'#192b25',5);stroke(c,active?'#fff0ae':'#b2f0d7',2);c.beginPath();move(c,x,y-23);c.lineTo(x+16,y-19);c.lineTo(x,y-13);c.closePath();c.fillStyle=active?'#f5c85b':'#5cd4a9';c.fill();stroke(c,'#284139',1.5);c.restore();}
 if(rallyOrder){c.save();c.beginPath();c.arc(rallyOrder.originX,rallyOrder.originY,rallyOrder.range,0,Math.PI*2);c.fillStyle='#61e2b91d';c.fill();c.setLineDash([7,5]);stroke(c,'#86f1cea0',3);c.restore();}
 for(const t of g.towers){if(t.rally){const active=t.pad===id; if(active){c.save();c.setLineDash([4,5]);c.beginPath();move(c,t.x,t.y);c.lineTo(t.rally.x,t.rally.y);stroke(c,'#ffe4a7c0',2);c.restore();}flag(t.rally,active);}}
 if(selectedRally&&!selectedRally.custom)flag(selectedRally,true);
 const towers=new Map(g.towers.map(t=>[t.pad,t])),heroesOnPad=new Map((g.heroDeploys??[]).map(d=>[d.pad,d]));const queue=[];
 if(freePoint){c.save();c.setLineDash([4,4]);c.beginPath();c.ellipse(freePoint.x,freePoint.y,22,13,0,0,Math.PI*2);c.fillStyle='#77e4b655';c.fill();stroke(c,'#f6ffd0',3);c.setLineDash([]);c.font='bold 21px Georgia';c.fillStyle='#f6ffd0';c.textAlign='center';c.fillText('+',freePoint.x,freePoint.y+7);c.restore();}
 const focus=selectedHero&&g.units.find(u=>u.heroId===selectedHero&&u.hp>0),assignment=selectedHero&&(g.heroDeploys??[]).find(d=>d.id===selectedHero);
 if(focus&&assignment&&(assignment.order||rallyHero)){const p=aim.find(p=>p.id===assignment.pad);if(p){c.save();c.setLineDash([5,6]);c.beginPath();move(c,focus.x,focus.y);c.lineTo(p.x,p.y);stroke(c,'#ffe3a9d0',2);c.restore();}}

 for(const p of visibleAim){const t=towers.get(p.id),reserved=heroesOnPad.get(p.id);if(version>=2&&!t&&!reserved&&p.id!==id){c.save();c.globalAlpha=rallyHero?.95:.62;c.beginPath();c.ellipse(p.x,p.y,10,6,0,0,Math.PI*2);c.fillStyle='#173d38cb';c.fill();stroke(c,'#d9e5c3',1.5);c.font='bold 13px Georgia';c.textAlign='center';c.fillStyle='#e7f4d9';c.fillText('◇',p.x,p.y+4);c.restore();continue;}ellipse(c,p.x,p.y,23,14,p.id===id?'#e0bc75':reserved?'#685333':'#152e2ded');c.beginPath();c.ellipse(p.x,p.y,21,12,0,0,Math.PI*2);stroke(c,p.id===id?'#ffedb3':reserved?'#f1c779':'#aeaf83',2);if(reserved){c.beginPath();c.ellipse(p.x,p.y,26,17,0,0,Math.PI*2);stroke(c,reserved.order?'#d6ee94':'#eddb895c',1.7);}if(t)queue.push({key:branches[t.type]?.[t.branch]?.towerSprite??t.type,x:p.x,y:p.y,h:Math.min(66+6*(t.rank-1),p.y-3),type:'tower',o:t});else{c.font='bold 15px Georgia';c.textAlign='center';c.fillStyle='#f7dfac';c.fillText(version>=2?'◇':'+',p.x,p.y+5);}}
 // A collision contact joins two point-based simulation bodies. Give the
 // authored sprites distinct fighting stances about that exact contact,
 // without moving simulation coordinates or expanding the hit radius.
 const targetOffsets=new Map();
 for(const e of g.enemies){const u=e.engagedWith&&g.units.find(x=>x.id===e.engagedWith);if(!u||u.hp<=0)continue;const dx=e.x-u.x,dy=e.y-u.y;const sign=Math.abs(dx)>.3?Math.sign(dx):(duelOffsets.get(e.id)?.x<0?-1:1),gap=Math.max(0,37-Math.abs(dx)),shift=Math.min(18.5,gap/2);targetOffsets.set(e.id,{x:sign*shift,y:Math.max(-4,Math.min(4,dy*.16))});targetOffsets.set(u.id,{x:-sign*shift,y:-Math.max(-4,Math.min(4,dy*.16))});}
 for(const entity of [...g.enemies,...g.units]){const target=targetOffsets.get(entity.id),old=duelOffsets.get(entity.id);if(!target&&!old)continue;const a=target??{x:0,y:0},v={x:(old?.x??0)+(a.x-(old?.x??0))*.33,y:(old?.y??0)+(a.y-(old?.y??0))*.33};if(!target&&Math.hypot(v.x,v.y)<.12)duelOffsets.delete(entity.id);else duelOffsets.set(entity.id,v);}
 for(const k of duelOffsets.keys())if(!g.enemies.some(e=>e.id===k)&&!g.units.some(u=>u.id===k))duelOffsets.delete(k);
 const visible=(obj)=>{const v=duelOffsets.get(obj.id);return {x:obj.x+(v?.x??0),y:obj.y+(v?.y??0)};};
 for(const e of g.enemies)queue.push({key:variants[biome]?.[e.type]??e.type,...visible(e),h:e.type==='boss'?98:e.type==='golem'?73:57,type:'enemy',o:e});
 for(const u of g.units)queue.push({key:art.frame(u.heroClass)?u.heroClass:u.type,...visible(u),h:u.heroId?77:u.type==='kisa'?73:57,type:'unit',o:u});
 const drawn={tower:0,enemy:0,unit:0},unitFrames=[];
 for(const q of queue.sort((a,b)=>a.y-b.y)){const moving=q.type!=='tower';const seed=(Number(q.o.id)||0)*137;const phase=time+seed;const bob=moving&&(['bat','wisp'].includes(q.key)||q.key.startsWith('grove-')||q.key.endsWith('-wisp'))?Math.sin(phase*.015)*(q.key==='bat'?6:3):0;
 const o=q.o,a=o.anim,active=!!a&&g.ticks<a.end;
 const opponent=q.type==='enemy'&&o.engagedWith?g.units.find(u=>u.id===o.engagedWith):q.type==='unit'?g.enemies.find(e=>e.engagedWith===o.id):null;const previous=history.get(o.id);const direction=!moving?1:opponent&&Math.abs(visible(opponent).x-q.x)>.2?Math.sign(visible(opponent).x-q.x):active&&Number.isFinite(a.tx)&&Math.abs(a.tx-q.x)>.2?Math.sign(a.tx-q.x):previous&&Math.abs(q.x-previous.x)>.04?Math.sign(q.x-previous.x):previous?.direction??1;history.set(o.id,{x:q.x,direction});
 let state='idle',fraction=null,offsetX=0,offsetY=0;
 if(active){
  const release=a.release??a.hit,hit=a.hit??release;
  if(g.ticks<release){state='windup';fraction=(g.ticks-a.start)/Math.max(1,release-a.start);offsetX=moving?-direction*2*fraction:0;}
  else if(g.ticks<=Math.max(release+4,hit)){state=healType(a.type)?'heal':'strike';fraction=(g.ticks-release)/Math.max(1,Math.max(release+4,hit)-release+1);offsetX=moving?direction*(a.travel?3:6)*Math.max(0,1-fraction):0;}
  else{state='recover';fraction=(g.ticks-hit)/Math.max(1,a.end-hit);}
 }else if(o.ultUntil>g.ticks||o.pose==='ultimate'){state='ultimate';fraction=Math.max(0,Math.min(1,1-((o.ultUntil??g.ticks)-g.ticks)/40));}else if(o.hitUntil>g.ticks){state='hit';fraction=0;}
 else if(o.engagedWith&&!active)state='idle';
 else if(o.pose==='idle'||o.pose==='return'&&previous&&Math.abs(q.x-previous.x)<.02)state='idle';
 else if(o.pose==='fight'||o.held)state='attack';else if(moving)state='walk';
 const sprite=art.frame(q.key,state,phase,fraction),py=q.y+(q.key==='bat'?-13:0)+(state==='walk'?bob:0)+offsetY;
 ellipse(c,q.x,q.y,Math.min(q.h*.36,22),q.h*.12,'#0b141a78');
 if(opponent&&q.type==='enemy'){c.save();c.beginPath();c.ellipse(q.x,q.y,Math.min(24,q.h*.42),7,0,0,Math.PI*2);stroke(c,'#ffba888f',2);c.restore();}
 if(o.heroId){c.beginPath();c.ellipse(q.x,q.y,o.heroId===selectedHero?25:18,o.heroId===selectedHero?9:6,0,0,Math.PI*2);stroke(c,o.heroId===selectedHero?'#fff0a0':'#eddb89',o.heroId===selectedHero?3:1.8);if(o.heroId===selectedHero){c.beginPath();c.ellipse(q.x,q.y,29,12,0,0,Math.PI*2);stroke(c,'#9debe88c',2);}}
 if(sprite){drawn[q.type]++;if(q.type==='unit')unitFrames.push({id:o.id,key:q.key,state,url:sprite.url});const width=q.h*ratio(sprite);c.save();if(o.hitUntil>g.ticks)c.filter='brightness(1.28) saturate(.84)';
 if(moving&&direction<0){c.translate(q.x+offsetX,0);c.scale(-1,1);draw(c,sprite,0,py,width,q.h);}else draw(c,sprite,q.x+offsetX,py,width,q.h);
 c.restore();}else throw Error('Required world sprite missing: '+q.key);
 if(o.protectedUntil>g.ticks){const f=art.frame('kisa-ward','idle',time);c.save();c.globalAlpha=Math.min(.48,(o.protectedUntil-g.ticks)/36);if(f)draw(c,f,q.x,py-q.h*.3,q.h*.92,q.h*.8);c.beginPath();c.ellipse(q.x,py-q.h*.3,q.h*.29,q.h*.38,0,0,Math.PI*2);stroke(c,'#c2e6ff',1.9);c.restore();}
 if(q.type==='tower'&&active){const r=state==='windup'?5+5*(fraction??0):state==='strike'?12:3;const tint=o.type==='sun'?'#ffe491':o.type==='crystal'?'#b2f5ff':'#f5e1a1';c.save();c.shadowColor=tint;c.shadowBlur=10;dot(c,q.x,py-q.h*.67,r,tint+'90');c.restore();}
 if(o.hp<o.maxHp){const hw=q.h*.48;c.fillStyle='#172428';c.fillRect(q.x-hw/2,py-q.h*.9,hw,5);c.fillStyle=q.type==='enemy'?'#ef9778':'#9ad9ad';c.fillRect(q.x-hw/2,py-q.h*.9,hw*Math.max(0,o.hp/o.maxHp),5);}
 if(o.heroId){c.font='bold 11px system-ui';c.textAlign='center';c.lineWidth=2.5;c.strokeStyle='#1a291f';c.strokeText(o.heroName??'Герой',q.x,q.y+11);c.fillStyle='#ffecaa';c.fillText(o.heroName??'Герой',q.x,q.y+11);}
 if(q.o.rank>1){c.font='bold 15px system-ui';c.textAlign='center';c.fillStyle='#ffe7ac';c.fillText('★'.repeat(q.o.rank-1),q.x,q.y+17);}
 }
  if(canvas.dataset.sprites!==JSON.stringify(drawn))canvas.dataset.sprites=JSON.stringify(drawn);const unitFrameJSON=JSON.stringify(unitFrames);if(canvas.dataset.unitFrames!==unitFrameJSON)canvas.dataset.unitFrames=unitFrameJSON;
 if(history.size>queue.length+40){const keep=new Set(queue.map(x=>x.o.id));for(const k of history.keys())if(!keep.has(k))history.delete(k);}
 const impacts=(g.combat??[]).filter(e=>e.kind==='impact'&&g.ticks>=e.hit&&g.ticks-e.hit<19);
 const clashes=(g.combat??[]).filter(e=>e.kind==='hit'&&['enemy','unit'].includes(e.actor)&&g.ticks>=e.hit&&g.ticks-e.hit<8&&Math.hypot(e.tx-e.x,e.ty-e.y)<47);
 for(const e of clashes){const age=g.ticks-e.hit,f=age/8,source=duelOffsets.get(e.sourceId),target=duelOffsets.get(e.targetId),sx=e.x+(source?.x??0),sy=e.y+(source?.y??0),dx=e.tx+(target?.x??0)-sx,dy=e.ty+(target?.y??0)-sy;c.save();c.translate(sx+dx*.52,sy+dy*.52-24);c.rotate(Math.atan2(dy,dx));c.globalAlpha=1-f;c.lineCap='round';c.shadowBlur=5;c.shadowColor=e.actor==='enemy'?'#ff9a74':'#fff2bc';c.beginPath();c.arc(0,0,13+f*8,-.95,1.05);stroke(c,e.actor==='enemy'?'#ffa47f':'#ffe7a7',3.5);c.restore();}
 canvas.dataset.clashes=String(clashes.length);
 for(const p of g.shots){if(!Number.isFinite(p.tx)||!Number.isFinite(p.ty))continue;const px=p.progress??Math.max(0,Math.min(1,1-p.life/(p.type==='sun'?14:p.type==='crystal'?12:8)));const x=p.x+(p.tx-p.x)*px,y=p.y+(p.ty-p.y)*px-11;const spell=!arrowType(p.type),heal=healType(p.type),solar=String(p.type).startsWith('sun'),frost=String(p.type).startsWith('crystal-frost'),effect=heal?'heal-beam':p.type==='monk'||String(p.type).startsWith('monkBarracks-')||String(p.type).endsWith('-monk')?'monk-orb':['kisa','kisa-star'].includes(p.type)?'kisa-bolt':spell?'magic':'bolt',asset=(branchTravel.has(p.type)?art.frame(branchFX[p.type],'idle',time):null)??art.frame(p.type+'-projectile','idle',time)??art.frame(effect,'idle',time)??art.frame(spell?'magic':'bolt','idle',time);
 c.save();c.shadowBlur=spell?8:3;c.shadowColor=heal?'#a9ffb6':solar?'#ffc96d':frost?'#a8f3ff':spell?'#9de6ff':'#ffeabc';c.beginPath();move(c,p.x+(p.tx-p.x)*Math.max(0,px-.26),p.y+(p.ty-p.y)*Math.max(0,px-.26)-11);c.lineTo(x,y);stroke(c,heal?'#b8ffc4c9':solar?'#ffd28dc9':frost?'#bdeeffe0':spell?'#a5eaffb8':'#fff1a8cf',solar&&p.type==='sun-beam'?6:spell?4:2);if(asset&&branchTravel.has(p.type)&&arrowType(p.type)){c.save();c.translate(x,y);c.rotate(Math.atan2(p.ty-p.y,p.tx-p.x));draw(c,asset,0,0,24,15);c.restore();}else if(asset)draw(c,asset,x,y,20,20);else dot(c,x,y,4,spell?'#b7f1ff':'#fff1a8');c.restore();}
 for(const e of impacts){const age=g.ticks-e.hit,alpha=Math.max(0,1-age/19),v=duelOffsets.get(e.targetId),x=e.tx+(v?.x??0),y=e.ty+(v?.y??0)-16;const color=e.actor==='enemy'?'#ffab7f':String(e.type).startsWith('crystal')||e.type==='mystic'||e.type==='wisp'||String(e.type).startsWith('grove')?'#aeefff':String(e.type).startsWith('sun')?'#ffbb6a':'#ffdb8d';
 c.save();c.globalAlpha=alpha;c.shadowBlur=6;c.shadowColor=color;
 if(age<9){const fx=(branchFX[e.type]?art.frame(branchFX[e.type],'idle',0,Math.min(1,age/9)):null)??art.frame(e.type+'-impact','idle',0,Math.min(1,age/9))??art.frame('impact','idle',0,Math.min(1,age/9));if(fx){const size=(['crystal-frost','crystal-burst','sun-nova','binding-wisp','spark-wisp','caster-monk'].includes(e.type)?37:23)+age*2.1;draw(c,fx,x,y,size,size);}}
 c.beginPath();c.arc(x,y,5+age*1.45,0,Math.PI*2);stroke(c,color,2.3);
 for(let i=0;i<5;i++){const angle=i*Math.PI*.4+(e.seq%7)*.13,d=8+age*1.6;const dx=Math.cos(angle),dy=Math.sin(angle);c.beginPath();move(c,x+dx*d,y+dy*d);c.lineTo(x+dx*(d+5),y+dy*(d+5));stroke(c,color,1.8);}
 if(e.damage>=8){c.shadowBlur=0;c.font='bold 14px system-ui';c.textAlign='center';c.strokeStyle='#243126';c.lineWidth=2.5;const val='−'+Math.round(e.damage);c.strokeText(val,x,y-15-age*.65);c.fillStyle=color;c.fillText(val,x,y-15-age*.65);}c.restore();}
 const heals=(g.combat??[]).filter(e=>e.kind==='heal'&&g.ticks>=e.hit&&g.ticks-e.hit<26);
 for(const e of heals){const age=g.ticks-e.hit,alpha=Math.max(0,1-age/26),x=e.tx,y=e.ty-13,n=Math.max(0,Number(e.healing??e.amount??0));c.save();c.globalAlpha=alpha;c.shadowColor='#8df7aa';c.shadowBlur=9;const f=(branchFX[e.type]?art.frame(branchFX[e.type],'idle',time):null)??art.frame('heal-ring','idle',time);if(f)draw(c,f,x,y,32+age*1.5,32+age*1.5);c.beginPath();c.arc(x,y,8+age*1.1,0,Math.PI*2);stroke(c,'#b7ffbf',2.5);c.font='bold 17px system-ui';c.textAlign='center';c.strokeStyle='#143c28';c.lineWidth=3;c.strokeText('+'+Math.round(n),x,y-15-age*.7);c.fillStyle='#b9ffbb';c.fillText('+'+Math.round(n),x,y-15-age*.7);c.restore();}
 const effectsMap={warden:'warden-summon',ranger:'ranger-volley',mystic:'mystic-frost',kisa:'kisa-ward'};
 const ultimates=(g.combat??[]).filter(e=>e.kind==='ultimate-impact'&&g.ticks>=(e.hit??e.start??0)&&g.ticks-(e.hit??e.start??0)<75);
 for(const e of (g.combat??[]).filter(e=>e.kind==='ultimate'&&g.ticks>=e.start&&g.ticks<e.hit)){c.save();const f=(g.ticks-e.start)/Math.max(1,e.hit-e.start);c.globalAlpha=.62;c.beginPath();c.ellipse(e.x,e.y,18+f*25,8+f*11,0,0,Math.PI*2);stroke(c,'#f7e0ae',2.5);c.restore();}
 for(const e of ultimates){const age=g.ticks-(e.hit??e.start??0),type=String(e.type).replace(/^ultimate-/,'');const artKey=effectsMap[type]??'aura';const f=art.frame(artKey,'idle',time),x=e.x,y=e.y;const r=Number(e.range??e.radius??72);if(!Number.isFinite(x)||!Number.isFinite(y))continue;c.save();c.globalAlpha=Math.min(1,(75-age)/35);if(f)draw(c,f,x,y+10,r*2,r*1.5);else{c.beginPath();c.arc(x,y,Math.min(r,14+age*2),0,Math.PI*2);stroke(c,type==='kisa'?'#bdeaff':'#ffda86',3);}c.restore();}
 if(g.ward?.until>g.ticks){const w=g.ward,alpha=Math.min(1,(w.until-g.ticks)/40),f=art.frame('kisa-ward','idle',time);c.save();c.globalAlpha=.58*alpha;c.beginPath();c.arc(w.x,w.y,w.range,0,Math.PI*2);c.fillStyle='#b7c8ff21';c.fill();stroke(c,'#c6d9ffd0',2.4);if(f){c.globalAlpha=.33*alpha;draw(c,f,w.x,w.y+14,w.range*2,w.range*1.7);}c.restore();}
 canvas.dataset.impacts=String(impacts.length);canvas.dataset.heals=String(heals.length);canvas.dataset.ultimates=String(ultimates.length);
 if(g.kisa?.life>0&&Number.isFinite(g.kisa.x)){const {x,y,life}=g.kisa;const a=art.frame('aura','idle',time),k=art.frame('kisa-cameo','attack',time)??art.frame('kisa','attack',time);c.save();c.globalAlpha=Math.min(1,life/25);if(a)draw(c,a,x,y+6,122,94);c.beginPath();c.ellipse(x,y,125,46,0,0,Math.PI*2);stroke(c,'#b4c7ffc4',2);if(k)draw(c,k,x,y+2,75*ratio(k),75);c.restore();}
 c.font='bold 18px Georgia';c.textAlign='left';c.fillStyle='#fdedd0';for(const route of paths){const start=route[0];c.fillText('↳',Math.min(578,start[0]+10),Math.max(21,start[1]-15));}}
 function point(event){const r=canvas.getBoundingClientRect();return [(event.clientX-r.left)/r.width*600,(event.clientY-r.top)/r.height*640];}
 function hit(event,g){const [x,y]=point(event);const towers=(g?.towers??[]).map(t=>({id:t.pad,d:Math.min(Math.hypot(t.x-x,t.y-y),Math.hypot(t.x-x,t.y-25-y)),t})).sort((a,b)=>a.d-b.d);if(towers[0]?.d<23)return towers[0].id;return [...visibleAim].map(p=>({id:p.id,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d).find(p=>p.d<16)?.id;}
 function hitHero(event,g){const [x,y]=point(event),candidates=(g?.units??[]).filter(u=>u.heroId&&u.hp>0).map(u=>({id:u.heroId,d:Math.min(Math.hypot(u.x-x,u.y-y),Math.hypot(u.x-x,u.y-26-y))})).sort((a,b)=>a.d-b.d);return candidates[0]?.d<27?candidates[0].id:null;}
 return {paint,hit,hitHero};
}
