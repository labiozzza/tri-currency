// Merge presentation only. The board and scores remain owned by moveGame.
export function createTileMotion(board, tiles) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let layer, animations = [], generation = 0;
  function clear() {
    generation++;
    for (const a of animations) a.cancel();
    animations = [];
    layer?.remove(); layer = null;
    for (const tile of tiles) tile.classList.remove('pending');
  }
  function anim(el,keys,options){const a=el.animate(keys,options);animations.push(a);return a.finished.catch(()=>{});}
  async function animate(plan, {scoreDelta=0}={}) {
    clear();
    if (reduced.matches || !plan) return;
    const token = generation, alive=()=>token===generation;
    layer = document.createElement('div'); layer.className = 'motion-layer';
    layer.setAttribute('aria-hidden','true'); board.append(layer);
    const origin=layer.getBoundingClientRect(), rects=tiles.map(t=>t.getBoundingClientRect());
    const moving=plan.tiles.filter(t=>t.from!==t.to||plan.merged.includes(t.to));
    const groups=new Map();
    for(const t of moving){if(!groups.has(t.to))groups.set(t.to,[]);groups.get(t.to).push(t);}
    for(const to of new Set([...groups.keys(),plan.spawned].filter(i=>i>=0)))tiles[to].classList.add('pending');
    const order=new Map(plan.merged.map((i,n)=>[i,n]));
    function ghost(t){
      const f=rects[t.from],e=document.createElement('div');
      e.className='tile-ghost'+(t.value>2048?' high':'');e.dataset.value=String(t.value);e.textContent=t.value;
      Object.assign(e.style,{left:(f.left-origin.left)+'px',top:(f.top-origin.top)+'px',width:f.width+'px',height:f.height+'px'});
      layer.append(e);return e;
    }
    function burst(i,value){
      const a=rects[i], size=Math.min(a.width,a.height),x=a.left-origin.left+a.width/2,y=a.top-origin.top+a.height/2;
      const strong=value>=1024?2:value>=128?1:0,n=strong===2?12:strong===1?9:6;
      const palette=strong===2?['#ffe497','#c8b0ff','#fff3d3']:strong===1?['#9dccff','#e1efff','#6c93dc']:['#f5bf69','#ffdf9a','#db8e48'];
      const ring=document.createElement('span');ring.className='merge-ring';
      Object.assign(ring.style,{left:x+'px',top:y+'px',width:(size*.8)+'px',height:(size*.8)+'px','--burst-color':palette[0]});
      layer.append(ring);
      anim(ring,[{transform:'translate(-50%,-50%) scale(.72)',opacity:.78},{transform:'translate(-50%,-50%) scale(1.33)',opacity:0}],{duration:280+strong*45,easing:'ease-out',fill:'forwards'}).then(()=>ring.remove());
      for(let k=0;k<n;k++){
        const angle=(k/n)*Math.PI*2+.19,rad=size*(.43+.06*(k%3)+strong*.055),px=Math.cos(angle)*rad,py=Math.sin(angle)*rad;
        const bit=document.createElement('i');bit.className='merge-spark';
        Object.assign(bit.style,{left:x+'px',top:y+'px',background:palette[k%3],width:(3+strong+(k%2))+'px',height:(3+strong+(k%2))+'px'});
        layer.append(bit);
        anim(bit,[{transform:'translate(-50%,-50%) scale(.6)',opacity:.95},
          {transform:'translate(calc(-50% + '+px+'px),calc(-50% + '+py+'px)) rotate('+((k%2?1:-1)*65)+'deg) scale(.25)',opacity:0}],
          {duration:255+strong*55,delay:k%3*8,easing:'cubic-bezier(.12,.7,.25,1)',fill:'forwards'}).then(()=>bit.remove());
      }
    }
    async function moveGroup(i,items){
      const merging=order.has(i), delay=merging?Math.min(order.get(i)*24,60):0;
      const to=rects[i], ghosts=items.map(ghost);
      await Promise.all(items.map((t,k)=>{
        const from=rects[t.from],dx=to.left-from.left,dy=to.top-from.top;
        return anim(ghosts[k],[{transform:'translate(0,0)'},
          {transform:'translate('+dx+'px,'+dy+'px)'}],{duration:145,delay,easing:'cubic-bezier(.23,.72,.26,1)',fill:'both'});
      }));
      if(!alive())return;
      ghosts.forEach(e=>e.remove());tiles[i].classList.remove('pending');
      if(merging){
        const value=Number(tiles[i].dataset.value),strong=value>=1024?2:value>=128?1:0;
        burst(i,value);
        // A soft sweep makes the tile feel glazed, without changing layout.
        const r=rects[i],glint=document.createElement('span');
        glint.className='merge-glint';
        Object.assign(glint.style,{left:(r.left-origin.left)+'px',top:(r.top-origin.top)+'px',width:r.width+'px',height:r.height+'px'});
        layer.append(glint);
        anim(glint,[{opacity:0,transform:'translateX(-22%) scale(.9)'},{opacity:.85,transform:'translateX(0) scale(1)',offset:.32},{opacity:0,transform:'translateX(20%) scale(1.07)'}],{duration:330+strong*35,easing:'cubic-bezier(.16,.8,.3,1)',fill:'forwards'}).then(()=>glint.remove());
        await anim(tiles[i],[{transform:'scale(.86,.95)'},{transform:'scale('+(1.10+strong*.025)+','+(1.09+strong*.02)+')',offset:.42},
          {transform:'scale(.98)',offset:.76},{transform:'scale(1)'}],{duration:220+strong*30,easing:'cubic-bezier(.18,.8,.25,1)'});
      }
    }
    const jobs=[...groups].map(([i,items])=>moveGroup(i,items));
    if(plan.spawned>=0){
      const i=plan.spawned;const spawn=tiles[i];
      jobs.push((async()=>{await anim(layer,[{opacity:1},{opacity:1}],{duration:130});if(!alive())return;
        spawn.classList.remove('pending');await anim(spawn,[{transform:'scale(.65)',opacity:.4},{transform:'scale(1.05)',opacity:1,offset:.7},{transform:'scale(1)'}],{duration:150,easing:'ease-out'});})());
    }
    if(plan.merged.length>=2){
      const combo=document.createElement('div');combo.className='merge-combo';
      combo.textContent='КОМБО ×'+plan.merged.length+'  +'+scoreDelta.toLocaleString('ru-RU');const hud=board.closest('.shell').querySelector('.hud').getBoundingClientRect();combo.style.top=Math.max(2,hud.top-32)+'px';combo.style.left=(hud.left+hud.width/2)+'px';layer.append(combo);
      jobs.push(anim(combo,[{transform:'translate(-50%,8px) scale(.9)',opacity:0},{transform:'translate(-50%,0) scale(1.03)',opacity:1,offset:.25},{transform:'translate(-50%,-8px)',opacity:1,offset:.72},{transform:'translate(-50%,-17px)',opacity:0}],{delay:125,duration:410,fill:'both',easing:'ease-out'}).then(()=>combo.remove()));
    }
    await Promise.all(jobs);
    if(!alive())return;
    await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
    if(!alive())return;
    layer.remove();layer=null;animations=[];
    for(const t of tiles)t.classList.remove('pending');
  }
  const onChange=()=>{if(reduced.matches)clear();};
  if(reduced.addEventListener)reduced.addEventListener('change',onChange);else reduced.addListener(onChange);
  window.addEventListener('resize',clear);window.visualViewport?.addEventListener('resize',clear);
  function destroy(){clear();if(reduced.removeEventListener)reduced.removeEventListener('change',onChange);else reduced.removeListener(onChange);window.removeEventListener('resize',clear);window.visualViewport?.removeEventListener('resize',clear);}
  return {animate,clear,destroy};
}
