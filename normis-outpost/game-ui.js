(() => {
'use strict';
const camera=window.normisCamera={zoom:innerWidth<600?2.35:1.03,x:0,y:0};
function init(){
 document.body.classList.add('game-ui');
 const $=id=>document.getElementById(id), map=$('map'), aside=document.querySelector('aside');
 if(!map||!aside)return;
 const dock=document.createElement('nav');dock.className='game-dock';dock.setAttribute('aria-label','Игровые действия');document.body.append(dock);
 const drawer=document.createElement('section');drawer.className='game-drawer';drawer.hidden=true;drawer.setAttribute('aria-label','Игровая панель');document.body.append(drawer);
 const head=document.createElement('div');head.className='drawer-head';head.innerHTML='<strong></strong><button type="button" aria-label="Закрыть">×</button>';drawer.append(head);
 const panels=[...aside.children].filter(e=>e.classList.contains('panel'));
 const find=s=>document.querySelector(s);
 const groups=[
  ['Стройка','sawmill.webp',[find('.construction-panel')]],
  ['Жители','peasant-portrait.webp',[...document.querySelectorAll('.panel.workers')].filter(e=>!e.querySelector('#guardList'))],
  ['Поход','camp.webp',[find('.expedition'),find('.task'),find('.future-schools')]],
  ['Оборона','altar-sviat.webp',[find('.raid-panel'),$('guardList').closest('.panel')]],
  ['Журнал','logs.webp',[find('.journal')]]
 ];
 let opened=null;
 function close(){opened=null;drawer.hidden=true;for(const b of tabs)b.setAttribute('aria-pressed','false');menu.setAttribute('aria-expanded','false');for(const group of groups)for(const panel of group[2])if(panel&&!aside.contains(panel))aside.append(panel)}
 function open(i){inspect.hidden=true;if(opened===i&&!drawer.hidden)return;close();opened=i;head.querySelector('strong').textContent='Меню поселения';for(const panel of groups[i][2])if(panel)drawer.append(panel);drawer.hidden=false;drawer.scrollTop=0;tabs[i].setAttribute('aria-pressed','true');menu.setAttribute('aria-expanded','true')}
 head.querySelector('button').onclick=close;
 const back=document.createElement('a');back.className='game-back';back.href=location.hostname==='127.0.0.1'||location.hostname==='localhost'?'../index.html':'../normis/';back.textContent='‹ Меню';document.querySelector('.top .status').prepend(back);
 const inspect=document.createElement('section');inspect.className='game-inspect';inspect.hidden=true;inspect.setAttribute('aria-label','Здание');document.body.append(inspect);
 const ih=document.createElement('div');ih.className='drawer-head';const it=document.createElement('strong'),ix=document.createElement('button');ix.textContent='×';ix.setAttribute('aria-label','Закрыть');ix.onclick=()=>inspect.hidden=true;ih.append(it,ix);inspect.append(ih);
 const ii=document.createElement('img');ii.alt='';inspect.append(ii);
 const desc=document.createElement('p');inspect.append(desc);
 let inspected=null;const clear=document.createElement('button');clear.textContent='Убрать пень';clear.hidden=true;clear.onclick=()=>{if(inspected)window.dispatchEvent(new CustomEvent('normis-clear-stump',{detail:inspected}));inspect.hidden=true};inspect.append(clear);
 const expand=document.createElement('button');expand.hidden=true;expand.textContent='Расширить лагерь';inspect.append(expand);const expandNote=document.createElement('small');expandNote.hidden=true;inspect.append(expandNote);window.addEventListener('normis-expand-status',e=>{const o=e.detail;expand.disabled=!o.ok;expandNote.textContent='Пояс '+o.radius+'/7 · '+o.reason+(o.cost?' · '+Object.entries(o.cost).map(([k,v])=>v+' '+({wood:'дерева',food:'еды',metal:'металла',ore:'руды'}[k])).join(', '):'')});expand.onclick=()=>{window.dispatchEvent(new Event('normis-expand'));window.dispatchEvent(new Event('normis-expand-offer'))};
 const manage=document.createElement('button');manage.textContent='Назначить жителей';manage.onclick=()=>{inspect.hidden=true;open(1)};inspect.append(manage);
 const invite=document.createElement('button');invite.type='button';invite.textContent='Пригласить жителя (8 дерева, 12 еды)';invite.hidden=true;inspect.append(invite);invite.onclick=()=>window.dispatchEvent(new Event('normis-recruit-resident'));
 const inviteNote=document.createElement('small');inviteNote.hidden=true;inspect.append(inviteNote);
 window.addEventListener('normis-resident-offer',e=>{const o=e.detail;invite.disabled=!o.ok;inviteNote.textContent=o.reason+' · '+o.count+'/12';});
 let mapSelectionAt=-Infinity;
 document.addEventListener('click',e=>{if(e.sourceCapabilities?.firesTouchEvents&&performance.now()-mapSelectionAt<280&&e.target.closest('.game-drawer,.game-inspect')){e.preventDefault();e.stopImmediatePropagation()}},true);
 window.addEventListener('normis-worker-inspect',e=>{mapSelectionAt=performance.now();inspect.hidden=true;if(opened!==1)open(1);for(const row of document.querySelectorAll('.worker-row'))row.classList.toggle('selected-worker',row.id==='worker-'+e.detail);const row=document.getElementById('worker-'+e.detail);if(row)row.scrollIntoView({block:'nearest'})});
 document.addEventListener('click',e=>{if(performance.now()-mapSelectionAt<400)return;const row=e.target.closest('.worker-row');if(row){for(const other of document.querySelectorAll('.worker-row'))other.classList.toggle('selected-worker',other===row);window.dispatchEvent(new CustomEvent('normis-select-worker',{detail:row.id.slice(7)}))}});
 window.addEventListener('normis-map-inspect',e=>{const d=e.detail;if(d)mapSelectionAt=performance.now();if(!d){inspect.hidden=true;return}close();inspected=d;clear.hidden=d.type!=='stump';expand.hidden=expandNote.hidden=d.type!=='hall';if(d.type==='hall')window.dispatchEvent(new Event('normis-expand-offer'));it.textContent=d.title;ii.src='assets/'+d.type+'.webp';desc.textContent=d.type==='stump'?'Уберите пень, чтобы освободить участок.':d.type==='hall'?'Ратуша · здесь расширяют территорию и приглашают жителей.':d.finished?'Здание готово. Назначьте жителей для работы.':'Строительство: '+Math.round(d.progress*100)+'%';manage.hidden=!d.finished||d.type==='stump';invite.hidden=d.type!=='hall';inviteNote.hidden=d.type!=='hall';if(d.type==='hall')window.dispatchEvent(new Event('normis-resident-check'));inspect.hidden=false});

 const menu=document.createElement('button');menu.type='button';menu.className='unified-menu';menu.setAttribute('aria-expanded','false');menu.textContent='☰ Меню';menu.onclick=()=>drawer.hidden?open(0):close();dock.append(menu);const tabbar=document.createElement('nav');tabbar.className='menu-tabs';drawer.append(tabbar);const tabs=[];const expandShortcut=document.createElement('button');expandShortcut.textContent='Расширение лагеря · ратуша';expandShortcut.onclick=()=>window.dispatchEvent(new CustomEvent('normis-map-inspect',{detail:{type:'hall',title:'Ратуша',finished:true,progress:1}}));find('.construction-panel').prepend(expandShortcut);groups.forEach(([title,img],i)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('aria-pressed','false');b.onclick=()=>open(i);tabbar.append(b);tabs.push(b)});
 // Keep all original controls alive; only move their containers into the contextual drawer.
 for(const b of document.querySelectorAll('[data-build]'))b.addEventListener('click',()=>close());
 $('raidShortcut').addEventListener('click',()=>open(3));
 const tools=document.createElement('div');tools.className='camera-tools';tools.innerHTML='<button type="button" aria-label="Приблизить">+</button><button type="button" aria-label="Отдалить">−</button><button type="button" aria-label="Вернуть камеру">⌂</button>';document.body.append(tools);
 function zoom(f,x=innerWidth/2,y=innerHeight/2){const old=camera.zoom,next=Math.max(.75,Math.min(3.5,old*f));camera.x=x-(x-innerWidth/2-camera.x)*next/old-innerWidth/2;camera.y=y-(y-innerHeight/2-camera.y)*next/old-innerHeight/2;camera.zoom=next}
 tools.children[0].onclick=()=>zoom(1.25);tools.children[1].onclick=()=>zoom(.8);tools.children[2].onclick=()=>{camera.zoom=innerWidth<600?2.35:1.03;camera.x=0;camera.y=0};
 map.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 const pointers=new Map();let moved=false, pinch=0;
 const dist=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 map.addEventListener('pointerdown',e=>{if(!pointers.size)moved=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(pointers.size===2){moved=true;pinch=dist()}try{map.setPointerCapture(e.pointerId)}catch{}},true);
 map.addEventListener('pointermove',e=>{const p=pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(pointers.size>=2){const d=dist();if(pinch>0&&d>0){const [a,b]=[...pointers.values()];zoom(d/pinch,(a.x+b.x)/2,(a.y+b.y)/2)}pinch=d;moved=true}else if(moved||Math.hypot(p.x-p.sx,p.y-p.sy)>6){moved=true;camera.x+=dx;camera.y+=dy;map.classList.add('dragging')}},true);
 function end(e){if(!pointers.has(e.pointerId))return;const suppress=moved||pointers.size>1;pointers.delete(e.pointerId);if(!pointers.size){map.classList.remove('dragging');moved=false}if(suppress){e.stopImmediatePropagation();e.preventDefault()}}
 map.addEventListener('pointerup',end,true);map.addEventListener('pointercancel',end,true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden){close();e.stopPropagation()}},true);
 const modalIds=['schoolPanel','restPanel','altarPanel'];for(const id of modalIds)new MutationObserver(()=>{if(!$(id).hidden)close()}).observe($(id),{attributes:true,attributeFilter:['hidden']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
