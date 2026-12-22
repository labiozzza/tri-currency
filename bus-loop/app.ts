import {busy} from './endless';
import {arrows} from './roads';
import {create,tick,launch,N,M,colors,palette,marks,cap,open,type Game} from './endless';
import {draw,W,H,col,row} from './scene';
import {cue,unlock,setAudio,setMotor} from './audio';
import {frames} from './cat-frames';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const base='bus-loop-stadium-v3',motion=matchMedia('(prefers-reduced-motion: reduce)');
function get(k:string){try{return localStorage.getItem(base+'-'+k)}catch{return null}}
function set(k:string,v:string){try{localStorage.setItem(base+'-'+k,v)}catch{}}
let g:Game=create(),best=Number(get('best'))||0,sound=get('sound')==='on',pause=false,reason='intro',n='',last=0,acc=0,noticeTime=0,danceFrom=0;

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
function tap(i:number,j:number){
 if(pause||g.lost||modal.open)return;
 unlock();if(launch(g,i,j)){cue('start');danceFrom=performance.now();toast('Транспорт едет на малую парковку')}
 else{cue('blocked');toast(busy(g)?'На дороге уже есть транспорт':!open(g.q,i,j)?'Путь по стрелке перекрыт':'Нет свободного места для посадки')}
 update();
}
let gesture={x:0,y:0};
canvas.addEventListener('pointerdown',e=>{e.preventDefault();gesture={x:e.clientX,y:e.clientY}});
canvas.addEventListener('pointerup',e=>{
 e.preventDefault();if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>22)return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 const i=Math.round((x-col(0))/67),j=Math.round((y-row(0))/47);
 if(i>=0&&i<N&&j>=0&&j<M&&Math.abs(x-col(i))<30&&Math.abs(y-row(j))<25)tap(i,j);
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let lc=0;
function update(){
 $('score').textContent=String(g.score);$('best').textContent=String(best);
 const cc=colors(g);
 if(cc!==lc){$('legend').innerHTML=palette.slice(0,cc).map((cl,i)=>'<span style="background:'+cl+'">'+marks[i]+'</span>').join('');lc=cc}
 const waiting=4-g.bays.filter(Boolean).length;
 hud.textContent=performance.now()<noticeTime?n:waiting?'Свободные места: '+waiting:'Все места заняты · идёт посадка';
 for(const [idx,b] of keyboard.entries()){const i=Math.floor(idx/M),j=idx%M,v=g.q[i][j];b.tabIndex=v?0:-1;if(v)b.ariaLabel=[marks[v.c],['Мопед','Легковая машина','Микроавтобус','Автобус'][v.k],cap[v.k]+' мест',arrows[v.dir],open(g.q,i,j)?'Свободный выезд':'Путь перекрыт',i+1].join(' ')}
}
function dialog(kind:string){
 reason=kind;pause=true;acc=0;setMotor(false);
 $('title').textContent=kind==='lost'?'Парковка встала':kind==='pause'?'Пауза':kind==='reset'?'Начать заново?':'После матча';
 $('message').textContent=kind==='lost'?'Все места заняты, но за полный круг не осталось пассажиров нужных цветов. Уехали: '+g.score+'.':kind==='pause'?'Игра и игровое время остановлены.':kind==='reset'?'Этот заезд закончится. Рекорд сохранится.':'Выбери транспорт, путь которого свободен по стрелке. Пассажиры того же цвета сядут, проходя мимо. Полный транспорт сдаст назад и уедет.';
 $('continue').textContent=kind==='pause'?'Продолжить':kind==='lost'||kind==='reset'?'Заново':'Начать';
 if(!modal.open)modal.showModal();
}
$('continue').onclick=()=>{unlock();if(reason==='lost'||reason==='reset'){g=create(Date.now());noticeTime=0;restUntil=0}if(reason==='intro')set('seen','yes');modal.close();pause=false;last=0;update()};
modal.addEventListener('cancel',e=>{e.preventDefault();if(reason==='pause'||reason==='reset'){modal.close();pause=false;last=0}});
$('pause').onclick=()=>dialog('pause');$('reset').onclick=()=>dialog('reset');
function soundUI(){$('sound').setAttribute('aria-pressed',String(sound));$('sound').textContent=sound?'♫':'♩';$('sound').title=sound?'Выключить звук':'Включить звук'}
$('sound').onclick=()=>{sound=!sound;set('sound',sound?'on':'off');setAudio(sound);unlock();soundUI();toast(sound?'Звук включён':'Звук выключен')};
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){setMotor(false);if(!pause&&!g.lost)dialog('pause')}});
let stepCue=0;
function loop(t:number){
 if(last&&!pause&&!g.lost&&!document.hidden){const delta=Math.min(66,t-last);acc+=delta;
 while(acc>=1000/60){
  tick(g);acc-=1000/60;
  for(const event of new Set(g.events)){if(event==='steps'&&g.t-stepCue>8){cue('steps');stepCue=g.t}
  else if(event==='door'||event==='brake')cue(event);
  else if(event==='departed'){toast('Полный салон уехал');danceFrom=t;}
  else if(event==='lost'){cue('blocked');dialog('lost')}}
 }
 if(g.score>best){best=g.score;set('best',String(best))}
 if(g.t%7===0)update();
 }
 setMotor(!pause&&!g.lost&&!document.hidden&&g.bays.some(v=>v&&v.state!=='park'));
 last=t;canvas.dataset.traffic=g.bays.find(b=>b&&b.state!=='park')?.state??(g.refill?'refill':'idle');draw(c,g,t,!pause&&!motion.matches,pause?0:acc/(1000/60));catFrame(t);requestAnimationFrame(loop);
}
setAudio(sound);soundUI();update();if(!get('seen'))dialog('intro');requestAnimationFrame(loop);
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
