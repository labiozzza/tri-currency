(function(){
'use strict';
var canvas=document.getElementById('world'),ctx=canvas.getContext('2d'),W=400,H=720,GR=695,BOUNCE=420,BOOST=590,TRAMPOLINE=690,PW=29,MAX=255,STEP=1/120;
var scoreEl=document.getElementById('score'),bestEl=document.getElementById('best'),starsEl=document.getElementById('stars'),zoneEl=document.getElementById('zone'),panel=document.getElementById('panel'),btn=document.getElementById('start'),msg=document.getElementById('message'),pause=document.getElementById('pause'),mute=document.getElementById('mute'),coach=document.getElementById('coach'),notice=document.getElementById('notice');
var best=0,muted=false;try{best=+localStorage.getItem('kisa-jump-best-v1')||0;muted=localStorage.getItem('kisa-jump-muted')==='1'}catch(e){}bestEl.textContent=best;
var cat=new Image();cat.src='./assets/kisa.png';
var platformArt={},monsterArt={},backgroundArt={},boosterArt={},bossArt={};
function loadArt(path){var img=new Image();img.src='./assets/'+path;return img}
['normal','moving','fragile','spring'].forEach(function(k){platformArt[k]=loadArt('platform-'+k+'.png')});
['puff','bat','comet'].forEach(function(k){monsterArt[k]=loadArt('monster-'+k+'.png')});
['rocket','propeller','trampoline','shield','magnet'].forEach(function(k){boosterArt[k]=loadArt('booster-'+k+'.png')});
['blossom','storm','owl','golem'].forEach(function(k){bossArt[k]=loadArt('boss-'+k+'.png')});
var boosterRules={shield:{at:210},magnet:{at:420,duration:8,radius:92},propeller:{at:670,duration:1.45,speed:315},rocket:{at:990,duration:1.3,speed:530}};

['garden','cloud','night','space'].forEach(function(k){backgroundArt[k]=loadArt('bg-'+k+'.webp')});
var zones=[{at:0,key:'garden',name:'САД'},{at:420,key:'cloud',name:'ОБЛАКА'},{at:1050,key:'night',name:'ЛУННАЯ ВЫСОТА'},{at:1900,key:'space',name:'КОСМОС'}];
// Original zone guardians. Their optional side lane never blocks the reachable spine.
var bossDefs=[
 {id:'blossom',name:'Цветочный страж',y:500,hp:2,rad:34,amp:11,reward:5,period:3.0},
 {id:'storm',name:'Грозовой ворчун',y:1150,hp:3,rad:38,amp:13,reward:8,period:2.75},
 {id:'owl',name:'Лунный филин',y:2000,hp:3,rad:39,amp:15,reward:10,period:2.55},
 {id:'golem',name:'Звёздный голем',y:2850,hp:4,rad:42,amp:17,reward:14,period:2.4}
];
var bosses=[],bossesWon=0,guideBest=best,guideFx=null;
function bossPlan(row,previousX){
 // Choose an optional flank before the encounter, leaving 210+ px for the safe path.
 bossDefs.forEach(function(d,i){
  if(!bosses[i]&&row.y>=d.y-300){var left=previousX>=200,side=left?90:310;
   bosses[i]={id:d.id,name:d.name,y:d.y,x:side,base:side,side:left?'left':'right',hp:d.hp,maxHP:d.hp,rad:d.rad,amp:d.amp,reward:d.reward,period:d.period,active:false,done:false,escaped:false,stompUntil:0,arrivedAt:0,flash:0,phase:'idle',attackExtra:0};
  }
 });
 var b=bosses.find(function(q){return q&&Math.abs(q.y-row.y)<300});
 if(b){
  var boundary=b.side==='left'?218:182,target=b.side==='left'?Math.max(boundary,row.x):Math.min(boundary,row.x);
  row.x=clamp(target,row.minX,row.maxX);
  // Stable normal ledges through the boss window; no surprise fragile or moving bridge.
  if(Math.abs(row.y-b.y)<185){row.type='normal';row.amp=0;row.w=Math.max(64,row.w)}
 }
 return row;
}
function bossFair(b,row){return (b.side==='left'?row.x-b.base:b.base-row.x)>b.rad+b.amp+PW+12}
function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
function smooth(n){n=clamp(n,0,1);return n*n*(3-2*n)}
function zoneAt(h){var q=0;for(var j=1;j<zones.length;j++)if(h>=zones[j].at)q=j;return q}
var status='ready',p,platforms=[],particles=[],cam=0,peak=0,coins=0,prev=0,elapsed=0,seed=1,keys={},touchDir=0,pointerId=null,lastTime=0,lastNotice=0,topY=0,topX=200,boostFx=0,frames=0,drawStars=[],monsters=[],pickups=[],lastZone=0,topAmp=0,topSources=[],rowCount=0,lastBoostHUD='',activeTouchId=null,accumulator=0;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(var i=0;i<130;i++){drawStars.push({x:(i*117.3)%400,y:(i*79.87)%860,s:1+(i%3),a:.18+((i*11)%65)/100})}
var sfx=GameSFX.create(['jump','land','boost','star','fail','fragile','monster-hit','monster-pop','zone','rocket','propeller','trampoline','shield','magnet','boss-arrive','boss-hit','boss-clear'],{enabled:function(){return !muted}});
function sound(kind){sfx.play(kind)}
function updateMute(){mute.textContent=muted?'🔇':'🔊';mute.setAttribute('aria-label',muted?'Включить звук':'Выключить звук');mute.setAttribute('aria-pressed',muted?'true':'false');mute.title=muted?'Звук выключен':'Звук включён'}
mute.onclick=function(e){if(e)e.stopPropagation();muted=!muted;try{localStorage.setItem('kisa-jump-muted',muted?'1':'0')}catch(e){}if(muted){sfx.mute()}else{sfx.unmute();sound('land')}updateMute()};updateMute();
var modePref='touch',controlMode='touch',tiltNeutral=null,tiltTarget=0,tiltSmoothed=0,tiltTimer=0,tiltToken=0,tiltListening=false;
try{modePref=localStorage.getItem('kisa-jump-control')==='tilt'?'tilt':'touch'}catch(e){}
var settings=document.getElementById('settings'),settingsOpen=document.getElementById('settingsOpen'),settingsClose=document.getElementById('settingsClose'),chooseTouch=document.getElementById('chooseTouch'),chooseTilt=document.getElementById('chooseTilt'),calibrate=document.getElementById('calibrate'),controlLabel=document.getElementById('controlLabel'),settingsStatus=document.getElementById('settingsStatus');
function prefs(mode){modePref=mode;try{localStorage.setItem('kisa-jump-control',mode)}catch(e){}}
function controlsUI(text){controlLabel.textContent=controlMode==='tilt'?'↔ Наклон':controlMode==='pending'?'Датчик…':'↔ Касания';chooseTouch.setAttribute('aria-pressed',controlMode==='touch'?'true':'false');chooseTilt.setAttribute('aria-pressed',controlMode==='tilt'?'true':'false');calibrate.hidden=controlMode!=='tilt';settingsStatus.textContent=text|| (controlMode==='tilt'?'Наклоняйте телефон влево и вправо.':modePref==='tilt'?'Сохранён наклон. Нажмите «Наклон», чтобы включить датчик.':'Удерживайте левую или правую половину экрана.');coach.innerHTML=controlMode==='tilt'?'Наклоните телефон <b>↔</b>':'◀ Удерживайте слева <b>·</b> справа ▶'}
function stopTilt(){clearControl();tiltToken++;clearTimeout(tiltTimer);if(tiltListening){window.removeEventListener('deviceorientation',orientationInput);tiltListening=false}tiltNeutral=null;tiltTarget=tiltSmoothed=0;controlMode='touch'}
function useTouch(text){stopTilt();prefs('touch');controlsUI(text)}
function orientationAngle(){var a=window.screen&&window.screen.orientation&&window.screen.orientation.angle;if(typeof a!=='number')a=typeof window.orientation==='number'?window.orientation:0;return ((a%360)+360)%360}
function orientationInput(e){var a=orientationAngle(),raw=a===90?e.beta:a===270?-e.beta:a===180?-e.gamma:e.gamma;if(typeof raw!=='number'||!isFinite(raw))return;
 if(tiltNeutral===null){tiltNeutral=raw;tiltTarget=tiltSmoothed=0;if(controlMode==='pending'){clearTimeout(tiltTimer);controlMode='tilt';prefs('tilt');controlsUI('Датчик готов. Нейтральное положение сохранено.')}return}
 var delta=raw-tiltNeutral;if(delta>180)delta-=360;if(delta<-180)delta+=360;var mag=Math.abs(delta);tiltTarget=mag<3?0:Math.sign(delta)*clamp((mag-3)/17,0,1);
}
function enableTilt(){
 stopTilt();var C=window.DeviceOrientationEvent,token=++tiltToken;controlMode='pending';controlsUI('Разрешите доступ к датчику и держите телефон ровно.');
 function fallback(text){if(token!==tiltToken)return;useTouch(text);if(status==='play')toast(text)}
 function attach(){if(token!==tiltToken)return;window.addEventListener('deviceorientation',orientationInput);tiltListening=true;tiltTimer=setTimeout(function(){if(token===tiltToken&&controlMode==='pending')fallback('Нет сигнала от датчика — доступны касания.')},2400)}
 if(!C){fallback('На этом устройстве нет датчика — доступны касания.');return}
 try{if(typeof C.requestPermission==='function'){Promise.resolve(C.requestPermission()).then(function(result){if(result==='granted')attach();else fallback('Доступ к датчику не разрешён — доступны касания.')}).catch(function(){fallback('Не удалось включить датчик — доступны касания.')})}else attach()}catch(e){fallback('Не удалось включить датчик — доступны касания.')}
}
chooseTouch.onclick=function(){useTouch()};chooseTilt.onclick=enableTilt;calibrate.onclick=function(){tiltNeutral=null;tiltTarget=tiltSmoothed=0;controlsUI('Держите телефон ровно — следующее измерение станет нейтральным.')};
function recalcOrientation(){if(controlMode==='tilt'){tiltNeutral=null;tiltTarget=tiltSmoothed=0;controlsUI('Повернули экран — держите телефон ровно.')}}
window.addEventListener('orientationchange',recalcOrientation);if(window.screen&&window.screen.orientation&&window.screen.orientation.addEventListener)window.screen.orientation.addEventListener('change',recalcOrientation);
function openSettings(){if(status==='play')pauseGame();settings.hidden=false;controlsUI()};settingsOpen.onclick=openSettings;controlLabel.onclick=openSettings;settingsClose.onclick=function(){settings.hidden=true};controlsUI();
function makePlatform(x,y,w,type){return {x:x,y:y,w:w,type:type,born:elapsed,phase:rng()*6.28,base:x,used:false,star:rng()<.39&&y>90}}
function reset(){guideBest=best;guideFx=null;const card=document.getElementById("height-result");if(card)card.hidden=true;sfx.unlock();seed=(Date.now()>>>0)||1;p={x:200,y:40,vx:0,vy:0,squash:0,stun:0,immune:0,flight:'',flightTime:0,flightCooldown:0,shield:false,magnet:0};platforms=[makePlatform(200,0,112,'normal')];platforms[0].star=false;topY=0;topX=200;topAmp=0;topSources=[{x:200,y:0,w:112,amp:0}];particles=[];monsters=[];pickups=[];bosses=[];bossesWon=0;lastZone=0;rowCount=0;lastBoostHUD='';document.getElementById('boostHud').hidden=true;cam=0;peak=0;coins=0;elapsed=0;boostFx=0;clearControl();accumulator=0;status='play';p.vy=BOUNCE;panel.classList.add('hidden');pause.textContent='Ⅱ';scoreEl.textContent=0;starsEl.textContent='✦ 0';coach.style.opacity='0.8';zoneEl.textContent=zones[0].name;controlsUI();generate();sound('jump')}
// The real generator consumes this bounded spine plan. A descending normal jump always reaches
// the next row, including worst-case motion at both platforms and acceleration margin.
function difficulty(y){return 1-Math.exp(-Math.max(0,y)/720)}
var reachCache={};
function jumpReach(gap){
 gap=Math.ceil(gap*4)/4;if(gap<0)gap=0;if(reachCache[gap]!==undefined)return reachCache[gap];
 var x=0,y=0,vx=-MAX,vy=BOUNCE;
 for(var i=0;i<300;i++){var px=x,py=y;vx+=(MAX-vx)*STEP*13;x+=vx*STEP;vy-=GR*STEP;y+=vy*STEP;if(vy<0&&py>=gap&&y<=gap)return reachCache[gap]=px+(x-px)*(py-gap)/Math.max(1e-9,py-y)}
 return reachCache[gap]=-Infinity;
}
function rangeFor(sources,y,w,amp){
 var lo=42,hi=358;for(var i=0;i<sources.length;i++){var q=sources[i],r=jumpReach(y-q.y)-q.amp-amp-Math.max(0,(q.w-w)/2)-14;lo=Math.max(lo,q.x-r);hi=Math.min(hi,q.x+r)}
 return {lo:lo,hi:hi};
}
function planRow(y,x,previousAmp,rand,sources){
 sources=sources||[{x:x,y:y,w:84,amp:previousAmp||0}];
 var d=difficulty(y),gap=88+rand()*9+d*13,r=rand(),type='normal',amp=0,w=84-34*d;
 if(y>370&&r>.80&&r<.865){type='trampoline';w=Math.max(w,65)}else if(y>160&&r<.16+.18*d){type='moving';amp=11+rand()*(13+9*d)}
 else if(y>200&&r>.865)type='spring';else if(y>330&&r>.64&&r<.78+.04*d)type='fragile';
 var range=rangeFor(sources,y+gap,w,amp);
 if(range.lo>range.hi){type='normal';amp=0;w=Math.max(70,w);gap=Math.min(gap,92);range=rangeFor(sources,y+gap,w,amp)}
 if(range.lo>range.hi){gap=78;w=Math.max(82,w);range=rangeFor(sources,y+gap,w,amp)}
 // Choose the whole row from the proven intersection, not only the highest fragile pad.
 var left=Math.max(range.lo,x-(112+48*d)),right=Math.min(range.hi,x+(112+48*d));
 if(left>right){left=range.lo;right=range.hi}
 var u=rand(),dir=u<.5?-1:1,minShift=38+25*d,maxShift=Math.max(0,dir<0?x-left:right-x);
 if(maxShift<minShift){dir=-dir;maxShift=Math.max(0,dir<0?x-left:right-x)}
 var shift=Math.min(maxShift,minShift)+(maxShift-Math.min(maxShift,minShift))*Math.abs(2*u-1),nx=clamp(x+dir*shift,left,right);
 return {x:nx,y:y+gap,w:w,type:type,amp:amp,difficulty:d,gap:gap,maxShift:maxShift,reach:Math.max(x-left,right-x),minX:range.lo,maxX:range.hi,previousX:x,previousAmp:previousAmp,sources:sources};
}
function planBackup(row){
 if(row.type!=='fragile')return null;
 var y=row.y-4,w=56,r=rangeFor(row.sources,y,w,0),minSeparation=(row.w+w)/2+5;
 var choices=[{x:Math.min(row.x-minSeparation,r.hi),side:-1},{x:Math.max(row.x+minSeparation,r.lo),side:1}].filter(function(v){return v.x>=r.lo&&v.x<=r.hi&&Math.abs(v.x-row.x)>=minSeparation-.01});
 if(!choices.length)return null;
 var prefer=row.x<200?1:-1,choice=choices.find(function(v){return v.side===prefer})||choices[0];
 var x=choice.side<0?Math.max(r.lo,choice.x):Math.min(r.hi,choice.x);
 return {x:x,y:y,w:w,type:'normal',amp:0};
}
function maybeMonster(row){
 var y=row.y,d=row.difficulty;if(y<570||bosses.some(function(b){return b&&Math.abs(b.y-y)<220})||rng()>.23+.29*d)return;
 // Keep the entire corridor between the source and target platform free even at maximum monster motion.
 var type=y>2050&&rng()<.44?'comet':y>1150&&rng()<.65?'bat':'puff';
 var amp=type==='puff'?9:type==='bat'?15:22,rad=type==='comet'?22:19,margin=PW+rad+amp+22;
 var src=row.sources.concat([{x:row.x,amp:row.amp}]);if(row.backup)src.push(row.backup);var lo=Math.min.apply(null,src.map(function(v){return v.x-v.amp})),hi=Math.max.apply(null,src.map(function(v){return v.x+v.amp}));
 var choices=[36,81,145,255,319,364].filter(function(v){return v<lo-margin||v>hi+margin});
 if(!choices.length)return;
 var base=choices[Math.floor(rng()*choices.length)];
 monsters.push({x:base,base:base,y:y-25,rad:rad,amp:amp,type:type,phase:rng()*6.28,used:false});
}
function maybePickup(row){
 // Every fourth spine row after unlock offers a reachable pickup. Alternate the unlocked types
 // before using random variety, so the first minutes feature more than one kind of booster.
 var eligible=Object.keys(boosterRules).filter(function(k){return row.y>=boosterRules[k].at});
 if(!eligible.length||rowCount%4!==1||row.type==='trampoline')return;
 var kind=eligible[Math.floor(rowCount/4)%eligible.length],x=clamp(row.x+(rng()-.5)*32,24,376);
 pickups.push({kind:kind,x:x,y:row.y+65,born:elapsed,phase:rng()*6.28,used:false});
}
function generate(){
 while(topY<cam+950){
  var r=bossPlan(planRow(topY,topX,topAmp,rng,topSources),topX),alt=planBackup(r);if(r.type==='fragile'&&!alt)r.type='normal';var q=makePlatform(r.x,r.y,r.w,r.type);q.amp=r.amp;q.spine=true;platforms.push(q);
  topSources=[{x:r.x,y:r.y,w:r.w,amp:r.amp}];if(alt){var backup=makePlatform(alt.x,alt.y,alt.w,alt.type);backup.star=false;backup.backup=true;platforms.push(backup);topSources.push(alt);r.backup=alt}
  rowCount++;maybePickup(r);maybeMonster(r);topY=r.y;topX=r.x;topAmp=r.amp;
 }
 platforms=platforms.filter(function(q){return q.y>cam-120&&!q.expired});monsters=monsters.filter(function(m){return m.y>cam-140&&!m.used});pickups=pickups.filter(function(q){return q.y>cam-130&&!q.used})
}
function bossStep(dt,old){
 bosses.forEach(function(b){
  if(!b||b.done||b.escaped)return;
  if(!b.active&&peak>=b.y-240){b.active=true;b.arrivedAt=elapsed;sound('boss-arrive');toast('Страж рядом: обход или удар сверху')}
  if(!b.active)return;
  if(p.y>b.y+235){b.escaped=true;toast('Страж остался позади!');return}
  var t=Math.max(0,elapsed-b.arrivedAt),phase=t%b.period;
  b.x=b.base+b.amp*Math.sin(t*1.6);b.phase=phase>b.period-.55?'strike':phase>b.period-1.25?'warn':'idle';b.attackExtra=b.phase==='strike'?9:0;b.flash=Math.max(0,b.flash-dt);
  var top=b.y+b.rad,inside=Math.abs(p.x-b.x)<b.rad+PW*.63;
  if(p.vy<0&&old>=top&&p.y<=top&&inside&&elapsed>=b.stompUntil){
   b.hp--;b.stompUntil=elapsed+.66;b.flash=.25;p.y=top;p.squash=1;p.immune=Math.max(p.immune,.7);p.vy=b.hp>0?475:585;
   burst(b.x,b.y,'#ffe5a0',16);
   if(b.hp<=0){b.done=true;bossesWon++;coins+=b.reward;starsEl.textContent='✦ '+coins;boostFx=.9;sound('boss-clear');toast('Страж побеждён! +'+b.reward+' ★')}
   else {sound('boss-hit');toast('Здоровье стража: '+b.hp+'/'+b.maxHP)}
   return;
  }
  var hitDistance=b.rad+b.attackExtra+PW*.57;
  if(p.immune<=0&&elapsed>=b.stompUntil&&Math.abs(p.x-b.x)<hitDistance&&p.y+64>b.y-b.rad-b.attackExtra&&p.y+4<top+b.attackExtra){
   p.immune=1.05;b.flash=.12;
   if(p.shield){p.shield=false;burst(b.x,b.y,'#91e5ff',12);sound('shield');toast('Щит выдержал удар стража');return}
   p.stun=.38;p.flight='';p.flightTime=0;p.flightCooldown=.7;p.vy=Math.min(p.vy,100);p.vx=(p.x<b.x?-1:1)*MAX*.72;burst(p.x,p.y+24,'#f5ad90',10);sound('boss-hit');toast('Уклоняйся от стража!');
  }
 });
}
function save(){var s=Math.floor(peak/10);if(s>best){best=s;try{localStorage.setItem('kisa-jump-best-v1',''+best)}catch(e){}bestEl.textContent=best}}
function toast(t){notice.textContent=t;notice.classList.add('show');lastNotice=elapsed}
function pauseGame(){if(status!=='play')return;sfx.stopAll();status='paused';panel.classList.remove('hidden');msg.innerHTML='Киса отдыхает.<br>Продолжим полёт?';btn.innerHTML='ПРОДОЛЖИТЬ <span>↟</span>';pause.textContent='▶';clearControl();accumulator=0}
function resume(){sfx.unlock();status='play';panel.classList.add('hidden');pause.textContent='Ⅱ';prev=performance.now();accumulator=0}
function shareHeight(){
 const data={title:'Киса: выше звёзд',text:'Моя высота: '+Math.floor(peak/10)+' м. Сможешь выше?',url:location.href.split(/[?#]/)[0]};
 if(navigator.share)navigator.share(data).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(data.text+' '+data.url).then(()=>toast('Результат скопирован')).catch(()=>{});else toast(data.text);
}
function heightResult(){
 const card=document.getElementById('height-result'),n=Math.floor(peak/10);card.hidden=false;
 card.querySelector('strong').textContent=n>guideBest?'✦ Новый рекорд высоты':'Высота полёта';
 card.querySelector('small').textContent=n+' м · '+coins+' звёзд · '+bossesWon+' боссов';
 const b=card.querySelector('button');b.hidden=n<=guideBest;b.onclick=shareHeight;
 card.classList.remove('reveal');void card.offsetWidth;card.classList.add('reveal');
}
function fail(){document.getElementById('boost-guide').classList.remove('pulse');heightResult();status='over';document.getElementById('boostHud').hidden=true;save();sound('fail');panel.classList.remove('hidden');msg.innerHTML='Высота <b>'+Math.floor(peak/10)+' м</b> · Звёзд <b>'+coins+'</b><br>Рекорд '+best+' м. Попробуем выше!';btn.innerHTML='ЕЩЁ РАЗ <span>↟</span>';pause.textContent='Ⅱ';clearControl()}
btn.onclick=function(){if(!settings.hidden)return;if(status==='paused')resume();else reset()};pause.onclick=function(){if(status==='play')pauseGame();else if(status==='paused')resume()};
window.addEventListener('keydown',function(e){if(!settings.hidden){if(e.key==='Escape'){settings.hidden=true;e.preventDefault()}return}if(['ArrowLeft','ArrowRight','ArrowUp','Space',' ','Escape','a','d','A','D'].indexOf(e.key)>=0){e.preventDefault();if(e.repeat&&(e.key==='Escape'||e.key===' '))return;keys[e.key]=true;if(e.key==='Escape'||e.key===' '){if(status==='play')pauseGame();else if(status==='paused')resume();else reset()}}});window.addEventListener('keyup',function(e){keys[e.key]=false});
function pointer(ev){var rect=canvas.getBoundingClientRect();touchDir=(ev.clientX-rect.left)/Math.max(1,rect.width)<.5?-1:1}
function clearControl(){var id=pointerId;pointerId=null;activeTouchId=null;touchDir=0;keys={};if(id!==null)try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch(_){}}
function canTouch(){return status==='play'&&controlMode==='touch'&&settings.hidden}
function suppress(e){if(e.cancelable)e.preventDefault()}
function clearGameSelection(){var sel=window.getSelection&&window.getSelection();if(sel&&!sel.isCollapsed&&sel.anchorNode&&document.getElementById('game').contains(sel.anchorNode))sel.removeAllRanges()}
var gameRoot=document.getElementById('game');['contextmenu','selectstart','dragstart'].forEach(function(type){gameRoot.addEventListener(type,function(e){suppress(e);clearGameSelection()},true)});
document.addEventListener('selectionchange',function(){if(status==='play')clearGameSelection()});
canvas.addEventListener('pointerdown',function(e){if(!canTouch()||pointerId!==null||e.button>0)return;suppress(e);clearGameSelection();pointerId=e.pointerId;pointer(e);try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',function(e){if(e.pointerId===pointerId&&canTouch()){suppress(e);pointer(e)}});
function release(e){if(e.pointerId===pointerId)clearControl()}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
function touchById(list,id){for(var i=0;i<list.length;i++)if(list[i].identifier===id)return list[i];return null}
// WebKit long-press callout can still fire on PointerEvent devices. Suppress native
// touch gesture on canvas even there, while only one path drives the game input.
canvas.addEventListener('touchstart',function(e){if(!canTouch())return;suppress(e);clearGameSelection();if(!window.PointerEvent&&activeTouchId===null&&e.changedTouches.length){activeTouchId=e.changedTouches[0].identifier;pointer(e.changedTouches[0])}},{passive:false});
canvas.addEventListener('touchmove',function(e){if(!canTouch())return;suppress(e);if(!window.PointerEvent){var a=touchById(e.touches,activeTouchId);if(a)pointer(a)}},{passive:false});
function releaseTouch(e){if(canTouch())suppress(e);if(!window.PointerEvent&&touchById(e.changedTouches,activeTouchId))clearControl();else if(e.type==='touchcancel')clearControl()}
canvas.addEventListener('touchend',releaseTouch,{passive:false});canvas.addEventListener('touchcancel',releaseTouch,{passive:false});
window.addEventListener('blur',clearControl);window.addEventListener('pagehide',clearControl);
document.addEventListener('visibilitychange',function(){if(document.hidden){clearControl();pauseGame();save()}});window.addEventListener('pagehide',save);
function burst(x,y,c,n){for(var k=0;k<n;k++)particles.push({x:x,y:y,vx:(rng()-.5)*140,vy:rng()*100+10,age:0,life:.35+rng()*.35,c:c})}
function boosterAllowed(state,kind){
 if(kind==='shield')return !state.shield;
 if(kind==='magnet')return state.magnet<=0;
 if(kind==='rocket'||kind==='propeller')return state.flightTime<=0&&state.flightCooldown<=0;
 return false;
}
function magnetInRange(state,q){return state.magnet>0&&Math.hypot(state.x-q.x,state.y+30-(q.y+42))<boosterRules.magnet.radius}
function boostGuide(kind,label){
 guideFx={kind,at:elapsed};const card=document.getElementById('boost-guide');card.textContent=label;card.dataset.kind=kind;card.classList.remove('pulse');void card.offsetWidth;card.classList.add('pulse');
}
function activatePickup(q){
 if(q.used||!boosterAllowed(p,q.kind))return false;
 q.used=true;
 const labels={shield:'Щит поглощает один удар',magnet:'Магнит притягивает звёзды 8 секунд',rocket:'Ракета несёт вверх',propeller:'Пропеллер удерживает в воздухе'};
 boostGuide(q.kind,labels[q.kind]||q.kind);
 if(q.kind==='shield'){p.shield=true;sound('shield');toast('ЩИТ: ОДИН УДАР')}
 else if(q.kind==='magnet'){p.magnet=boosterRules.magnet.duration;sound('magnet');toast('МАГНИТ: 8 С')}
 else {var r=boosterRules[q.kind];p.flight=q.kind;p.flightTime=r.duration;p.flightCooldown=0;p.vy=r.speed;boostFx=.75;sound(q.kind);toast(q.kind==='rocket'?'РАКЕТА!':'ПРОПЕЛЛЕР!')}
 burst(q.x,q.y,'#f6e6a4',12);return true;
}
function boostHUD(){
 var arr=[];if(p.flightTime>0)arr.push((p.flight==='rocket'?'РАКЕТА':'ПРОПЕЛЛЕР')+' '+Math.ceil(p.flightTime)+' с');if(p.shield)arr.push('ЩИТ 1');if(p.magnet>0)arr.push('МАГНИТ '+Math.ceil(p.magnet)+' с');
 var k=arr.join('|');if(k===lastBoostHUD)return;lastBoostHUD=k;var hud=document.getElementById('boostHud');hud.textContent=arr.join(' · ');hud.hidden=!arr.length;
}
function step(dt){if(status!=='play')return;elapsed+=dt;frames++;tiltSmoothed+=(tiltTarget-tiltSmoothed)*Math.min(1,dt*11);
 var keyDir=(keys.ArrowLeft||keys.a||keys.A?-1:0)+(keys.ArrowRight||keys.d||keys.D?1:0),dir=keyDir||(controlMode==='tilt'?tiltSmoothed:touchDir);
 var oldX=p.x;p.stun=Math.max(0,p.stun-dt);p.immune=Math.max(0,p.immune-dt);var target=MAX*dir*(p.stun>0?.48:1);p.vx+=(target-p.vx)*Math.min(1,dt*13);p.x+=p.vx*dt;if(p.x<-PW)p.x=W+PW;if(p.x>W+PW)p.x=-PW;
p.magnet=Math.max(0,p.magnet-dt);p.flightCooldown=Math.max(0,p.flightCooldown-dt);
 var old=p.y;
 if(p.flightTime>0){p.flightTime=Math.max(0,p.flightTime-dt);if(p.flightTime>0)p.vy=boosterRules[p.flight].speed;else{p.flight='';p.flightCooldown=.68;p.vy=Math.min(p.vy,BOUNCE*.82)}}
 else p.vy-=GR*dt;
 p.y+=p.vy*dt;
 pickups.forEach(function(q){if(!q.used&&Math.abs(p.x-q.x)<PW*.56+14&&Math.abs(p.y+30-q.y)<35)activatePickup(q)});
platforms.forEach(function(q){q.prevX=q.x;if(q.type==='moving')q.x=q.base+q.amp*Math.sin(elapsed*1.65+q.phase)});
monsters.forEach(function(m){m.x=m.base+m.amp*Math.sin(elapsed*(m.type==='comet'?2.1:m.type==='bat'?1.8:1.3)+m.phase)});
 bossStep(dt,old);
 // Stomp from above gives a bonus rebound; side contact knocks back but grants brief immunity.
 var stomp=null;if(p.vy<0){monsters.forEach(function(m){if(!m.used&&old>=m.y+m.rad&&p.y<=m.y+m.rad&&Math.abs(p.x-m.x)<PW*.64+m.rad&&(!stomp||m.y>stomp.y))stomp=m})}
 if(stomp){stomp.used=true;p.y=stomp.y+stomp.rad;p.vy=BOUNCE*1.13;p.squash=1;p.immune=.7;coins++;starsEl.textContent='★ '+coins;burst(stomp.x,stomp.y,'#e9f1ab',13);sound('monster-pop');toast('БОИНГ! +1 ЗВЕЗДА')}
 else if(p.immune<=0){monsters.some(function(m){if(!m.used&&Math.abs(p.x-m.x)<PW*.63+m.rad&&p.y+64>m.y-m.rad&&p.y+4<m.y+m.rad){m.used=true;
 if(p.shield){p.shield=false;p.immune=.55;burst(m.x,m.y,'#8de5f3',12);sound('shield');toast('ЩИТ СПАС!');return true}
 p.immune=1.05;p.stun=.35;p.flight='';p.flightTime=0;p.flightCooldown=.70;p.vy=Math.min(p.vy,115);p.vx=(p.x<m.x?-1:1)*MAX*.7;burst(m.x,m.y,'#f5ad90',10);sound('monster-hit');toast('ОЙ! МОНСТРИК!');return true}return false})}
 if(p.vy<0){var hit=null;platforms.forEach(function(q){if(q.used||q.expired||old<q.y||p.y>q.y)return;var a=clamp((old-q.y)/Math.max(1e-9,old-p.y),0,1),dx=p.x-oldX,span=W+2*PW;if(dx>span/2)dx-=span;if(dx<-span/2)dx+=span;var atX=oldX+dx*a;if(atX<-PW)atX+=span;if(atX>W+PW)atX-=span;var qx=(q.prevX===undefined?q.x:q.prevX)+(q.x-(q.prevX===undefined?q.x:q.prevX))*a;if(Math.abs(atX-qx)<q.w/2+PW*.70&&(!hit||q.y>hit.y))hit=q});if(hit){p.y=hit.y;p.vy=hit.type==='trampoline'?TRAMPOLINE:hit.type==='spring'?BOOST:BOUNCE;p.squash=1;if(hit.type==='fragile'){hit.used=true;hit.crackedAt=elapsed}if(hit.type==='trampoline'){boostGuide('trampoline','Трамплин подбрасывает выше');boostFx=.95;toast('БАТУТ!');sound('trampoline')}else if(hit.type==='spring'){boostGuide('spring','Пружина усиливает прыжок');boostFx=.75;toast('✦ ПРУЖИНА ×1.4');sound('boost')}else sound(hit.type==='fragile'?'fragile':'land');burst(p.x,p.y+3,hit.type==='spring'?'#ffd77b':'#93f5dc',7)}}
platforms.forEach(function(q){if(q.star&&!q.used&&((Math.abs(p.x-q.x)<34&&Math.abs(p.y+30-(q.y+42))<31)||magnetInRange(p,q))){q.star=false;coins++;starsEl.textContent='✦ '+coins;burst(q.x,q.y+42,'#ffe291',12);sound('star')}if(q.used&&elapsed-q.crackedAt>.45)q.expired=true});
peak=Math.max(peak,p.y);cam=Math.max(cam,peak-290);scoreEl.textContent=Math.floor(peak/10);if(Math.floor(peak/10)>best){bestEl.textContent=Math.floor(peak/10);if(frames%100===0)save()}var zi=zoneAt(cam);zoneEl.textContent=zones[zi].name;if(zi!==lastZone){lastZone=zi;sound('zone');toast(zones[zi].name+'!')}if(elapsed>6)coach.style.opacity='.28';if(elapsed-lastNotice>1.5)notice.classList.remove('show');p.squash=Math.max(0,p.squash-dt*5);boostFx=Math.max(0,boostFx-dt);particles.forEach(function(v){v.age+=dt;v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy-=110*dt});particles=particles.filter(function(v){return v.age<v.life});generate();boostHUD();if(p.y<cam-110)fail()}
function yy(y){return 601+cam-y}
function rr(x,y,w,h,r,color,stroke){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke()}}
function star(x,y,s,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.30,y-s*.28);ctx.lineTo(x+s,y);ctx.lineTo(x+s*.30,y+s*.28);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.30,y+s*.28);ctx.lineTo(x-s,y);ctx.lineTo(x-s*.30,y-s*.28);ctx.closePath();ctx.fill()}
function fallbackZone(key){
 var colors={garden:['#7ebaa9','#d5dfba'],cloud:['#5ca6c0','#c7e7df'],night:['#1d2859','#6575a6'],space:['#121535','#344a79']}[key],sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,colors[0]);sky.addColorStop(1,colors[1]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Original layered silhouettes remain usable if an asset is temporarily loading.
 for(var j=0;j<4;j++){var y=535+j*37+Math.sin(cam*.001+j)*18;ctx.fillStyle=key==='garden'?'#457b71'+(j%2?'55':'88'):'#233e66'+(j%2?'33':'55');ctx.beginPath();ctx.moveTo(-10,H);ctx.lineTo(-10,y);for(var k=0;k<8;k++)ctx.quadraticCurveTo(k*65,y-26-((k+j)%3)*15,k*65+45,y-14);ctx.lineTo(W+40,H);ctx.closePath();ctx.fill()}
}
function zoneImage(key,alpha){if(alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;var bg=backgroundArt[key];if(bg&&bg.complete&&bg.naturalWidth){var drift=Math.sin(cam*.00072)*5,vert=Math.sin(cam*.00043)*11;ctx.imageSmoothingEnabled=true;ctx.drawImage(bg,-8-drift,-14+vert,W+16,H+28)}else fallbackZone(key);ctx.restore()}
function altitudeDetail(){
 // Separate atmospheric motifs at each height; no camera scaling or collision changes.
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const z=zoneAt(cam),phase=reduced?0:cam*.001,colors=['#d6f4aa','#d2f2ff','#b8a4ff','#f6d5ff'];
 ctx.save();ctx.globalAlpha=.23;ctx.fillStyle=colors[z];
 for(let i=0;i<30;i++){const x=(i*97.3+Math.sin(phase+i)*9+400)%400,y=((i*83+(reduced?0:cam)*(.10+z*.018))%820)-50;ctx.beginPath();ctx.ellipse(x,y,1+(i%3)*.45,1+(i%3)*.45,0,0,Math.PI*2);ctx.fill();}
 if(z>=2){ctx.globalAlpha=.12;ctx.strokeStyle=colors[z];ctx.lineWidth=1;for(let j=0;j<3;j++){const y=((j*267+(reduced?0:cam)*.06)%820)-50;ctx.beginPath();ctx.moveTo(-20,y);ctx.bezierCurveTo(95,y-28,240,y+35,420,y-16);ctx.stroke();}}
 if(z===3){ctx.globalAlpha=.11;ctx.strokeStyle='#fce4b8';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(360,125,57,14,-.28,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
function backdrop(){
 var i=0;for(var j=1;j<zones.length;j++)if(cam>=zones[j].at-120)i=j;
 if(i===0)zoneImage(zones[0].key,1);else{var blend=smooth((cam-zones[i].at+120)/240);zoneImage(zones[i-1].key,1);zoneImage(zones[i].key,blend)}
 var night=cam>920;drawStars.forEach(function(s){var y=(s.y+cam*.075)%860-70;ctx.globalAlpha=s.a*(night?.76:.20);if(night)star(s.x,y,s.s*.8,'#f4f7df');else{ctx.fillStyle='#f5fbe2';ctx.fillRect(s.x,y,2,2)}});ctx.globalAlpha=1;altitudeDetail();
}
function drawBoss(b){
 if(!b||b.done||b.escaped||!b.active)return;
 var y=yy(b.y),x=b.x;if(y<-105||y>H+105)return;
 var sz=b.rad*2.35,bob=2*Math.sin(elapsed*3),im=bossArt[b.id];
 ctx.save();ctx.translate(x,y+bob);
 if(b.phase==='warn'||b.phase==='strike'){
  ctx.globalAlpha=b.phase==='warn'?.55+.2*Math.sin(elapsed*18):.8;
  ctx.strokeStyle=b.phase==='warn'?'#ffcd68':'#ff655f';ctx.lineWidth=b.phase==='warn'?2:3;
  ctx.beginPath();ctx.ellipse(0,0,b.rad+12,b.rad+12,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
 }
 ctx.shadowColor='#18284a99';ctx.shadowBlur=6;
 if(im&&im.complete&&im.naturalWidth){ctx.imageSmoothingEnabled=true;if(b.flash>0)ctx.globalAlpha=.68+.32*Math.sin(elapsed*38)**2;ctx.drawImage(im,-sz/2,-sz/2,sz,sz)}
 else{ctx.fillStyle='#ddaf62';ctx.beginPath();ctx.arc(0,0,b.rad,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#253458';ctx.stroke()}
 ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle='#102039d9';ctx.fillRect(-32,-b.rad-20,64,7);
 for(var i=0;i<b.maxHP;i++){var w=60/b.maxHP;ctx.fillStyle=i<b.hp?'#f8bc6f':'#664e61';ctx.fillRect(-30+i*w,-b.rad-19,w-2,5)}
 ctx.restore();
}
function drawMonster(m){if(m.used)return;var y=yy(m.y);if(y<-50||y>H+50)return;var bob=2.5*Math.sin(elapsed*5+m.phase),im=monsterArt[m.type],size=m.rad*2.3;ctx.save();ctx.translate(m.x,y+bob);
 if(Math.abs(p.y+35-m.y)<95&&Math.abs(p.x-m.x)<92){ctx.strokeStyle='rgba(255,179,130,.6)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,size*.57,size*.53,0,0,Math.PI*2);ctx.stroke()}
 if(im&&im.complete&&im.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.drawImage(im,-size/2,-size/2,size,size)}else{var col=m.type==='puff'?'#e2bd74':m.type==='bat'?'#9d8bc7':'#eb8b78';ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(0,0,size*.43,size*.36,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#25365b';ctx.stroke();ctx.fillStyle='#263957';ctx.fillRect(-size*.2,-3,4,6);ctx.fillRect(size*.10,-3,4,6)}
 ctx.restore();
}
function platform(q){var y=yy(q.y),x=q.x-q.w/2,w=q.w;if(y<-50||y>H+50)return;ctx.save();if(q.used){ctx.globalAlpha=Math.max(0,1-(elapsed-q.crackedAt)*2.5);y+=(elapsed-q.crackedAt)*80}var im=q.type==='trampoline'?boosterArt.trampoline:platformArt[q.type];
 if(q.type==='trampoline'&&im&&im.complete&&im.naturalWidth){ctx.imageSmoothingEnabled=true;var b=trampolineBounds,w2=w;ctx.drawImage(im,b[0],b[1],b[2]-b[0],b[3]-b[1],x,y,w2,w2*(b[3]-b[1])/(b[2]-b[0]))}
 else if(im&&im.complete&&im.naturalWidth){ctx.imageSmoothingEnabled=true;var drawW=w*256/248,h=drawW*im.naturalHeight/im.naturalWidth,top=y-drawW*4/256;ctx.drawImage(im,x-drawW*4/256,top,drawW,h)}
 else {ctx.fillStyle='#0b183b70';ctx.fillRect(x-2,y+7,w+4,13);var color=q.type==='trampoline'?'#ebc76b':q.type==='spring'?'#faad62':q.type==='fragile'?'#b48cbb':q.type==='moving'?'#5dc5e8':'#72d9c3';rr(x,y,w,13,5,color,'#142e4a');ctx.fillStyle='#e2ffedbf';ctx.fillRect(x+6,y+3,w-12,3);ctx.fillStyle='#2b5a70';for(var i=0;i<w-18;i+=13){ctx.fillRect(x+9+i,y+11,5,4)}if(q.type==='moving'){ctx.fillStyle='#0e3859';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.strokeStyle='#0e3859';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(q.x-4,y+4);ctx.lineTo(q.x-8,y+7);ctx.lineTo(q.x-4,y+10);ctx.moveTo(q.x+4,y+4);ctx.lineTo(q.x+8,y+7);ctx.lineTo(q.x+4,y+10);ctx.stroke()}if(q.type==='spring'){ctx.fillStyle='#6a422c';ctx.fillRect(q.x-10,y-11,20,11);ctx.strokeStyle='#fff0a2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x-8,y-2);for(var n=0;n<4;n++)ctx.lineTo(q.x+(n%2?8:-8),y-4-n*2);ctx.stroke();rr(q.x-14,y-13,28,4,2,'#ffe38c','#643a39')}if(q.type==='fragile'){ctx.strokeStyle='#75517d';ctx.beginPath();ctx.moveTo(q.x+4,y+1);ctx.lineTo(q.x-3,y+6);ctx.lineTo(q.x+3,y+10);ctx.stroke()}}if(q.star){var sy=yy(q.y+42)+Math.sin(elapsed*3+q.phase)*3;ctx.globalAlpha=.22;star(q.x,sy,15,'#ffe98c');ctx.globalAlpha=1;star(q.x,sy,8,'#ffe98c')}ctx.restore()}
var trampolineBounds=[13,77,243,179]; // normalized alpha bounds updated to exact generated asset on integration
function drawPickup(q){if(q.used)return;var y=yy(q.y)+Math.sin(elapsed*3+q.phase)*4;if(y<-45||y>H+45)return;ctx.save();ctx.translate(q.x,y);
 var img=boosterArt[q.kind],size=39,glow=ctx.createRadialGradient(0,0,4,0,0,26);glow.addColorStop(0,'#fff2a566');glow.addColorStop(1,'#fff2a500');ctx.fillStyle=glow;ctx.fillRect(-28,-28,56,56);
 if(q.kind==='propeller'&&img&&img.complete&&img.naturalWidth){drawPropeller(img,0,-3,.76,elapsed*19)}else if(img&&img.complete&&img.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.drawImage(img,-size/2,-size/2,size,size)}else{ctx.fillStyle='#f2d487';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#254c63';ctx.font='bold 13px system-ui';ctx.textAlign='center';star(0,0,8,'#254c63')}ctx.restore();
}
function drawPropeller(im,x,y,scale,phase){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;
 if(im&&im.complete&&im.naturalWidth){ctx.drawImage(im,78,116,100,79,-11,0,22,17.4);var width=.18+.82*Math.abs(Math.cos(phase));ctx.save();ctx.scale(width,1);ctx.drawImage(im,6,59,100,68,-27,-13,22,15);ctx.drawImage(im,150,59,100,68,5,-13,22,15);ctx.restore();if(scale>=1){ctx.strokeStyle='rgba(214,250,203,.33)';ctx.lineWidth=.85;ctx.beginPath();ctx.ellipse(0,-5,28,4.4,0,0,Math.PI*2);ctx.stroke()}ctx.drawImage(im,100,74,55,54,-6,-9,12,12)}
 else{ctx.fillStyle='#65b79f';ctx.fillRect(-3,-4,6,20);ctx.fillStyle='#d9ee79';ctx.fillRect(-27*Math.abs(Math.cos(phase)),-8,54*Math.abs(Math.cos(phase)),6)}
 ctx.restore()
}
function activeBoost(x,y){
 ctx.save();
 if(p.shield){var shield=boosterArt.shield;if(shield&&shield.complete&&shield.naturalWidth){ctx.save();ctx.globalAlpha=.54;ctx.imageSmoothingEnabled=true;ctx.drawImage(shield,x-48,y-91,96,104);ctx.restore()}else{ctx.strokeStyle='#91eaff';ctx.fillStyle='rgba(133,224,252,.16)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-38,36,47,0,0,Math.PI*2);ctx.fill();ctx.stroke()}}
 if(p.magnet>0){ctx.strokeStyle='#f9dc85a0';ctx.lineWidth=1.3;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(x,y-30,boosterRules.magnet.radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 if(p.flightTime>0){var im=boosterArt[p.flight],above=p.flight==='propeller';if(above){drawPropeller(im,x,y-110,1.18,elapsed*52)}else if(im&&im.complete&&im.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.drawImage(im,x-23,y-13,46,46)}if(!above){ctx.fillStyle='#ffbf79';ctx.beginPath();ctx.moveTo(x-5,y+24);ctx.lineTo(x,y+43+Math.sin(elapsed*40)*8);ctx.lineTo(x+5,y+24);ctx.fill()}}
 ctx.restore();
}
function capsule(x,y){ctx.save();ctx.translate(x,y-11);ctx.rotate(Math.max(-.18,Math.min(.18,p.vx*.00048)));var sq=p.squash,stretch=1+Math.min(.07,Math.abs(p.vy)/4800);ctx.scale(1+sq*.10,stretch-sq*.14);if(boostFx&&p.flight!=='propeller'){ctx.globalAlpha=boostFx;ctx.fillStyle='#ffb96d';ctx.beginPath();ctx.moveTo(-10,2);ctx.lineTo(0,38+Math.sin(elapsed*58)*7);ctx.lineTo(10,2);ctx.fill();ctx.globalAlpha=1}
ctx.fillStyle='#0e183a';ctx.fillRect(-11,-5,22,12);ctx.fillStyle='#f2cc7c';for(var j=0;j<4;j++)ctx.fillRect(-8+j%2*2,-5+j*3,15-j%2*2,2);rr(-19,5,38,6,3,'#74e3d9','#152f4b');
ctx.imageSmoothingEnabled=false;if(cat.complete&&cat.naturalWidth){ctx.save();if(p.vx<-25)ctx.scale(-1,1);ctx.drawImage(cat,-32,-85,64,46);ctx.restore()}else{rr(-18,-71,36,33,6,'#f6ffff','#1a2c49');ctx.fillStyle='#17243d';ctx.fillRect(4,-63,4,6)}
rr(-29,-46,58,37,11,'#285d90','#112448');rr(-26,-45,52,19,8,'#78e7dc','#162f52');rr(-23,-20,46,8,3,'#226b95');rr(-15,-39,30,9,4,'#ffe18d','#573e54');ctx.fillStyle='#b1fff7';ctx.fillRect(-21,-24,7,4);ctx.fillStyle='#132d53';ctx.fillRect(14,-24,7,4);ctx.restore()}
function draw(){ctx.setTransform(1,0,0,1,0,0);backdrop();platforms.forEach(platform);monsters.forEach(drawMonster);bosses.forEach(drawBoss);pickups.forEach(drawPickup);particles.forEach(function(v){ctx.globalAlpha=1-v.age/v.life;ctx.fillStyle=v.c;ctx.fillRect(v.x,yy(v.y),3,3)});ctx.globalAlpha=1;if(p&&status!=='ready'){activeBoost(p.x,yy(p.y));capsule(p.x,yy(p.y))}if(status==='ready'){for(var i=0;i<6;i++)platform(makeStatic(40+i*63,50+i*86,i))}}
function makeStatic(x,y,i){return{x:x,y:y,w:67,type:i===3?'spring':'normal',star:i%3===0,phase:i}}
function guideTick(){const c=document.getElementById('boost-guide');if(c.classList.contains('pulse')&&(!guideFx||elapsed-guideFx.at>2.7))c.classList.remove('pulse');}
function tick(t){var dt=prev?Math.min(.12,Math.max(0,(t-prev)/1000)):0;prev=t;if(status==='play'){accumulator=Math.min(.12,accumulator+dt);while(accumulator+1e-9>=STEP&&status==='play'){step(STEP);accumulator-=STEP}}else accumulator=0;guideTick();draw();requestAnimationFrame(tick)}
p={x:200,y:70,vx:0,vy:0,squash:0};elapsed=0;requestAnimationFrame(tick);
if('serviceWorker'in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){})});
// Minimal debug telemetry used only by local QA, cannot mutate gameplay.
window.KisaJumpRules={planRow:planRow,difficulty:difficulty,zoneAt:zoneAt,boosterAllowed:boosterAllowed,magnetInRange:magnetInRange,boosterRules:boosterRules,bossDefs:bossDefs,bossFair:bossFair,jumpReach:jumpReach,rangeFor:rangeFor,planBackup:planBackup,physicsStep:STEP};
window.kisaJumpDebug=function(){return {status:status,x:p.x,y:p.y,vx:p.vx,vy:p.vy,cam:cam,peak:peak,coins:coins,controlMode:controlMode,tiltNeutral:tiltNeutral,tiltDir:tiltSmoothed,touchDir:touchDir,pointerActive:pointerId!==null||activeTouchId!==null,zone:lastZone,stun:p.stun||0,immune:p.immune||0,flight:p.flight,flightTime:p.flightTime||0,flightCooldown:p.flightCooldown||0,shield:!!p.shield,magnet:p.magnet||0,pickups:pickups.map(function(q){return{x:q.x,y:q.y,kind:q.kind,used:q.used}}),platforms:platforms.map(function(q){return{x:q.x,y:q.y,w:q.w,type:q.type,used:q.used,spine:q.spine,backup:!!q.backup,base:q.base,phase:q.phase,amp:q.amp||0,star:q.star}}),bossesWon:bossesWon,bosses:bosses.map(function(b){return {id:b.id,x:b.x,y:b.y,base:b.base,side:b.side,hp:b.hp,maxHP:b.maxHP,rad:b.rad,amp:b.amp,active:b.active,done:b.done,escaped:b.escaped,phase:b.phase,stompUntil:b.stompUntil,reward:b.reward}}),monsters:monsters.map(function(m){return{x:m.x,y:m.y,type:m.type,rad:m.rad,used:m.used}}),frames:frames}}
})();


document.querySelector('#height-result .follow-dismiss').onclick=e=>e.currentTarget.parentElement.remove();
