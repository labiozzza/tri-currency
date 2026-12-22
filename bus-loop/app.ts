import {freeBays,waitingFor,requests} from './endless';
import {contactVisual} from './contact';
import {liveBodies} from './traffic';
import {arrows,holding,duration} from './roads';
import {create,tick,launch,N,M,colors,palette,marks,cap,open,type Game,type Probe} from './endless';
import {draw,W,H,col,row} from './scene';
import {cue,unlock,setAudio,setMotor} from './audio';
import {frames} from './cat-frames';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const base='bus-loop-stadium-v3',motion=matchMedia('(prefers-reduced-motion: reduce)');
function get(k:string){try{return localStorage.getItem(base+'-'+k)}catch{return null}}
function set(k:string,v:string){try{localStorage.setItem(base+'-'+k,v)}catch{}}
function restore():Game|null{
 const raw=get('run-v5');if(!raw||raw.length>100000)return null;
 try{
  const j=JSON.parse(raw);const q=j?.run;
  if(j.schema!==1||!q||!Number.isFinite(q.score)||!Number.isInteger(q.t)||q.t<0||q.q?.length!==N||!q.q.every((col:unknown[])=>Array.isArray(col)&&col.length===M)||q.bays?.length!==4||!Array.isArray(q.crowd)||q.crowd.length>180||!Array.isArray(q.line)||q.line.length>80||!Array.isArray(q.deck)||!Array.isArray(q.events))return null;
  if([...q.crowd,...q.line].some(p=>!p||!Number.isFinite(p.p)||p.c<0||p.c>=10))return null;
  if([...q.q.flat(),...q.bays,q.refill?.v].filter(Boolean).some(v=>!Number.isInteger(v.dir)||v.dir<0||v.dir>2||v.k<0||v.k>=cap.length||v.c<0||v.c>=10))return null;
  // v13 saves store a single refill at the bottom; v14 may reserve
  // an accessible interior cell. Keep the old motion and exact age intact.
  if(q.refill){const r=q.refill,j=r.row??M-1;
   if(!Number.isInteger(r.lane)||r.lane<0||r.lane>=N||!Number.isInteger(j)||j<0||j>=M||q.q[r.lane][j]||!r.v?.route||!Array.isArray(r.v.route.points)||r.v.route.points.length<2||!r.v.route.points.flat().every(Number.isFinite)||!Number.isInteger(r.age)||r.age<0||r.age>=r.v.route.ticks)q.refill=null;
  }
  const pending=Array.isArray(q.pending)?q.pending.slice(0,4):[];q.pending=[];
  for(const p of pending)if(p&&Number.isInteger(p.lane)&&Number.isInteger(p.row)&&Number.isInteger(p.bay)&&p.lane>=0&&p.lane<N&&p.row>=0&&p.row<M&&p.bay>=0&&p.bay<4&&!q.bays[p.bay]&&q.q[p.lane][p.row]?.id===p.id&&!q.pending.some((x:{id:number,bay:number})=>x.id===p.id||x.bay===p.bay))q.pending.push(p);
  q.probes=(Array.isArray(q.probes)?q.probes:[]).slice(0,30).filter((p:Probe)=>p&&Number.isInteger(p.lane)&&Number.isInteger(p.row)&&q.q[p.lane]?.[p.row]?.id===p.id&&p.route?.bump===true&&p.route.points?.length===2&&p.route.points.flat().every(Number.isFinite)&&Number.isInteger(p.route.ticks)&&p.route.ticks>=8&&p.route.ticks<220&&Number.isInteger(p.age)&&p.age>=0&&p.age<duration(p.route));
  return q;
 }catch{return null}
}
let g:Game=restore()||create(),best=Math.max(Number(get('best'))||0,g.score),sound=get('sound')==='on',pause=false,reason='intro',n='',last=0,acc=0,noticeTime=0,danceFrom=0,visual=0;
let impactMs=-Infinity;
let raf:number|null=null,veiled=document.hidden,savedTick=-1;
function saveRun(){
 if(savedTick===g.t)return;
 set('run-v5',JSON.stringify({schema:1,run:g}));set('best',String(best));savedTick=g.t;
}
function requestLoop(){if(raf===null&&!veiled&&!document.hidden)raf=requestAnimationFrame(loop)}
function hide(){
 veiled=true;last=0;acc=0;gestures.clear();
 if(raf!==null){cancelAnimationFrame(raf);raf=null}
 setMotor(false);saveRun();
}
function reveal(){if(document.hidden)return;veiled=false;last=0;acc=0;requestLoop();}
const board=$('board'),canvas=board.querySelector('canvas')!,c=canvas.getContext('2d')!,modal=$<HTMLDialogElement>('modal');
const hud=$('notice'),cat=document.createElement('div'),catImage=new Image();
cat.id='bus-cat';cat.ariaHidden='true';catImage.alt='';cat.append(catImage);board.append(cat);
Object.keys(frames).forEach(k=>{const i=new Image();i.src='./cat/'+k+'.png'});
let track=1,x=253,d=1,handoff=0,from=0,to=0,restUntil=0,ct=0;
const rails=[[32,107,376],[180,335,386]];
const keyboard:HTMLButtonElement[]=[];
($('keys')).replaceChildren();
for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=document.createElement('button');a.style.left=(col(i)-19)/W*100+'%';a.style.top=(row(j)-17)/H*100+'%';a.style.width='9%';a.style.height='5%';a.tabIndex=0;
 a.onclick=()=>tap(i,j);$('keys').append(a);keyboard.push(a)}
function catFrame(t:number){
 const r=board.getBoundingClientRect();if(!r.width)return;
 let [left,right,y]=rails[track],state='idle',cx=x,cy=y;const dt=Math.min(36,t-(ct||t));ct=t;
 if(!motion.matches&&!pause&&!modal.open&&!document.hidden){
 if(handoff){
  const into=Math.min(1,(t-handoff)/390),target=rails[1-track];
  cx=from+(to-from)*into;cy=y+(target[2]-y)*into-30*4*into*(1-into);state='jump';
  if(into===1){handoff=0;track=1-track;x=to;state='run';}
 }else if(t-danceFrom<850&&danceFrom){state='play'}
 else if(t>restUntil){state='run';x+=d*dt*.052;
  if(x>=right||x<=left){x=x>=right?right:left;
   if(track===1&&d<0||track===0&&d>0){handoff=t;from=x;to=track?rails[0][1]:rails[1][0]}
   else{d=-d;restUntil=t+1170;state='idle'}
  }cx=x;
 }}
 const count=state==='run'?5:state==='idle'?3:4,key=state+'-'+(motion.matches?0:Math.floor(t/(state==='idle'?340:108))%count);
 const [w,h,paw,middle]=frames[key],s=(r.width/W)*36/w;
 cat.style.transform='translate('+cx/W*r.width+'px,'+cy/H*r.height+'px)';
 if(catImage.dataset.frame!==key){catImage.src='./cat/'+key+'.png';catImage.dataset.frame=key}
 catImage.style.cssText='width:'+w*s+'px;height:'+h*s+'px;left:'+(-(d<0?w-middle:middle)*s)+'px;top:'+(-paw*s)+'px;transform:scaleX('+d+');';
 cat.dataset.state=state;cat.dataset.track=String(track);cat.dataset.x=String(cx);cat.dataset.y=String(cy);
}
function toast(s:string){n=s;noticeTime=performance.now()+2600}
const yielding=()=>g.bays.filter(v=>v?.state==='drive'&&v.route&&holding(v.route,v.age)).length;
function impact(){impactMs=visual;cue('impact');toast('Столкновение · машина сдаёт назад')}
function tap(i:number,j:number){
 if(pause||g.lost||modal.open)return;
 unlock();
 if(launch(g,i,j)){
  savedTick=-1;saveRun();
  if(g.probes?.some(p=>p.age===0&&p.lane===i&&p.row===j)){cue('start');toast('Машина пробует проехать')}
  else if(waitingFor(g,i,j))toast('Выезд принят · машина ждёт безопасный проезд');
  else{cue('start');danceFrom=visual;toast('Транспорт едет на малую парковку')}
 }else if(g.events.at(-1)==='impact'){impactMs=visual;cue('impact');toast('Путь перекрыт · нет места для манёвра')}
 else{cue('blocked');toast(waitingFor(g,i,j)?'Эта машина уже ждёт выезда':!open(g.q,i,j)?'Путь по стрелке перекрыт':'Нет свободного места для посадки')}
 update();
}
const gestures=new Map<number,{x:number,y:number}>();
canvas.addEventListener('pointerdown',e=>{e.preventDefault();gestures.set(e.pointerId,{x:e.clientX,y:e.clientY})});
canvas.addEventListener('pointerup',e=>{
 e.preventDefault();const gesture=gestures.get(e.pointerId);gestures.delete(e.pointerId);if(!gesture||Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>22)return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 const i=Math.round((x-col(0))/67),j=Math.round((y-row(0))/47);
 if(i>=0&&i<N&&j>=0&&j<M&&Math.abs(x-col(i))<30&&Math.abs(y-row(j))<25)tap(i,j);
});
canvas.addEventListener('pointercancel',e=>gestures.delete(e.pointerId));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
// Keep gameplay in its fitted viewport on desktop trackpads/keyboards too.
// Browser/OS accessibility zoom controls outside DOM delivery are untouched.
window.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)e.preventDefault()},{capture:true,passive:false});
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(['+','-','=','_','0'].includes(e.key)||['NumpadAdd','NumpadSubtract','Numpad0'].includes(e.code)))e.preventDefault()},{capture:true,passive:false});
let lc=0;
function update(){
 $('score').textContent=String(g.score);$('best').textContent=String(best);
 const cc=colors(g);
 if(cc!==lc){$('legend').innerHTML=palette.slice(0,cc).map((cl,i)=>'<span style="background:'+cl+'">'+marks[i]+'</span>').join('');lc=cc}
 const waiting=freeBays(g).length,queued=requests(g).length+yielding(),active=g.bays.filter(v=>v&&v.state!=='park').length-yielding();
 const warning=performance.now()<noticeTime&&/^(Путь|Столкновение|Нет|Эта|Машина пробует|Пропускает)/.test(n);
 hud.textContent=!warning&&(queued||active>1)?'Едут: '+active+(queued?' · ждут: '+queued:' · места: '+waiting):performance.now()<noticeTime?n:g.queueHeld?'Очередь ждёт: круг заполнен':waiting?'Очередь движется · места: '+waiting:'Очередь движется · все места заняты';
 for(const [idx,b] of keyboard.entries()){const i=Math.floor(idx/M),j=idx%M,v=g.q[i][j];b.tabIndex=v?0:-1;if(v)b.ariaLabel=[marks[v.c],['Мопед','Легковая машина','Микроавтобус','Автобус'][v.k],cap[v.k]+' мест',arrows[v.dir],waitingFor(g,i,j)?'Выезд запрошен, ждёт':open(g.q,i,j)?'Свободный выезд':'Путь перекрыт',i+1].join(' ')}
}
function dialog(kind:string){
 reason=kind;pause=true;acc=0;gestures.clear();setMotor(false);saveRun();
 $('title').textContent=kind==='lost'?'Парковка встала':kind==='pause'?'Пауза':kind==='reset'?'Начать заново?':'После матча';
 $('message').textContent=kind==='lost'?'Все места заняты, но за полный круг не осталось пассажиров нужных цветов. Уехали: '+g.score+'.':kind==='pause'?'Игра и игровое время остановлены.':kind==='reset'?'Этот заезд закончится. Рекорд сохранится.':'Выбирай несколько машин со свободным путём по стрелке. Если встречают транспорт на ходу, они пропустят его и поедут дальше сами. Жёлтый значок II показывает ожидание. Если выезд закрыт стоящей машиной, транспорт остановится у неё и сдаст назад. Пассажиры того же цвета сядут, проходя мимо. Длинная очередь показывает, кто зайдёт дальше. Когда круг заполнен, она ждёт. Полный транспорт сдаст назад и уедет.';
 $('continue').textContent=kind==='pause'?'Продолжить':kind==='lost'||kind==='reset'?'Заново':'Начать';
 if(!modal.open)modal.showModal();
}
$('continue').onclick=()=>{unlock();if(reason==='lost'||reason==='reset'){g=create(Date.now());noticeTime=0;restUntil=0;savedTick=-1;saveRun()}if(reason==='intro')set('seen','yes');modal.close();pause=false;last=0;update()};
modal.addEventListener('cancel',e=>{e.preventDefault();if(reason==='pause'||reason==='reset'){modal.close();pause=false;last=0}});
$('pause').onclick=()=>dialog('pause');$('reset').onclick=()=>dialog('reset');
function soundUI(){$('sound').setAttribute('aria-pressed',String(sound));$('sound').textContent=sound?'♫':'♩';$('sound').title=sound?'Выключить звук':'Включить звук'}
$('sound').onclick=()=>{sound=!sound;set('sound',sound?'on':'off');setAudio(sound);unlock();soundUI();toast(sound?'Звук включён':'Звук выключен')};
document.addEventListener('visibilitychange',()=>document.hidden?hide():reveal());
document.addEventListener('freeze',hide);
document.addEventListener('resume',reveal);
window.addEventListener('pagehide',hide);
window.addEventListener('pageshow',reveal);
window.addEventListener('focus',()=>{if(veiled&&!document.hidden)reveal();else requestLoop()});
window.addEventListener('blur',saveRun);
let stepCue=0;
function loop(t:number){
 raf=null;if(veiled||document.hidden){hide();return;}
 if(last&&!pause&&!g.lost&&!document.hidden){const delta=Math.min(66,Math.max(0,t-last));acc+=delta;visual+=delta;
 while(acc>=1000/60){
  tick(g);acc-=1000/60;
  for(const event of new Set(g.events)){if(event==='steps'&&g.t-stepCue>8){cue('steps');stepCue=g.t}
  else if(event==='start'){cue('start');danceFrom=visual;toast('Машина выехала, путь свободен')}
  else if(event==='impact')impact();
  else if(event==='yield'){cue('brake');toast('Пропускает транспорт · сама продолжит движение')}
  else if(event==='resume-drive'){cue('start');toast('Проезд освободился · машина продолжает движение')}
  else if(event==='door'||event==='brake')cue(event);
  else if(event==='departed'){toast('Полный салон уехал');danceFrom=visual;}
  else if(event==='lost'){cue('blocked');dialog('lost')}}
 }
 if(g.score>best){best=g.score;set('best',String(best))}
 if(g.t%7===0)update();if(g.t-savedTick>=120||g.lost)saveRun();
 }
 setMotor(!pause&&!g.lost&&!document.hidden&&(!!g.refill||(g.probes?.length||0)>0||g.bays.some(v=>v&&v.state!=='park'&&(!v.route||!holding(v.route,v.age)))));
 last=t;canvas.dataset.tick=String(g.t);canvas.dataset.entry=String(g.entryCount);canvas.dataset.queued=String(g.line.length);canvas.dataset.queueHeld=String(g.queueHeld);canvas.dataset.traffic=g.bays.find(b=>b&&b.state!=='park')?.state??(g.refill?'refill':'idle');const moving=liveBodies(g,pause?0:acc/(1000/60)).filter(v=>v.moving);canvas.dataset.moving=String(moving.length);canvas.dataset.pending=String(requests(g).length);canvas.dataset.motion=JSON.stringify(moving);canvas.dataset.yielding=String(yielding());canvas.dataset.probe=String(g.probes?.length||0);canvas.dataset.occupied=String(g.q.flat().filter(Boolean).length);canvas.dataset.departed=String(g.departed);canvas.dataset.refill=JSON.stringify(g.refill?{id:g.refill.v.id,lane:g.refill.lane,row:g.refill.row??M-1,age:g.refill.age,ticks:g.refill.v.route?.ticks}:null);
 const dt=visual-impactMs,shake=!pause&&!motion.matches&&dt<185?(1-dt/185)*Math.sin(dt/8)*2.7:0;
 canvas.dataset.impact=String(!pause&&dt<185);canvas.dataset.shake=String(shake);canvas.dataset.contact=JSON.stringify(contactVisual(g,pause?0:acc/(1000/60),!pause&&!motion.matches));
 c.save();if(shake){c.fillStyle='#262239';c.fillRect(0,0,W,H);c.translate(shake,-shake*.35)}
 draw(c,g,visual,!pause&&!motion.matches,pause?0:acc/(1000/60));c.restore();catFrame(visual);requestLoop();
}
setAudio(sound);soundUI();update();if(g.lost)dialog('lost');else if(!get('seen'))dialog('intro');requestLoop();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
