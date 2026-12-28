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
let lastDisplay='';const sfx=GameSFX.create(['step','fail','jump','slide','coin','magnet'],{enabled:()=>storage.sound});
let s={},particles=[],mode='menu',last=0,clock=0,toastTime=0;
function reset(){s={lane:1,x:1,jump:0,slide:0,score:0,coins:0,speed:365,spawn:420,rows:[],distance:0,magnet:0,seq:0,open:1,frame:0,pursuit:0,stagger:0,grace:0,droneX:280};particles=[]}
reset();
function display(){let key=[Math.floor(s.score),s.coins,storage.best,storage.total,storage.sound,Math.ceil(s.magnet),Math.ceil(s.pursuit*10),mode].join('|');if(key===lastDisplay)return;lastDisplay=key; $('score').textContent=Math.floor(s.score)+' м';$('coins').textContent=s.coins;$('best').textContent=storage.best+' м';$('total').textContent=storage.total;$('sound').textContent='♪ ЗВУК '+(storage.sound?'ВКЛ':'ВЫКЛ');$('boost').hidden=s.magnet<=0;if(s.magnet>0)$('boostTime').textContent=Math.ceil(s.magnet)+' с';$('pursuit').hidden=mode!=='playing'||s.pursuit<=0;if(s.pursuit>0){$('pursuitTime').textContent=Math.ceil(s.pursuit)+' с';$('pursuitBar').style.width=(100*s.pursuit/CHASE_WINDOW)+'%';}}
function notify(t){$('toast').textContent=t;toastTime=1.35}
function start(){sfx.unlock();if(mode!=='paused')reset();mode='playing';document.body.classList.add('playing');last=performance.now();sfx.play('step');display()}
function stop(type){mode=type;document.body.classList.remove('playing');if(type==='end'){storage.best=Math.max(storage.best,Math.floor(s.score));storage.total+=s.coins;save();$('desc').textContent='ДРОН ПОЙМАЛ! '+Math.floor(s.score)+' м · '+s.coins+' жетонов';$('play').innerHTML='ЕЩЁ РАЗ <span>→</span>';sfx.stopAll();sfx.play('fail')}else{sfx.stopAll();$('desc').textContent='Забег на паузе.';$('play').innerHTML='ПРОДОЛЖИТЬ <span>→</span>'}display()}
$('play').onclick=start;$('pause').onclick=()=>{if(mode==='playing')stop('paused')};$('sound').onclick=()=>{storage.sound=!storage.sound;save();display();if(storage.sound)sfx.unmute();else sfx.mute()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')stop('paused')});
function move(delta){if(mode!=='playing')return;s.lane=Math.max(0,Math.min(2,s.lane+delta))}
function act(kind){if(mode!=='playing')return;if(kind==='jump'&&s.jump<=0&&s.slide<=0){s.jump=.94;sfx.play('jump')}else if(kind==='slide'&&s.slide<=0&&s.jump<=0){s.slide=.8;sfx.play('slide')}}
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape'].indexOf(e.key)>=0)e.preventDefault();if(e.repeat)return;if(e.key==='ArrowLeft'||e.key==='a')move(-1);if(e.key==='ArrowRight'||e.key==='d')move(1);if(e.key==='ArrowUp'||e.key===' '||e.key==='w')act('jump');if(e.key==='ArrowDown'||e.key==='s')act('slide');if(e.key==='Escape')mode==='playing'?stop('paused'):mode==='paused'&&start();});
let touchStart=null;const swipeStart=(x,y)=>touchStart={x,y};function swipeEnd(x,y){if(!touchStart)return;let dx=x-touchStart.x,dy=y-touchStart.y;touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else act(dy<0?'jump':'slide')}
if('PointerEvent'in window){cvs.addEventListener('pointerdown',e=>{swipeStart(e.clientX,e.clientY);try{cvs.setPointerCapture(e.pointerId)}catch(err){}});cvs.addEventListener('pointerup',e=>swipeEnd(e.clientX,e.clientY));cvs.addEventListener('pointercancel',()=>touchStart=null)}else{cvs.addEventListener('touchstart',e=>{e.preventDefault();swipeStart(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false});cvs.addEventListener('touchend',e=>{e.preventDefault();swipeEnd(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false})}
document.querySelectorAll('#controls button').forEach(b=>b.onclick=()=>b.dataset.move?move(+b.dataset.move):act(b.dataset.act));
function project(z,l){return RunnerArt.roadProject(z,l,W,H,horizon,depthMax,s.distance,s.viewStyle)}
function spawn(){let open=Math.max(0,Math.min(2,s.open+Math.floor(Math.random()*3)-1));s.open=open;let other=[0,1,2].filter(x=>x!==open),chosen=other[Math.random()*2|0];let types=['van','barrier','arch'];let row={z:depthMax,lane:chosen,type:types[Math.random()*3|0],hit:false};s.rows.push(row);if(s.seq>3&&Math.random()<.44)s.rows.push({z:depthMax,lane:other.find(x=>x!==chosen),type:types[Math.random()*3|0],hit:false});for(let i=0;i<4;i++){s.rows.push({z:depthMax+i*78,lane:open,type:'coin',hit:false})}if(s.seq%11===8)s.rows.push({z:depthMax+340,lane:open,type:'magnet',hit:false});s.seq++;}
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
s.speed=Math.min(850,365+s.score*.7)*(1-.34*Math.min(1,s.stagger/STAGGER_TIME));s.distance+=s.speed*dt;s.score+=s.speed*dt/34;s.x+=(s.lane-s.x)*Math.min(1,dt*13);s.jump=Math.max(0,s.jump-dt);s.slide=Math.max(0,s.slide-dt);s.magnet=Math.max(0,s.magnet-dt);let previousFoot=Math.floor(s.frame*2);s.frame+=dt*(1.9+(s.speed-365)/430);if(s.jump<=0&&s.slide<=0&&Math.floor(s.frame*2)>previousFoot)sfx.play('step');s.spawn-=s.speed*dt;if(s.spawn<=0){spawn();s.spawn=430+s.speed*.65}for(let r of s.rows){let prev=r.z;r.z-=dt*s.speed;if(!r.hit&&prev>0&&r.z<=0){let inLane=Math.abs(s.x-r.lane)<.43;if(r.type==='coin'){if(inLane||s.magnet>0){r.hit=true;s.coins++;sfx.play('coin')}}else if(r.type==='magnet'){if(inLane){r.hit=true;s.magnet=10;sfx.play('magnet');notify('МАГНИТ!')}}else if(inLane){let safe=r.type==='barrier'&&jumpHeight()>39||r.type==='arch'&&s.slide>.04;if(!safe&&hitObstacle(r))break;}}}s.rows=s.rows.filter(r=>r.z>-180);display()}
function jumpHeight(){return s.jump>0?Math.sin(s.jump/.94*Math.PI)*128:0}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function scene(){
ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*offX,dpr*offY);
RunnerArt.street(ctx,project,s,W,H,horizon,depthMax);
let sorted=s.rows.slice().sort((a,b)=>b.z-a.z);for(let r of sorted){if(r.hit||r.z>=depthMax)continue;ctx.save();const f=Math.max(0,Math.min(1,(depthMax-r.z)/265));ctx.globalAlpha=f*f*(3-2*f);drawProp(r);ctx.restore()}
let char=project(0,s.x),jy=jumpHeight();ctx.fillStyle='rgba(14,32,37,.32)';ctx.beginPath();ctx.ellipse(char.x,char.y+4,33*(1-jy/300),8,0,0,Math.PI*2);ctx.fill();
let kind=s.jump>0?'jump':s.slide>0?'slide':'run',time=s.jump>0?1-s.jump/.94:s.slide>0?1-s.slide/.8:0;
RunnerArt.runner(ctx,char.x,char.y,jy,s.frame%1,kind,time,s.lane-s.x,s.speed);
if(s.pursuit>0){
 let intensity=Math.max(0,Math.min(1,s.pursuit/CHASE_WINDOW));
 RunnerArt.drone(ctx,s.droneX,char.y+13+36*(1-intensity),clock,intensity);
}
}
function drawProp(r){let a=project(r.z,r.lane),p=a.p;if(p<.002)return;let size=(r.type==='van'?176:r.type==='arch'?174:164)*p;if(r.type==='coin'){let t=clock*5+r.z*.012;ctx.fillStyle='#cd8a30';ctx.shadowColor='#f5ab41';ctx.shadowBlur=0;ctx.beginPath();ctx.ellipse(a.x,a.y-40*p,Math.max(2,18*p*Math.abs(Math.cos(t))),22*p,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdc82';ctx.beginPath();ctx.ellipse(a.x,a.y-40*p,Math.max(1,12*p*Math.abs(Math.cos(t))),17*p,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff1a4';ctx.lineWidth=2*p;ctx.stroke();ctx.shadowBlur=0;return}let idx={barrier:0,van:1,arch:2,magnet:3}[r.type];if(r.type==='magnet')size*=.6;if(props.complete&&props.naturalWidth)ctx.drawImage(props,idx*256,0,256,256,a.x-size/2,a.y-size,size,size)}
function loop(t){let dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;update(dt);scene();requestAnimationFrame(loop)}
display();requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
