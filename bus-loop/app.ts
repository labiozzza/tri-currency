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
let index=settings.n,g:Game=start(level(index)),paused=false,notice='',last=-1,hold=false, audio:AudioContext|undefined;
const canvas=document.querySelector('canvas')!,cx=canvas.getContext('2d')!,dialog=$<HTMLDialogElement>('panel'), select=$<HTMLSelectElement>('levels');
const park=$('parking');
function beep(freq:number){if(settings.vibrate)navigator.vibrate?.(12);if(!settings.sound)return;try{audio??=new AudioContext();void audio.resume();const s=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;s.frequency.value=freq;v.gain.setValueAtTime(.045,t);v.gain.exponentialRampToValueAtTime(.001,t+.14);s.connect(v).connect(audio.destination);s.start();s.stop(t+.15)}catch{}}
function theme(){if(settings.theme==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=settings.theme}
function refreshSelect(){select.replaceChildren();for(let i=0;i<30;i++){const opt=new Option((i+1)+(settings.best[i]?' ✓':''),String(i));opt.disabled=i>settings.n;select.add(opt)}select.value=String(index)}
function reset(i=index){index=i;g=start(level(i));paused=false;hold=false;last=-1;notice='';refreshSelect();fillParking();sync()}
function fillParking(){
 park.style.gridTemplateColumns='repeat('+g.w+',minmax(0,1fr))';park.replaceChildren();
 for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
  const i=g.buses.findIndex(b=>b.x===x&&b.y===y);
  const e=document.createElement(i<0?'div':'button');e.className='tile';if(i<0)e.classList.add('empty');else{e.dataset.bus=String(i);e.addEventListener('click',()=>dispatch(i))}park.append(e);
 }
}
function dispatch(i:number){if(paused||hold)return;if(launch(g,i)){notice='Автобус выехал';catPlay();beep(600)}else{notice=active(g)>=3?'На маршруте уже три автобуса.':'Путь занят или автобус уже в рейсе.';beep(170)}sync()}
const btn=(label:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
function show(title:string,desc:string,els:HTMLElement[]=[]){$('pt').textContent=title;$('pd').textContent=desc;$('options').replaceChildren(...els);hold=true;if(!dialog.open)dialog.showModal()}
dialog.addEventListener('close',()=>{hold=false});
function finish(){
 if(g.status==='play')return;const won=g.status==='won';
 if(won){catPlay();const before=settings.best[index];const score={moves:g.moves,time:g.t/60};if(!before||score.moves<before.moves||(score.moves===before.moves&&score.time<before.time))settings.best[index]=score;settings.n=Math.max(settings.n,Math.min(29,index+1));save();refreshSelect()}
 show(won?'Маршрут завершён!':'Выезд заблокирован',won?'Все пассажиры уехали. Ходов: '+g.moves+'. Время: '+Math.round(g.t/60)+' с.':'Нет рейса, который сможет заполнить салон и освободить клетку.',[...(won&&index<29?[btn('Следующий уровень',()=>{dialog.close();reset(index+1)})]:[]),btn('Сыграть ещё',()=>{dialog.close();reset()})]);
}
function sync(){
 $('scores').textContent=g.moves+' ход. · '+Math.floor(g.t/60)+' с';$('route').textContent='Уехали: '+g.people.filter(p=>p.state==='departed').length+' / '+g.people.length+' · В рейсе: '+active(g)+'/3';$('notice').textContent=notice;
 ($('pause') as HTMLButtonElement).textContent=paused?'Продолжить':'Пауза';
 for(const node of park.querySelectorAll<HTMLButtonElement>('[data-bus]')){
  const id=Number(node.dataset.bus),b=g.buses[id];
  node.classList.toggle('empty',b.state==='departed');node.classList.toggle('active',b.state!=='parked');node.classList.toggle('blocked',b.state==='parked'&&!cleared(g,id));
  const label=b.state==='departed'?'':symbols[b.c]+' '+arrows[b.dir]+'<small>'+b.load.length+'/'+b.cap+'</small>';
  if(node.innerHTML!==label)node.innerHTML=label;
  node.style.setProperty('--bus',colors[b.c]);node.disabled=paused||b.state!=='parked';node.title='Автобус '+symbols[b.c]+', '+b.load.length+' из '+b.cap+' мест';
 }
}
function point(a:number){return [220+166*Math.cos(a*2*Math.PI),157+112*Math.sin(a*2*Math.PI)]}
function paint(){
 cx.clearRect(0,0,440,330);cx.beginPath();cx.ellipse(220,157,166,112,0,0,7);cx.strokeStyle='#8290ad';cx.lineWidth=20;cx.globalAlpha=.26;cx.stroke();cx.globalAlpha=1;
 for(const p of g.people){
  if(p.state!=='walking'&&p.state!=='boarding')continue;
  let [x,y]=point(p.pos);if(p.state==='boarding'){const [tx,ty]=point(g.buses[p.bus].pos);const u=1-p.wait/13;x+=(tx-x)*u;y+=(ty-y)*u}
  cx.fillStyle=colors[p.c];cx.beginPath();cx.arc(x,y,g.people.length>95?4.2:6,0,7);cx.fill();if(true){cx.fillStyle='#171b28';cx.font='bold "+(settings.patterns?9:7)+"px system-ui';cx.textAlign='center';cx.fillText(symbols[p.c],x,y+3)}
 }
 for(const b of g.buses){
  if(b.state==='parked'||b.state==='departed')continue;
  let [x,y]=point(b.pos);if(b.state==='out'||b.state==='return'||b.state==='departing'){const u=b.state==='out'?b.left/24:1-b.left/24;y+=(315-y)*u}
  cx.fillStyle=colors[b.c];cx.beginPath();cx.roundRect(x-23,y-12,46,24,5);cx.fill();cx.fillStyle='#151824';cx.font='bold 11px system-ui';cx.textAlign='center';cx.fillText(symbols[b.c]+' '+b.load.length+'/'+b.cap,x,y+4);
 }
}
select.onchange=()=>reset(Number(select.value));$('retry').onclick=()=>reset();$('pause').onclick=()=>{paused=!paused;sync()};
$('settings').onclick=()=>{
 const options=document.createElement('select');for(const [value,label] of [['system','Как в системе'],['light','Светлая'],['dark','Тёмная']])options.add(new Option(label,value));options.value=settings.theme;options.ariaLabel='Тема';options.onchange=()=>{settings.theme=options.value;theme();save()};
 const flags=(key:'sound'|'vibrate'|'patterns',label:string)=>{const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=settings[key];input.onchange=()=>{settings[key]=input.checked;save()};l.append(input,' '+label);return l};
 const file=document.createElement('input');file.type='file';file.accept='application/json,.json';file.hidden=true;file.onchange=async()=>{try{const f=file.files?.[0];if(!f||f.size>100000)throw Error('Неверный размер');const candidate=decode(JSON.parse(await f.text()));if(confirm('Заменить сохранённый прогресс?')){settings=candidate;save();theme();dialog.close();reset(settings.n)}}catch{alert('Файл прогресса не принят.')}};
 show('Настройки','Сохраняются на этом устройстве.',[options,flags('sound','Звук'),flags('vibrate','Вибрация, если поддерживается'),flags('patterns','Символы крупнее'),btn('Экспорт прогресса',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(settings)],{type:'application/json'}));a.download='bus-loop-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}),btn('Импорт прогресса',()=>file.click()),file]);
}
document.addEventListener('visibilitychange',()=>{last=-1;if(document.hidden){paused=true;sync()}});
let prev='play',acc=0;
function loop(t:number){if(last>=0&&!paused&&!hold&&g.status==='play'){acc+=Math.min(66,t-last);while(acc>=1000/60){tick(g);acc-=1000/60}if(g.t%7===0)sync()}else acc=0;
 last=t;if(prev!==g.status){prev=g.status;sync();finish()}paint();requestAnimationFrame(loop)}
theme();reset();requestAnimationFrame(loop);
if(!settings.seen){settings={...settings,seen:true};save();show('Добро пожаловать в Bus Loop','Выезжай по стрелке, подбирай пассажиров со своим символом, освобождай места полными рейсами. Автобус с неполным салоном вернётся с пассажирами.')}
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
