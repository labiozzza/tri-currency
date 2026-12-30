import {E,battleInfo,performBattle,stepBattleAI,suggestedAction,currentUnit,QUESTS,targetedAction} from './expedition.js';
export function createBattleUI({getState,art,persist,onReturn,onChange}){
 const $=id=>document.getElementById(id),canvas=$('battleMap'),ctx=canvas.getContext('2d'),overlay=$('battleOverlay');let mode=null,busyUntil=0,lastSeq=-1,visual=null,active=false,lastActor=null,layout=null;
 const cellRadius=47,ys=.60,W=1080,H=670;
 const center=(q,r)=>[cellRadius*1.5*q,cellRadius*Math.sqrt(3)*(r+q/2)*ys];
 function getLayout(b){const cells=E.battleCells(b);const p=cells.map(c=>center(c.q,c.r));const minX=Math.min(...p.map(x=>x[0])),maxX=Math.max(...p.map(x=>x[0])),minY=Math.min(...p.map(x=>x[1])),maxY=Math.max(...p.map(x=>x[1]));return{cells,dx:W/2-(minX+maxX)/2,dy:H/2-(minY+maxY)/2}}
 function mapPoint(q,r){const p=center(q,r);return[p[0]+layout.dx,p[1]+layout.dy]}
 function polygon(q,r){const [x,y]=mapPoint(q,r);ctx.beginPath();for(let i=0;i<6;i++){let a=Math.PI*i/3,px=x+Math.cos(a)*cellRadius,py=y+Math.sin(a)*cellRadius*ys;if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py)}ctx.closePath()}
 function findCell(clientX,clientY){if(!layout)return null;const box=canvas.getBoundingClientRect(),p=[(clientX-box.left-layout.tx)/layout.scale,(clientY-box.top-layout.ty)/layout.scale];let best=null,dist=Infinity;for(const c of layout.cells){const v=mapPoint(c.q,c.r),d=Math.hypot(p[0]-v[0],(p[1]-v[1])/ys);if(d<dist){dist=d;best=c}}return dist<cellRadius?best:null}
 function sprite(u,x,y,t){let name=E.family(u);const base=name==='peasant'?'peasant':'class-'+name;let im=art[base]||art['class-sword']||art.peasant;const age=visual?Math.max(0,(t-visual.start)/(visual.end-visual.start)):1;
 let frame=u.hp<=0?14:Math.floor(t/450)%2;
 if(visual&&age<1){if(visual.event.actor===u.id){if(visual.event.action==='move')frame=2+Math.floor(t/95)%4;else if(targetedAction(visual.event.action)){const cast=E.needsSpellSlot(u,visual.event.action)&&art['cast-'+E.vectorKey(u)];if(cast){im=cast;frame=Math.min(11,Math.floor(age*12));}else frame=[6,7,8,9,15][Math.min(4,Math.floor(age*5))];}else if(visual.event.action==='guard')frame=10}
 if(visual.event.target===u.id&&visual.event.damage&&age>.35&&u.hp>0)frame=11}
 if(u.defending&&frame<2)frame=10;
 const buffs=Object.keys(u.status||{}).filter(k=>E.SPELLS[k]?.kind==='buff'&&u.status[k]>0);if(u.hp>0&&buffs.length&&art['fx-blessing-circle']){ctx.save();ctx.globalAlpha=.52;ctx.drawImage(art['fx-blessing-circle'],x-29,y-17,58,28);ctx.restore()}const face=[0,1,5].includes(u.facing)?1:-1,D=108;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.globalAlpha=u.retreated?.35:1;
 if(im)ctx.drawImage(im,(frame%4)*256,Math.floor(frame/4)*256,256,256,-D/2,-D*212/256,D,D);ctx.restore();
 if(u.hp>0&&!u.retreated){ctx.fillStyle='#221f18';ctx.fillRect(x-25,y-64,50,6);ctx.fillStyle=u.side===0?'#9cc76d':u.side===3?'#e1bc65':'#d97662';ctx.fillRect(x-25,y-64,50*u.hp/u.maxHp,6);ctx.font='10px Arial';ctx.textAlign='center';ctx.fillStyle='#f1e6ca';ctx.fillText(u.name,x,y-69)}
 }
 function render(t){const s=getState(),b=s.expedition?.battle;if(!b)return;const cw=canvas.clientWidth,ch=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(cw*dpr)||canvas.height!==Math.round(ch*dpr)){canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr)}
 const geo=getLayout(b);const scale=Math.min(cw/W,ch/H),tx=(cw-W*scale)/2,ty=(ch-H*scale)/2;layout={...geo,scale,tx,ty};ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);
 ctx.fillStyle='#192216';ctx.fillRect(0,0,cw,ch);const back=art['battle-arena-forest'];if(back){const z=Math.max(cw/back.naturalWidth,ch/back.naturalHeight),dw=back.naturalWidth*z,dh=back.naturalHeight*z;ctx.globalAlpha=.62;ctx.drawImage(back,(cw-dw)/2,(ch-dh)/2,dw,dh);ctx.globalAlpha=1}ctx.save();ctx.translate(tx,ty);ctx.scale(scale,scale);
 const info=battleInfo(s),turn=E.current(b),paths=new Set(info.paths),targets=new Set(info.targets[mode]||[]);
 for(const c of geo.cells){const k=E.key(c),zone=E.factionZone(b,c);polygon(c.q,c.r);ctx.fillStyle=zone===0?'#546d44b5':zone===1?'#7e473db5':zone===3?'#a6924ba5':'#68734a95';ctx.fill();ctx.strokeStyle='#a69d69aa';ctx.lineWidth=.7;ctx.stroke();
 if(turn?.side===0&&!mode&&paths.has(k)){ctx.fillStyle='#c0d98650';ctx.fill();ctx.strokeStyle='#d5e7a0';ctx.lineWidth=1.7;ctx.stroke()}
 const u=b.units.find(u=>u.q===c.q&&u.r===c.r&&u.hp>0&&!u.retreated);if(u&&(u.id===turn?.id||targets.has(u.id))){ctx.strokeStyle=u.id===turn.id?'#fff5ae':'#ff9b7e';ctx.lineWidth=3;ctx.stroke()}}
 const draw=b.units.map(u=>{let p=mapPoint(u.q,u.r);if(visual?.event.actor===u.id&&visual.event.action==='move'&&t<visual.end){const seq=[visual.event.from,...visual.event.path],v=Math.min(seq.length-1,(t-visual.start)/(visual.end-visual.start)*(seq.length-1)),i=Math.floor(v),a=mapPoint(seq[i].q,seq[i].r),z=mapPoint(seq[Math.min(i+1,seq.length-1)].q,seq[Math.min(i+1,seq.length-1)].r);p=[a[0]+(z[0]-a[0])*(v-i),a[1]+(z[1]-a[1])*(v-i)]}return{u,p}}).sort((a,b)=>a.p[1]-b.p[1]);for(const d of draw)sprite(d.u,...d.p,t);
 if(visual&&t<visual.end&&visual.event.target){const a=b.units.find(u=>u.id===visual.event.actor),z=b.units.find(u=>u.id===visual.event.target);if(a&&z){const ap=mapPoint(a.q,a.r),zp=mapPoint(z.q,z.r),f=Math.min(1,(t-visual.start)/(visual.end-visual.start));if(visual.event.action==='shot'||visual.event.action==='throw'){ctx.strokeStyle='#f1df99';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ap[0]+(zp[0]-ap[0])*f,ap[1]-32+(zp[1]-ap[1])*f);ctx.lineTo(ap[0]+(zp[0]-ap[0])*Math.max(0,f-.12),ap[1]-32+(zp[1]-ap[1])*Math.max(0,f-.12));ctx.stroke()}if(f>.25&&E.needsSpellSlot(a,visual.event.action)){const ids=visual.event.effectTargets?.length?visual.event.effectTargets:[z.id];for(const id of ids){const u=b.units.find(v=>v.id===id);if(!u)continue;const pt=mapPoint(u.q,u.r),im=art[visual.event.action==='heal'?'fx-heal-circle':'fx-blessing-circle'];if(im){ctx.save();ctx.globalAlpha=Math.sin(Math.PI*f)*.9;ctx.drawImage(im,pt[0]-48,pt[1]-58,96,74);ctx.restore()}}}if(f>.35){ctx.font='bold 16px Arial';ctx.fillStyle=visual.event.heal||E.isSpell(visual.event.action)?'#a9f09b':'#f4aa83';ctx.textAlign='center';ctx.fillText(visual.event.miss?'Промах':visual.event.heal?'+'+visual.event.heal:E.isSpell(visual.event.action)?(E.ACTIONS[visual.event.action]?.[0]||'Чары'):'−'+visual.event.damage,zp[0],zp[1]-85)}}}
 ctx.restore()
 }
 function refresh(t){const s=getState(),e=s.expedition,b=e?.battle;if(e?.status!=='battle'||!b){if(active){overlay.hidden=true;active=false;mode=null;visual=null;lastActor=null;lastSeq=-1}return}
 if(!active){overlay.hidden=false;active=true;lastSeq=-1;lastActor=null;mode=null}
 const actor=E.current(b);if(actor?.id!==lastActor){mode=null;lastActor=actor?.id}
 const event=e.events.at(-1);if(event&&event.seq!==lastSeq){lastSeq=event.seq;const duration=event.action==='move'?Math.max(220,(event.path?.length||1)*130):targetedAction(event.action)?700:220;visual={event,start:t,end:t+duration};busyUntil=t+duration}
 const busy=t<busyUntil,player=actor?.side===0&&b.phase==='playing'&&!busy;const info=battleInfo(s);
 const dynamic=actor?.side===0?info.actions.filter(a=>!['melee','shot','heal','cleanse','guard','end','throw'].includes(a)):[];const spellbox=$('battleSpells');const signature=dynamic.join(',');if(spellbox.dataset.key!==signature){spellbox.dataset.key=signature;spellbox.replaceChildren(...dynamic.map(a=>{const b=document.createElement('button');b.dataset.battleAct=a;b.textContent=E.ACTIONS[a]?.[0]||a;b.title=E.spellDescription(a,actor);b.addEventListener('click',()=>{mode=a});return b}))}
 $('battleTitle').textContent=QUESTS[e.kind];$('battleRound').textContent='Раунд '+b.round;
 $('battleTurn').textContent=b.phase==='done'?(b.result==='victory'?'Победа':b.result==='draw'?'Ничья':'Поражение'):actor?.side===0?'Твой ход: '+actor.name:'Ход: '+actor?.name;
 $('battleHint').textContent=b.phase==='done'?'Раны сохранятся после возвращения.':mode?'Выбери подсвеченную цель':'Выбери свободный подсвеченный гекс или действие.';
 $('battleReturn').hidden=b.phase!=='done'||busy;
 for(const btn of document.querySelectorAll('[data-battle-act]')){const a=btn.dataset.battleAct;btn.disabled=!player||(a==='move'?actor.moved:a==='end'?false:a==='guard'?actor.actions:!info.actions.includes(a)||actor.actions||!info.targets[a]?.length);btn.classList.toggle('active',mode===a)}
 const log=b.log.slice(-7).join('\n');if($('battleLog').dataset.text!==log){$('battleLog').dataset.text=log;$('battleLog').textContent=log}
 $('battleRoster').textContent=b.units.filter(u=>u.side===0).map(u=>u.name+' '+u.hp+'/'+u.maxHp+' HP'+(E.spellSlotRank(u)?' · ячейки '+E.spellSlots(u).filter(x=>x.max).map(x=>['','I','II','III','IV','V'][x.circle]+': '+x.left+'/'+x.max).join(' '):'')).join(' | ');
 if(!busy&&b.phase==='playing'&&actor?.side!==0){if(stepBattleAI(s)){persist();onChange();busyUntil=t+160;}}
 render(t)
 }
 function playerAction(action,target){const s=getState();if(performance.now()<busyUntil)return false;const ok=performBattle(s,action,target);if(ok){persist();onChange();mode=null}return ok}
 canvas.addEventListener('pointerup',ev=>{const s=getState(),b=s.expedition?.battle,u=b&&E.current(b),c=findCell(ev.clientX,ev.clientY);if(!c||!u||u.side!==0||b.phase!=='playing'||performance.now()<busyUntil)return;const t=b.units.find(v=>v.q===c.q&&v.r===c.r&&v.hp>0&&!v.retreated);
 if(t&&mode)playerAction(mode,t.id);else if(t){const info=battleInfo(s),a=['melee','shot','throw','heal'].find(a=>info.targets[a]?.includes(t.id));if(a)playerAction(a,t.id)}else if(!mode)playerAction('move',E.key(c))});
 for(const btn of document.querySelectorAll('[data-battle-act]'))btn.addEventListener('click',()=>{const a=btn.dataset.battleAct;if(a==='end'||a==='guard')playerAction(a);else mode=a==='move'?null:a});
 $('battleReturn').addEventListener('click',()=>{if(getState().expedition?.battle?.phase==='done'){onReturn();overlay.hidden=true;active=false;mode=null}});
 return{tick:refresh,point:(q,r)=>{if(!layout)return null;const box=canvas.getBoundingClientRect(),p=mapPoint(q,r);return[box.left+layout.tx+p[0]*layout.scale,box.top+layout.ty+p[1]*layout.scale]},suggested:()=>suggestedAction(getState()),info:()=>battleInfo(getState()),busy:()=>performance.now()<busyUntil}
}
