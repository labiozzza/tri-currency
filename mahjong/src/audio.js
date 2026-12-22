// Local Web Audio. Two independent buses preserve the music preference.
// Play is gesture-armed, hard-muted instantly when disabled or backgrounded.
export function createAudio(settings) {
  let ctx=null, effects=null, music=null, interval=0, step=0, paused=false;
  let enabledByGesture=false, generation=0;
  const pending=new Set();
  const score={
    select:[[660,0,.085,.12,'sine'],[880,.018,.070,.039,'sine']],
    invalid:[[385,0,.095,.105,'triangle'],[305,.058,.120,.078,'sine']],
    blocked:[[333,0,.10,.11,'triangle']],
    match:[[523,0,.17,.18,'triangle'],[659,.055,.21,.15,'sine'],[880,.114,.24,.16,'sine']],
    hint:[[622,0,.15,.13,'sine'],[988,.089,.20,.14,'sine']],
    shuffle:[[392,0,.15,.11,'sine'],[494,.06,.16,.1,'sine'],[587,.12,.2,.13,'sine']],
    new:[[392,0,.13,.12,'sine'],[523,.070,.17,.13,'sine']],
    win:[[523,0,.30,.13,'triangle'],[659,.11,.30,.17,'sine'],[784,.22,.31,.18,'sine'],
      [1047,.34,.42,.19,'sine'],[523,.34,.48,.104,'sine']]
  };
  function tone(bus,hz,at,duration,volume,type='sine') {
    if(!ctx||ctx.state!=='running'||paused)return;
    const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.value=hz;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+duration+.02);
    o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function levels(){
    if(!ctx)return;
    effects.gain.value=settings.sound&&!paused ? .32 : 0;
    music.gain.value=settings.music&&!paused ? .11 : 0;
  }
  function musicLoop(){
    if(interval||!settings.music||paused||ctx?.state!=='running')return;
    const notes=[261.63,329.63,392,329.63,293.66,349.23,440,392];
    const chime=()=>{tone(music,notes[step++%notes.length],0,.68,.12);};
    chime();interval=setInterval(chime,1450);
  }
  function unlock(gesture=true){
    if(gesture)enabledByGesture=true;
    if(!enabledByGesture||paused||(!settings.sound&&!settings.music))return;
    try{
      if(!ctx){
        ctx=new AudioContext();effects=ctx.createGain();music=ctx.createGain();
        effects.connect(ctx.destination);music.connect(ctx.destination);
      }
      levels();
      if(ctx.state!=='running')void ctx.resume().then(musicLoop,()=>{});
      else musicLoop();
    }catch{}
  }
  function play(name){
    if(!settings.sound||paused||!ctx)return;
    const mark=generation;
    const emit=()=>{if(mark===generation&&settings.sound&&!paused)(score[name]||[]).forEach(note=>tone(effects,...note));};
    if(ctx.state==='running')emit();
    else if(!pending.has(name)){
      pending.add(name);
      void ctx.resume().then(emit,()=>{}).finally(()=>pending.delete(name));
    }
  }
  function update(gesture=true){
    generation++; clearInterval(interval);interval=0;levels();
    if(!settings.music&&!settings.sound&&ctx)void ctx.suspend().catch(()=>{});
    else unlock(gesture);
  }
  function pause(value){
    if(paused===value)return;paused=value;generation++;levels();
    if(value){
      clearInterval(interval);interval=0;
      if(ctx)void ctx.suspend().catch(()=>{});
    }else update(false);
  }
  return {unlock,play,update,pause};
}
