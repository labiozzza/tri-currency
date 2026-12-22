// The cat uses the same pixel frames as 2048. Its feet follow the table rim.
export function startCat(app, table, cat) {
  const img=cat.querySelector('img'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const frames={idle:3,run:5,jump:4,play:4};
  let rail=null,x=0,direction=1,mode='idle',phase='rest',elapsed=0,last=0,raf=0,paused=false,
    reaction=false,jumpFrom=0,jumpTo=0,cycles=0,src='';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function measure() {
    const a=app.getBoundingClientRect(),r=table.getBoundingClientRect();
    if (!r.width||!r.height) { rail=null;cat.hidden=true;return; }
    const left=r.left-a.left+22,right=r.right-a.left-22,y=r.top-a.top+1;
    if (right<left || y<30 || y>a.height) { rail=null;cat.hidden=true;return; }
    rail={left,right,y};x=clamp(x||left+(right-left)*.3,left,right);
    phase='rest';mode=reduced.matches?'sleep':'idle';elapsed=0;paint(0);
  }
  function paint(time) {
    if (!rail) return;
    const sheet=mode==='sleep'?'idle':mode;
    const frame=mode==='sleep'?2:mode==='idle'?0:Math.floor(time/95)%frames[sheet];
    const key=sheet+'-'+frame;
    if (key!==src) { img.src='./assets/cat/'+key+'.png';src=key; }
    let footY=rail.y;
    if (phase==='jump') {
      const t=clamp(elapsed/470,0,1);
      x=jumpFrom+(jumpTo-jumpFrom)*t;
      footY-=4*18*t*(1-t);
    }
    cat.style.transform='translate3d('+(x-21)+'px,'+(footY-29)+'px,0)';
    img.style.transform='scaleX('+direction+')';
    cat.dataset.mode=mode;cat.hidden=paused;
  }
  function tick(now) {
    raf=0;if(paused)return;
    const dt=last?Math.min(40,now-last):16;last=now;
    if (!rail) { raf=requestAnimationFrame(tick);return; }
    if (reduced.matches) { mode='sleep';phase='rest';paint(now);return; }
    elapsed+=dt;
    if (phase==='rest') {
      if (reaction) {
        reaction=false;phase='play';mode='play';elapsed=0;
      } else if (elapsed>(mode==='sleep'?2200:850)) {
        cycles++;direction=x<(rail.left+rail.right)/2?1:-1;phase='walk';mode='run';elapsed=0;
      }
    } else if (phase==='walk') {
      x=clamp(x+direction*dt*.075,rail.left,rail.right);
      if (x===rail.left||x===rail.right) {
        if (cycles%2 && rail.right-rail.left>45) {
          jumpFrom=x;jumpTo=clamp(x-direction*35,rail.left,rail.right);
          phase='jump';mode='jump';elapsed=0;direction=-direction;
        } else {phase='rest';mode=cycles%3?'idle':'sleep';elapsed=0;}
      }
    } else if (phase==='jump' && elapsed>=470) {
      x=jumpTo;phase='rest';mode='idle';elapsed=0;
    } else if (phase==='play' && elapsed>=720) {
      phase='rest';mode='sleep';elapsed=0;
    }
    paint(now);raf=requestAnimationFrame(tick);
  }
  function resume() {
    if (paused) return;
    last=0;measure();
    if (!raf) raf=requestAnimationFrame(tick);
  }
  function pause(value) {
    if (paused===value)return;
    paused=value;cancelAnimationFrame(raf);raf=0;last=0;reaction=false;
    if (value) {cat.hidden=true;phase='rest';}
    else resume();
  }
  const observer=new ResizeObserver(measure);
  observer.observe(table);observer.observe(app);
  window.visualViewport?.addEventListener('resize',measure);
  window.addEventListener('orientationchange',measure);
  reduced.addEventListener('change',resume);
  measure();raf=requestAnimationFrame(tick);
  return { pause, react(){if(!paused&&!reduced.matches)reaction=true;}, measure };
}
