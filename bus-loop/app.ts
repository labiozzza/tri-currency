import { cue,setAudio,setMotor,unlock } from './audio';
import { draw, garageBus } from './art';
import { catPlay } from './cat';
import {level,start,launch,tick,cleared,active,mod,type Game} from './engine';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const savedKey='bus-loop-save-v1', colors=['#ff8796','#87b5ff','#78dab3','#f4ce71'], symbols=['●','■','▲','◆'],arrows=['↑','→','↓','←'];
type Save={n:number,best:Record<number,{moves:number,time:number}>,theme:string,sound:boolean,vibrate:boolean,patterns:boolean,seen:boolean};
const initial:Save={n:0,best:{},theme:'system',sound:false,vibrate:false,patterns:false,seen:false};
function decode(raw:unknown):Save{
 if(!raw||typeof raw!=='object')throw Error('Не файл Bus Loop');
 const s=raw as Save;if(!Number.isInteger(s.n)||s.n<0||s.n>=30||!s.best||!['system','light','dark'].includes(s.theme)||!['sound','vibrate','patterns','seen'].every(k=>typeof s[k as keyof Save]==='boolean'))throw Error('Некорректный прогресс');
 for(const [k,v] of Object.entries(s.best))if(!/^\d{1,2}$/.test(k)||+k>=30||!v||!Number.isInteger(v.moves)||v.moves<1||!Number.isFinite(v.time)||v.time<=0)throw Error('Некорректный рекорд');return {...initial,...s};
}
let settings:Save=initial;try{const v=localStorage.getItem(savedKey);if(v)settings=decode(JSON.parse(v))}catch{}
function save(){try{localStorage.setItem(savedKey,JSON.stringify(settings))}catch{}}
let index=settings.n,g:Game=start(level(index)),paused=false,notice='',last=-1,hold=false;
const canvas=document.querySelector('canvas')!,cx=canvas.getContext('2d')!,dialog=$<HTMLDialogElement>('panel'), select=$<HTMLSelectElement>('levels');
const park=$('parking');
function theme(){if(settings.theme==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=settings.theme}
function refreshSelect(){select.replaceChildren();for(let i=0;i<30;i++){const opt=new Option((i+1)+(settings.best[i]?' ✓':''),String(i));opt.disabled=i>settings.n;select.add(opt)}select.value=String(index)}
function reset(i=index){index=i;g=start(level(i));paused=false;hold=false;last=-1;previousFleet=[];lastBoard=-100;notice='';refreshSelect();fillParking();sync()}
function fillParking(){
 park.style.gridTemplateColumns='repeat('+g.w+',minmax(0,1fr))';park.replaceChildren();
 for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
  const i=g.buses.findIndex(b=>b.x===x&&b.y===y);
  const e=document.createElement(i<0?'div':'button');e.className='tile';if(i<0)e.classList.add('empty');else{e.dataset.bus=String(i);e.addEventListener('click',()=>dispatch(i))}park.append(e);
 }
}
function dispatch(i:number){if(paused||hold)return;unlock();if(launch(g,i)){notice='Автобус выехал';catPlay();cue('start');if(settings.vibrate)navigator.vibrate?.(12)}else{notice=active(g)>=3?'На маршруте уже три автобуса.':'Путь занят или автобус уже в рейсе.';cue('blocked');const target=park.querySelector('[data-bus="'+i+'"]');target?.classList.remove('bounce');requestAnimationFrame(()=>target?.classList.add('bounce'))}sync()}
const btn=(label:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
function show(title:string,desc:string,els:HTMLElement[]=[]){$('pt').textContent=title;$('pd').textContent=desc;$('options').replaceChildren(...els);hold=true;if(!dialog.open)dialog.showModal()}
dialog.addEventListener('close',()=>{hold=false});
function finish(){
 if(g.status==='play')return;const won=g.status==='won';
 if(won){cue('victory');catPlay();const before=settings.best[index];const score={moves:g.moves,time:g.t/60};if(!before||score.moves<before.moves||(score.moves===before.moves&&score.time<before.time))settings.best[index]=score;settings.n=Math.max(settings.n,Math.min(29,index+1));save();refreshSelect()}
 show(won?'Маршрут завершён!':'Выезд заблокирован',won?'Все пассажиры уехали. Ходов: '+g.moves+'. Время: '+Math.round(g.t/60)+' с.':'Нет рейса, который сможет заполнить салон и освободить клетку.',[...(won&&index<29?[btn('Следующий уровень',()=>{dialog.close();reset(index+1)})]:[]),btn('Сыграть ещё',()=>{dialog.close();reset()})]);
}
function sync(){
 $('scores').textContent=g.moves+' ход. · '+Math.floor(g.t/60)+' с';$('route').textContent='Уехали: '+g.people.filter(p=>p.state==='departed').length+' / '+g.people.length+' · В рейсе: '+active(g)+'/3';$('notice').textContent=notice;
 ($('pause') as HTMLButtonElement).textContent=paused?'Продолжить':'Пауза';
 for(const node of park.querySelectorAll<HTMLButtonElement>('[data-bus]')){
  const id=Number(node.dataset.bus),b=g.buses[id];
  node.classList.toggle('empty',b.state==='departed');node.classList.toggle('active',b.state!=='parked');node.classList.toggle('blocked',b.state==='parked'&&!cleared(g,id));
  const label=b.state==='departed'?'':garageBus(b)+'<span class=garage-readout>'+symbols[b.c]+' '+arrows[b.dir]+' <small>'+b.load.length+'/'+b.cap+'</small></span>';
  if(node.innerHTML!==label)node.innerHTML=label;
  node.style.setProperty('--bus',colors[b.c]);node.disabled=paused||b.state!=='parked';node.title='Автобус '+symbols[b.c]+', '+b.load.length+' из '+b.cap+' мест';
 }
}
select.onchange=()=>reset(Number(select.value));$('retry').onclick=()=>reset();$('pause').onclick=()=>{paused=!paused;sync()};
$('settings').onclick=()=>{
 const options=document.createElement('select');for(const [value,label] of [['system','Как в системе'],['light','Светлая'],['dark','Тёмная']])options.add(new Option(label,value));options.value=settings.theme;options.ariaLabel='Тема';options.onchange=()=>{settings.theme=options.value;theme();save()};
 const flags=(key:'sound'|'vibrate'|'patterns',label:string)=>{const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=settings[key];input.onchange=()=>{settings[key]=input.checked;setAudio(settings.sound);unlock();save()};l.append(input,' '+label);return l};
 const file=document.createElement('input');file.type='file';file.accept='application/json,.json';file.hidden=true;file.onchange=async()=>{try{const f=file.files?.[0];if(!f||f.size>100000)throw Error('Неверный размер');const candidate=decode(JSON.parse(await f.text()));if(confirm('Заменить сохранённый прогресс?')){settings=candidate;save();theme();dialog.close();reset(settings.n)}}catch{alert('Файл прогресса не принят.')}};
 show('Настройки','Сохраняются на этом устройстве.',[options,flags('sound','Звук'),flags('vibrate','Вибрация, если поддерживается'),flags('patterns','Символы крупнее'),btn('Экспорт прогресса',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(settings)],{type:'application/json'}));a.download='bus-loop-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}),btn('Импорт прогресса',()=>file.click()),file]);
}
document.addEventListener('visibilitychange',()=>{last=-1;if(document.hidden){paused=true;sync()}});
let prev='play',acc=0,lastBoard=-100,previousFleet:string[]=[];
function loop(t:number){
 if(last>=0&&!paused&&!hold&&g.status==='play'){
  acc+=Math.min(66,t-last);
  while(acc>=1000/60){tick(g);acc-=1000/60}
  if(g.t%7===0)sync();
  if(g.t-lastBoard>17&&g.people.some(p=>p.state==='boarding')){cue('steps');lastBoard=g.t}
  for(const [i,b] of g.buses.entries()){const prev=previousFleet[i];if(prev&&prev!==b.state){
    if(b.state==='departing')cue('door');
    if((b.state==='parked'&&prev==='return')||b.state==='departed')cue('brake');
   }previousFleet[i]=b.state}
 }else acc=0;
 setMotor(!paused&&!hold&&!document.hidden&&g.status==='play'&&active(g)>0);
 last=t;if(prev!==g.status){prev=g.status;sync();finish()}
 draw(cx,g,t,settings.patterns,paused||hold||g.status!=='play');requestAnimationFrame(loop);
}
setAudio(settings.sound);theme();reset();requestAnimationFrame(loop);
if(!settings.seen){settings={...settings,seen:true};save();show('Добро пожаловать в Bus Loop','Выезжай по стрелке, подбирай пассажиров со своим символом, освобождай места полными рейсами. Автобус с неполным салоном вернётся с пассажирами.')}
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
