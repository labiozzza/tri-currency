(function(){
'use strict';
const cvs=document.getElementById('game'),ctx=cvs.getContext('2d'),$=id=>document.getElementById(id);
const W=420,H=900, horizon=270,depthMax=1600,CHASE_WINDOW=8.5,STAGGER_TIME=.90;
let dpr=1,scale=1,offX=0,offY=0,storage={};
function load(){try{return JSON.parse(localStorage.getItem('city-runner:progress:v1')||'{}')}catch(e){return {}}}
storage=load();storage.best=+storage.best||0;storage.total=+storage.total||0;storage.sound=storage.sound!==false;
function save(){try{localStorage.setItem('city-runner:progress:v1',JSON.stringify(storage))}catch(e){}}
function resize(){let r=cvs.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);cvs.width=Math.round(r.width*dpr);cvs.height=Math.round(r.height*dpr);scale=Math.min(r.width/W,r.height/H);offX=(r.width-scale*W)/2;offY=(r.height-scale*H)/2}
addEventListener('resize',resize);resize();
const runner=new Image(),props=new Image();runner.src='assets/runner.svg';props.src='assets/props.svg';
const sfx=GameSFX.create(['step','fail','jump','slide','coin','magnet'],{enabled:()=>storage.sound});
const PH=RunnerPhysics;
const atlas=new Image();atlas.src='assets/runner-atlas.webp';
// Four new native hand-drawn rear poses and four deliberately exact reflections.
const runAtlas=new Image();runAtlas.src='assets/runner-symmetric-run.webp';
const REAR_RUN_CYCLE=[0,1,2,3,4,5,6,7];
const music=new Audio('assets/audio/rush_chase.mp3');music.loop=true;music.preload='auto';music.volume=.78;storage.music=storage.music!==false;const playMusic=()=>{if(storage.music&&mode==='playing')music.play().catch(()=>{});};
let s={},particles=[],mode='menu',last=0,clock=0,toastTime=0,guide=null;
function reset(){guide={clean:0,elapsed:0,escaped:0,pursuit:false,done:new Set(),startBest:storage.best};s={lane:1,x:1,jump:0,slide:0,score:0,coins:0,speed:485,spawn:420,height:0,support:0,vy:0,grounded:true,rows:[],distance:0,magnet:0,seq:0,open:1,frame:0,pursuit:0,stagger:0,grace:0,droneX:280};particles=[]}
reset();
// Update individual HUD fields only when their visible value changes.
const hudCache=Object.create(null),hudElements=Object.create(null);
function hudNode(id){return hudElements[id]||(hudElements[id]=$(id));}
function hudText(id,value){value=String(value);if(hudCache[id]!==value){hudCache[id]=value;hudNode(id).textContent=value;}}
function hudHidden(id,value){let key=id+':hidden';if(hudCache[key]!==value){hudCache[key]=value;hudNode(id).hidden=value;}}
function display(){
 hudText('score',Math.floor(s.score)+' м');hudText('coins',s.coins);hudText('best',storage.best+' м');hudText('total',storage.total);
 hudText('sound','♪ ЗВУК '+(storage.sound?'ВКЛ':'ВЫКЛ'));hudText('music','♫ МУЗЫКА '+(storage.music?'ВКЛ':'ВЫКЛ'));
 hudHidden('boost',s.magnet<=0);if(s.magnet>0)hudText('boostTime',Math.ceil(s.magnet)+' с');
 hudHidden('pursuit',mode!=='playing'||s.pursuit<=0);
 if(s.pursuit>0){hudText('pursuitTime',Math.ceil(s.pursuit)+' с');const v=Math.max(0,Math.min(1,s.pursuit/CHASE_WINDOW)),key='pursuit:scale';if(hudCache[key]!==v){hudCache[key]=v;hudNode('pursuitBar').style.transform='scaleX('+v+')';}}
}
function updateGuide(dt){
 if(!guide||mode!=='playing')return;
 guide.elapsed+=dt;guide.clean+=dt;if(s.stagger>0)guide.clean=0;
 if(guide.pursuit&&s.pursuit<=0){guide.escaped++;notify('✓ Ушёл от дрона!');}
 guide.pursuit=s.pursuit>0;
 for(const [id,ok,label] of [['coins',s.coins>=12,'✓ 12 жетонов!'],['clean',guide.clean>=15,'✓ 15 секунд без удара!']]){
  if(ok&&!guide.done.has(id)){guide.done.add(id);notify(label);}
 }
 const box=$('run-goals');if(!box)return;
 const str='Жетоны '+Math.min(s.coins,12)+'/12 · Чисто '+Math.min(15,Math.floor(guide.clean))+'/15 с · Уход '+Math.min(guide.escaped,1)+'/1';
 if(box.textContent!==str)box.textContent=str;
 box.classList.toggle('complete',guide.done.size===2&&guide.escaped>0);
}
function shareResult(score,coins){
 const data={title:'Городской рывок',text:'Мой результат: '+score+' м и '+coins+' жетонов!',url:location.href.split(/[?#]/)[0]};
 if(navigator.share)navigator.share(data).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(data.text+' '+data.url).then(()=>notify('Результат скопирован')).catch(()=>{});else notify(data.text);
}
function runnerResult(){
 const card=$('run-result');if(!card||!guide)return;
 const score=Math.floor(s.score),record=score>guide.startBest;
 card.hidden=false;card.classList.remove('reveal');void card.offsetWidth;card.classList.add('reveal');
 card.querySelector('strong').textContent=record?'✦ Новый рекорд':'Итог забега';
 card.querySelector('small').textContent=score+' м · '+s.coins+' жетонов · '+guide.escaped+' уходов';
 const b=card.querySelector('button');b.hidden=!record;b.onclick=()=>shareResult(score,s.coins);
}
function notify(t){$('toast').textContent=t;toastTime=1.35}
function start(){sfx.unlock();if(mode!=='paused')reset();mode='playing';$('run-result').hidden=true;playMusic();document.body.classList.add('playing');last=performance.now();sfx.play('step');display()}
function stop(type){mode=type;music.pause();if(type==='end')music.currentTime=0;document.body.classList.remove('playing');if(type==='end'){runnerResult();storage.best=Math.max(storage.best,Math.floor(s.score));storage.total+=s.coins;save();$('desc').textContent='ДРОН ПОЙМАЛ! '+Math.floor(s.score)+' м · '+s.coins+' жетонов';$('play').innerHTML='ЕЩЁ РАЗ <span>→</span>';sfx.stopAll();sfx.play('fail')}else{sfx.stopAll();$('desc').textContent='Забег на паузе.';$('play').innerHTML='ПРОДОЛЖИТЬ <span>→</span>'}display()}
$('play').onclick=start;$('pause').onclick=()=>{if(mode==='playing')stop('paused')};$('sound').onclick=()=>{storage.sound=!storage.sound;save();display();if(storage.sound)sfx.unmute();else sfx.mute()};
$('music').onclick=()=>{storage.music=!storage.music;save();display();if(!storage.music)music.pause();else playMusic();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')stop('paused')});
function move(delta){if(mode!=='playing')return;s.lane=Math.max(0,Math.min(2,s.lane+delta))}
function act(kind){if(mode!=='playing')return;if(kind==='jump'&&PH.startJump(s)){sfx.play('jump')}else if(kind==='slide'&&s.slide<=0&&s.grounded){s.slide=.8;sfx.play('slide')}}
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape'].indexOf(e.key)>=0)e.preventDefault();if(e.repeat)return;if(e.key==='ArrowLeft'||e.key==='a')move(-1);if(e.key==='ArrowRight'||e.key==='d')move(1);if(e.key==='ArrowUp'||e.key===' '||e.key==='w')act('jump');if(e.key==='ArrowDown'||e.key==='s')act('slide');if(e.key==='Escape')mode==='playing'?stop('paused'):mode==='paused'&&start();});
let touchStart=null;const swipeStart=(x,y)=>touchStart={x,y};function swipeEnd(x,y){if(!touchStart)return;let dx=x-touchStart.x,dy=y-touchStart.y;touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else act(dy<0?'jump':'slide')}
if('PointerEvent'in window){cvs.addEventListener('pointerdown',e=>{swipeStart(e.clientX,e.clientY);try{cvs.setPointerCapture(e.pointerId)}catch(err){}});cvs.addEventListener('pointerup',e=>swipeEnd(e.clientX,e.clientY));cvs.addEventListener('pointercancel',()=>touchStart=null)}else{cvs.addEventListener('touchstart',e=>{e.preventDefault();swipeStart(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false});cvs.addEventListener('touchend',e=>{e.preventDefault();swipeEnd(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false})}
document.querySelectorAll('#controls button').forEach(b=>b.onclick=()=>b.dataset.move?move(+b.dataset.move):act(b.dataset.act));
function project(z,l,height=0){return RunnerArt.roadProject(z,l,W,H,horizon,depthMax,s.distance,s.viewStyle,height)}
function spawn(){
 let open=Math.max(0,Math.min(2,s.open+Math.floor(Math.random()*3)-1));s.open=open;
 let other=[0,1,2].filter(x=>x!==open),chosen=other[Math.random()*2|0],z=depthMax,span=0;
 const row=(lane,type,zz=z,height=0)=>s.rows.push({z:zz,lane,type,height,hit:false});
 if(s.seq%8===2){
  row(open,'ramp',z);row(open,'truck',z+360);row(open,'truck',z+670);
  for(let i=0;i<8;i++){const dz=120+i*105;row(open,'coin',z+dz,Math.min(106,dz/360*106));}
  row(open,'roofbox',z+790,106);
  const groundLane=other[Math.random()*2|0];for(let i=0;i<4;i++)row(groundLane,'coin',z+220+i*150,0);
  span=880;
 } else {
  let types=['van','barrier','arch','truck'];row(chosen,types[Math.random()*4|0]);
  if(s.seq>3&&Math.random()<.30)row(other.find(x=>x!==chosen),types[Math.random()*4|0]);
  for(let i=0;i<4;i++)row(open,'coin',z+i*78);
  if(s.seq%9===4)row(open,'magnet',z+340);
 }
 s.seq++;return span;
}
function hitObstacle(r){
 // One collision per object. A close second collision ends the run; a first hit alerts the drone.
 if(r.hit)return false;r.hit=true;
 if(s.grace>0)return false;
 if(s.pursuit>0){stop('end');return true;}
 s.pursuit=CHASE_WINDOW;s.stagger=STAGGER_TIME;s.grace=.22;
 s.droneX=Math.max(32,Math.min(W-32,W/2+(s.x-1)*147+(s.x>1.65?-68:68)));
 sfx.play('fail');notify('ДРОН ДОГОНЯЕТ!');return false;
}
function update(dt){clock+=dt;if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').textContent=''}if(mode!=='playing')return;
if(s.pursuit>0){s.pursuit=Math.max(0,s.pursuit-dt);if(s.pursuit===0)notify('ТЫ ОТОРВАЛСЯ!');}
s.stagger=Math.max(0,s.stagger-dt);s.grace=Math.max(0,s.grace-dt);
let targetDrone=Math.max(32,Math.min(W-32,W/2+(s.x-1)*147+(s.x>1.65?-68:68)));
s.droneX+=(targetDrone-s.droneX)*Math.min(1,dt*6);
s.speed=Math.min(925,485+s.score*.86)*(1-.34*Math.min(1,s.stagger/STAGGER_TIME));s.distance+=s.speed*dt;s.score+=s.speed*dt/34;
s.x+=(s.lane-s.x)*Math.min(1,dt*13);s.jump=Math.max(0,s.jump-dt);s.slide=Math.max(0,s.slide-dt);s.magnet=Math.max(0,s.magnet-dt);
let previousFoot=Math.floor(s.frame*2);s.frame+=dt*(1.78+(s.speed-485)/600);if(s.grounded&&s.slide<=0&&Math.floor(s.frame*2)>previousFoot)sfx.play('step');
s.spawn-=s.speed*dt;if(s.spawn<=0){let extra=spawn();s.spawn=465+s.speed*.72+extra;}
for(let r of s.rows)if(!r.flight)r.z-=dt*s.speed;
PH.advanceHeight(s,dt);
for(let r of s.rows){
 if(r.hit)continue;
 if(r.type==='coin'){
  if(r.flight>0){if(PH.magnetStep(r,dt)){r.hit=true;s.coins++;sfx.play('coin');}continue;}
  if(s.magnet>0&&PH.magnetRange(s,r)){
   let p=project(r.z,r.lane,r.height||0);r.flight=.0001;r.flightX=p.x;r.flightY=p.y-40*p.p;r.flightScale=p.p;
  }else if(PH.coinOverlap(s,r)){r.hit=true;s.coins++;sfx.play('coin')}
 }else if(r.type==='magnet'){if(PH.coinOverlap(s,r)){r.hit=true;s.magnet=10;sfx.play('magnet');notify('МАГНИТ!')}}
 else if(PH.collides(s,r)){if(hitObstacle(r))break;}
}
// A collected token is gone only after its arrival/count/SFX above. Its
// flight freezes z, so retaining it by z would leak dead rows indefinitely.
let alive=0;for(let i=0;i<s.rows.length;i++){let r=s.rows[i];if((r.type==='coin'||r.type==='magnet')&&r.hit)continue;if(r.flight||r.z+(PH.shape(r)?.len||0)>-220)s.rows[alive++]=r;}s.rows.length=alive;display()}
function jumpHeight(){return s.height||0}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function scene(){
ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*offX,dpr*offY);
RunnerArt.street(ctx,project,s,W,H,horizon,depthMax);
let sorted=s.rows.slice().sort((a,b)=>b.z-a.z);for(let r of sorted){if(r.hit&&(r.type==='coin'||r.type==='magnet')||r.flight||r.z>=depthMax)continue;ctx.save();const f=Math.max(0,Math.min(1,(depthMax-r.z)/265));ctx.globalAlpha=f*f*(3-2*f);drawProp(r);ctx.restore()}
let char=project(0,s.x),jy=jumpHeight(),foot=project(0,s.x,s.height||0),ground=project(0,s.x,Math.min(s.height||0,PH.surfaceAt(s.rows,s.x)));ctx.fillStyle='rgba(14,32,37,.32)';ctx.beginPath();ctx.ellipse(ground.x,ground.y+4,33*(1-Math.max(0,jy-(s.support||0))/300),8,0,0,Math.PI*2);ctx.fill();
let kind=!s.grounded?'jump':s.slide>0?'slide':'run',time=kind==='jump'?1-s.jump/.94:s.slide>0?1-s.slide/.8:0;
const activeAtlas=kind==='run'?runAtlas:atlas;if(activeAtlas.complete&&activeAtlas.naturalWidth){let i=kind==='run'?REAR_RUN_CYCLE[Math.floor((s.frame%1)*REAR_RUN_CYCLE.length)]:kind==='jump'?(time<.23||time>.78?12:13):(time<.16||time>.78?14:15);const sz=206;ctx.drawImage(activeAtlas,i%4*256,Math.floor(i/4)*256,256,256,foot.x-sz*.5,foot.y-sz*226/256,sz,sz);}else RunnerArt.runner(ctx,char.x,char.y,jy,s.frame%1,kind,time,s.lane-s.x,s.speed);
for(let r of s.rows)if(r.flight&&!r.hit){const t=r.flight,q=t*t*(3-2*t),x=r.flightX+(foot.x-r.flightX)*q,y=r.flightY+(foot.y-63-r.flightY)*q-41*Math.sin(Math.PI*t);drawCoin(x,y,(r.flightScale+(1-r.flightScale)*q)*(.9+.15*Math.sin(Math.PI*t)),r.z);}
if(s.pursuit>0){
 let intensity=Math.max(0,Math.min(1,s.pursuit/CHASE_WINDOW));
 ctx.save();ctx.globalAlpha=matchMedia('(prefers-reduced-motion: reduce)').matches?0:.13+.10*intensity;
 for(let k=0;k<9;k++){const y=char.y-155+((clock*210+k*73)%185),x=28+((k*83)%360);ctx.strokeStyle=k%2?'#ffd694':'#ff7868';ctx.lineWidth=1.5+intensity;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+15+intensity*12);ctx.stroke();}
 ctx.restore();RunnerArt.drone(ctx,s.droneX,char.y+13+36*(1-intensity),clock,intensity);
}
}
function drawCoin(x,y,p,z){let t=clock*5+z*.012;ctx.fillStyle='#cd8a30';ctx.beginPath();ctx.ellipse(x,y,Math.max(2,18*p*Math.abs(Math.cos(t))),22*p,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdc82';ctx.beginPath();ctx.ellipse(x,y,Math.max(1,12*p*Math.abs(Math.cos(t))),17*p,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff1a4';ctx.lineWidth=2*p;ctx.stroke();}
function drawProp(r){let a=project(r.z,r.lane,r.height||0),p=a.p;if(p<.002)return;if(r.type==='coin'){drawCoin(a.x,a.y-40*p,p,r.z);return}
 if(r.type==='magnet'){let size=98*p;if(props.complete&&props.naturalWidth)ctx.drawImage(props,3*256,0,256,256,a.x-size/2,a.y-size,size,size);return;}
 RunnerObstacles.draw(ctx,r,project);
}
function loop(t){let dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;update(dt);updateGuide(dt);scene();requestAnimationFrame(loop)}
display();requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();

document.querySelector('#run-result .follow-dismiss').onclick=e=>e.currentTarget.parentElement.remove();
