(function(){
'use strict';
const cvs=document.getElementById('game'),ctx=cvs.getContext('2d'),$=id=>document.getElementById(id);
const W=450,H=800, horizon=250,depthMax=1600;
let dpr=1,scale=1,offX=0,offY=0,storage={};
function load(){try{return JSON.parse(localStorage.getItem('city-runner:progress:v1')||'{}')}catch(e){return {}}}
storage=load();storage.best=+storage.best||0;storage.total=+storage.total||0;storage.sound=storage.sound!==false;
function save(){try{localStorage.setItem('city-runner:progress:v1',JSON.stringify(storage))}catch(e){}}
function resize(){let r=cvs.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);cvs.width=Math.round(r.width*dpr);cvs.height=Math.round(r.height*dpr);scale=Math.min(r.width/W,r.height/H);offX=(r.width-scale*W)/2;offY=(r.height-scale*H)/2}
addEventListener('resize',resize);resize();
const runner=new Image(),props=new Image();runner.src='assets/runner.svg';props.src='assets/props.svg';
let audio;function tone(f,end,dt){if(!storage.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dt);g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+dt);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+dt)}catch(e){}}
let s={},particles=[],mode='menu',last=0,clock=0,toastTime=0;
function reset(){s={lane:1,x:1,jump:0,slide:0,score:0,coins:0,speed:365,spawn:420,rows:[],distance:0,magnet:0,seq:0,open:1,frame:0};particles=[]}
reset();
function display(){ $('score').textContent=Math.floor(s.score)+' м';$('coins').textContent=s.coins;$('best').textContent=storage.best+' м';$('total').textContent=storage.total;$('sound').textContent='♪ ЗВУК '+(storage.sound?'ВКЛ':'ВЫКЛ');$('boost').hidden=s.magnet<=0;if(s.magnet>0)$('boostTime').textContent=Math.ceil(s.magnet)+' с';}
function notify(t){$('toast').textContent=t;toastTime=1.35}
function start(){if(mode!=='paused')reset();mode='playing';document.body.classList.add('playing');last=performance.now();tone(270,470,.1);display()}
function stop(type){mode=type;document.body.classList.remove('playing');if(type==='end'){storage.best=Math.max(storage.best,Math.floor(s.score));storage.total+=s.coins;save();$('desc').textContent='Финиш: '+Math.floor(s.score)+' м · '+s.coins+' жетонов';$('play').innerHTML='ЕЩЁ РАЗ <span>→</span>';tone(160,55,.4)}else{$('desc').textContent='Забег на паузе.';$('play').innerHTML='ПРОДОЛЖИТЬ <span>→</span>'}display()}
$('play').onclick=start;$('pause').onclick=()=>{if(mode==='playing')stop('paused')};$('sound').onclick=()=>{storage.sound=!storage.sound;save();display();if(storage.sound)tone(450,650,.12)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')stop('paused')});
function move(delta){if(mode!=='playing')return;s.lane=Math.max(0,Math.min(2,s.lane+delta))}
function act(kind){if(mode!=='playing')return;if(kind==='jump'&&s.jump<=0&&s.slide<=0){s.jump=.94;tone(210,380,.12)}else if(kind==='slide'&&s.slide<=0&&s.jump<=0){s.slide=.8;tone(130,85,.1)}}
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape'].indexOf(e.key)>=0)e.preventDefault();if(e.repeat)return;if(e.key==='ArrowLeft'||e.key==='a')move(-1);if(e.key==='ArrowRight'||e.key==='d')move(1);if(e.key==='ArrowUp'||e.key===' '||e.key==='w')act('jump');if(e.key==='ArrowDown'||e.key==='s')act('slide');if(e.key==='Escape')mode==='playing'?stop('paused'):mode==='paused'&&start();});
let touchStart=null;const swipeStart=(x,y)=>touchStart={x,y};function swipeEnd(x,y){if(!touchStart)return;let dx=x-touchStart.x,dy=y-touchStart.y;touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else act(dy<0?'jump':'slide')}
if('PointerEvent'in window){cvs.addEventListener('pointerdown',e=>{swipeStart(e.clientX,e.clientY);try{cvs.setPointerCapture(e.pointerId)}catch(err){}});cvs.addEventListener('pointerup',e=>swipeEnd(e.clientX,e.clientY));cvs.addEventListener('pointercancel',()=>touchStart=null)}else{cvs.addEventListener('touchstart',e=>{e.preventDefault();swipeStart(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false});cvs.addEventListener('touchend',e=>{e.preventDefault();swipeEnd(e.changedTouches[0].clientX,e.changedTouches[0].clientY)},{passive:false})}
document.querySelectorAll('#controls button').forEach(b=>b.onclick=()=>b.dataset.move?move(+b.dataset.move):act(b.dataset.act));
function project(z,l){let q=1-Math.max(-90,z)/depthMax;q=Math.max(0,q);let p=q*q;return {x:W/2+(l-1)*147*p,y:horizon+(H-100-horizon)*p,p:p}}
function spawn(){let open=Math.max(0,Math.min(2,s.open+Math.floor(Math.random()*3)-1));s.open=open;let other=[0,1,2].filter(x=>x!==open),chosen=other[Math.random()*2|0];let types=['van','barrier','arch'];let row={z:depthMax,lane:chosen,type:types[Math.random()*3|0],hit:false};s.rows.push(row);if(s.seq>3&&Math.random()<.44)s.rows.push({z:depthMax,lane:other.find(x=>x!==chosen),type:types[Math.random()*3|0],hit:false});for(let i=0;i<4;i++){s.rows.push({z:depthMax+i*78,lane:open,type:'coin',hit:false})}if(s.seq%11===8)s.rows.push({z:depthMax+340,lane:open,type:'magnet',hit:false});s.seq++;}
function update(dt){clock+=dt;if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').textContent=''}if(mode!=='playing')return;s.speed=Math.min(850,365+s.score*0.7);s.distance+=s.speed*dt;s.score+=s.speed*dt/34;s.x+=(s.lane-s.x)*Math.min(1,dt*13);s.jump=Math.max(0,s.jump-dt);s.slide=Math.max(0,s.slide-dt);s.magnet=Math.max(0,s.magnet-dt);s.frame+=dt*(8+s.speed/130);s.spawn-=s.speed*dt;if(s.spawn<=0){spawn();s.spawn=430+s.speed*.65}for(let r of s.rows){let prev=r.z;r.z-=dt*s.speed;if(!r.hit&&prev>0&&r.z<=0){let inLane=Math.abs(s.x-r.lane)<.43;if(r.type==='coin'){if(inLane||s.magnet>0){r.hit=true;s.coins++;tone(650,900,.065)}}else if(r.type==='magnet'){if(inLane){r.hit=true;s.magnet=10;tone(210,700,.2);notify('МАГНИТ!')}}else if(inLane){let safe=r.type==='barrier'&&jumpHeight()>39||r.type==='arch'&&s.slide>.04;if(!safe){stop('end');break}}}}s.rows=s.rows.filter(r=>r.z>-180);display()}
function jumpHeight(){return s.jump>0?Math.sin(s.jump/.94*Math.PI)*128:0}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
const buildings=Array.from({length:32},(_,i)=>({x:i*20-70,h:28+(i*71%123),w:18+i%4*5,col:['#758c9b','#657f91','#587786','#718692'][i%4]}));
function drawBuilding(z,side,index){
 let front=project(z,1+side*1.95),back=project(Math.min(depthMax,z+235),1+side*1.95);let pa=front.p,pb=back.p;
 if(pa<.004)return;let v=(index*29+Math.abs(side)*71)%9;let height=176+(v%4)*26,wide=122+(v%3)*19;let outwardA=front.x+side*wide*pa,outwardB=back.x+side*wide*pb;
 let ft=front.y-height*pa,bt=back.y-height*pb;
 let walls=['#cf9d76','#a18e90','#76969e','#846e62','#ad7867','#a2b0a1'];
 let wall=walls[v%walls.length],dark=['#86634f','#695d67','#526d78','#534d51','#705458','#74847b'][v%6];
 polygon([[front.x,front.y],[outwardA,front.y],[outwardA,ft],[front.x,ft]],wall,'#243f4c');
 polygon([[front.x,front.y],[back.x,back.y],[back.x,bt],[front.x,ft]],dark,'#263d4b');
 polygon([[front.x,ft],[outwardA,ft],[outwardB,bt],[back.x,bt]],'#d0aaa0');
 // Road-facing wall texture is projected along depth, rather than screen-space rectangles.
 const sidePt=(u,h)=>{let x=front.x+(back.x-front.x)*u,y=front.y+(back.y-front.y)*u,pr=pa+(pb-pa)*u;return [x,y-pr*h]};
 function sideRect(u1,u2,y1,y2,col,outline){polygon([sidePt(u1,y1),sidePt(u2,y1),sidePt(u2,y2),sidePt(u1,y2)],col,outline);}
 for(let j=0;j<3;j++)for(let k=0;k<4;k++){
  let u=.08+j*.30,y=54+k*33;if(y+25>height-7)continue;
  let lit=(v+j+k)%3!==0;
  sideRect(u,u+.22,y,y+25,'#263e4d');
  sideRect(u+.019,u+.201,y+3,y+22,lit?'#d8ae79':'#566e79');
  sideRect(u+.104,u+.117,y+3,y+22,'#526465');
  sideRect(u-.012,u+.23,y-3,y,'#abb0a2');
 }
 sideRect(.04,.95,5,42,'#293f48');sideRect(.08,.45,8,34,v%2?'#c9a16e':'#98b8af');sideRect(.51,.91,8,34,'#a2c0b6');
 sideRect(.08,.91,35,45,v%2?'#a74f4e':'#467d70');sideRect(.10,.89,36,40,'#e5c898');
 for(let j=0;j<5;j++){let u=.085+j*.166;sideRect(u,u+.018,9,32,'#486771')}

 // cornices, storefront windows and street-facing upper windows projected into a continuous side plane
 for(let f=0;f<3;f++){
  let y=front.y-(46+f*44)*pa, h=31*pa;
  for(let col=0;col<2;col++){
   let x=front.x+side*(18+col*(wide-20)/2)*pa;let w=30*pa;
   if(side<0)x-=w;
   ctx.fillStyle=f===0?'#223c4e':'#435e73';ctx.fillRect(x,y-h,w,h);
   let light=(v+f+col)%3!==0;ctx.fillStyle=light?'#f4c88a':'#668b9d';ctx.fillRect(x+3*pa,y-h+3*pa,w-6*pa,h-6*pa);
   ctx.fillStyle='#bad3c8';ctx.fillRect(x+w/2-pa,y-h+3*pa,2*pa,h-6*pa);
   ctx.fillStyle='#544f55';ctx.fillRect(x-2*pa,y,w+4*pa,4*pa);
  }
  let yy=front.y-(46+f*44)*pa;let by=back.y-(46+f*44)*pb;
  polygon([[front.x,yy],[back.x,by],[back.x,by+3*pb],[front.x,yy+3*pa]],'#c6a38e');
 }
 if(v%2===0){let x0=front.x+side*8*pa;let x1=front.x+side*(wide-10)*pa;let y0=front.y-44*pa;polygon([[x0,y0],[x1,y0],[x1+side*6*pa,y0+11*pa],[x0+side*6*pa,y0+11*pa]],v%3===0?'#b55256':'#347a70');for(let j=0;j<4;j++){let x=x0+(x1-x0)*j/4;ctx.strokeStyle='#e8d2a5';ctx.lineWidth=3*pa;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x+side*6*pa,y0+11*pa);ctx.stroke()}}
 if(v%3===0){let x=front.x+side*62*pa;ctx.fillStyle='#f7be70';ctx.fillRect(x-22*pa,front.y-77*pa,44*pa,15*pa);ctx.fillStyle='#294353';ctx.font='900 '+Math.max(3,8*pa)+'px system-ui';ctx.textAlign='center';ctx.fillText(['ЧАЙ','КНИГИ','КИНО'][v%3],x,front.y-66*pa)}
}
function scene(){
ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*offX,dpr*offY);
let sky=ctx.createLinearGradient(0,0,0,horizon+70);sky.addColorStop(0,'#375b88');sky.addColorStop(.48,'#ad8ca0');sky.addColorStop(.8,'#efb092');sky.addColorStop(1,'#f7cf9a');ctx.fillStyle=sky;ctx.fillRect(-150,-300,W+300,H+600);
let glow=ctx.createRadialGradient(330,149,10,330,149,120);glow.addColorStop(0,'#ffe6b2');glow.addColorStop(.45,'#ffd7a388');glow.addColorStop(1,'#ffd7a300');ctx.fillStyle=glow;ctx.fillRect(120,10,330,290);ctx.fillStyle='#ffe0a0';ctx.beginPath();ctx.arc(332,142,47,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#f3ceb887';for(let i=0;i<5;i++){let x=15+i*100,y=82+(i*37%90);ctx.beginPath();ctx.ellipse(x,y,39+i*8,5,0,0,Math.PI*2);ctx.fill()}
for(let b of buildings){ctx.fillStyle=b.col;ctx.fillRect(b.x,horizon-b.h,b.w,b.h);ctx.fillStyle='#e5bd92';for(let y=horizon-b.h+8;y<horizon-4;y+=14){if((y+b.x)%3)ctx.fillRect(b.x+4,y,4,5);ctx.fillRect(b.x+12,y,4,5)}}
let base=ctx.createLinearGradient(0,horizon,0,H);base.addColorStop(0,'#6e7c80');base.addColorStop(1,'#42575c');ctx.fillStyle=base;ctx.fillRect(-100,horizon,W+200,H-horizon+200);
let asphalt=ctx.createLinearGradient(0,horizon,0,H);asphalt.addColorStop(0,'#727a7d');asphalt.addColorStop(.5,'#324c5a');asphalt.addColorStop(1,'#203a4d');polygon([[W/2-22,horizon],[W/2+22,horizon],[W+55,H+50],[-55,H+50]],asphalt);
for(let side of [-1,1]){let e=project(-90,1+side*1.57),far=project(depthMax,1+side*1.59);polygon([[far.x,horizon],[e.x,H+40],[e.x+side*59,H+40],[far.x+side*3,horizon]],'#9aa398');polygon([[far.x,horizon],[e.x,H+40],[e.x+side*6,H+40],[far.x+side*1,horizon]],'#e3c6a0');}
let street=(s.distance%130)/130;
for(let i=0;i<25;i++){let z=depthMax-(i+street)*depthMax/25;let a=project(z,-.58),b=project(z,.5),c=project(z,1.5),e=project(z,2.58);let w=2+a.p*9;ctx.strokeStyle='rgba(220,201,166,0.09)';ctx.lineWidth=Math.max(.35,2*a.p);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(e.x,e.y);ctx.stroke();ctx.strokeStyle='#d9b579';ctx.lineWidth=w*.55;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x,b.y+15*a.p);ctx.moveTo(c.x,c.y);ctx.lineTo(c.x,c.y+15*a.p);ctx.stroke()}
let streetBuildings=[];for(let side of [-1,1])for(let i=0;i<8;i++){let z=((i*245)-(s.distance%245)+depthMax)%depthMax;streetBuildings.push({z,side,index:i+Math.floor(s.distance/245)})}streetBuildings.sort((a,b)=>b.z-a.z);for(let obj of streetBuildings){drawBuilding(obj.z,obj.side,obj.index);let post=project(obj.z,obj.side*1.8+1),h=150*post.p;ctx.strokeStyle='#243d47';ctx.lineWidth=5*post.p;ctx.beginPath();ctx.moveTo(post.x,post.y);ctx.lineTo(post.x,post.y-h);ctx.lineTo(post.x-obj.side*28*post.p,post.y-h);ctx.stroke();let lx=post.x-obj.side*28*post.p,ly=post.y-h;let lamp=ctx.createRadialGradient(lx,ly,0,lx,ly,28*post.p);lamp.addColorStop(0,'#ffdc88');lamp.addColorStop(1,'#ffdc8800');ctx.fillStyle=lamp;ctx.fillRect(lx-28*post.p,ly-28*post.p,56*post.p,56*post.p);ctx.fillStyle='#ffdd91';ctx.fillRect(lx-7*post.p,ly-3*post.p,16*post.p,6*post.p)}
let sorted=s.rows.slice().sort((a,b)=>b.z-a.z);for(let r of sorted){if(r.hit||r.z>depthMax)continue;drawProp(r)}
let char=project(0,s.x),jy=jumpHeight(),h=177,w=151;ctx.fillStyle='rgba(8,19,34,.45)';ctx.beginPath();ctx.ellipse(char.x,char.y+5,45*(1-jy/300),11,0,0,Math.PI*2);ctx.fill();let frame=s.jump>0?12+(s.jump<.4?1:0):s.slide>0?14+(s.slide<.34?1:0):Math.floor(s.frame)%12;if(runner.complete&&runner.naturalWidth)ctx.drawImage(runner,frame%4*192,Math.floor(frame/4)*224,192,224,char.x-w/2,char.y-h-jy,w,h);
}
function drawProp(r){let a=project(r.z,r.lane),p=a.p;if(p<.002)return;let size=(r.type==='van'?176:r.type==='arch'?174:164)*p;if(r.type==='coin'){let t=clock*5+r.z*.012;ctx.fillStyle='#cd8a30';ctx.shadowColor='#f5ab41';ctx.shadowBlur=8*p;ctx.beginPath();ctx.ellipse(a.x,a.y-40*p,Math.max(2,18*p*Math.abs(Math.cos(t))),22*p,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdc82';ctx.beginPath();ctx.ellipse(a.x,a.y-40*p,Math.max(1,12*p*Math.abs(Math.cos(t))),17*p,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff1a4';ctx.lineWidth=2*p;ctx.stroke();ctx.shadowBlur=0;return}let idx={barrier:0,van:1,arch:2,magnet:3}[r.type];if(r.type==='magnet')size*=.6;if(props.complete&&props.naturalWidth)ctx.drawImage(props,idx*256,0,256,256,a.x-size/2,a.y-size,size,size)}
function loop(t){let dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;update(dt);scene();requestAnimationFrame(loop)}
display();requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
