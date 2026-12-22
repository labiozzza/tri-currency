// Quiet, locally synthesized tones. Audio is created only after a gesture.
export function createAudio(settings) {
  let ctx=null,master=null,interval=0,step=0,paused=false;
  function unlock() {
    if (paused||(!settings.sound&&!settings.music))return;
    try {
      if (!ctx) {ctx=new AudioContext();master=ctx.createGain();master.gain.value=.22;master.connect(ctx.destination);}
      if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
      musicLoop();
    } catch {}
  }
  function tone(hz,at,duration,volume=.12,type='sine') {
    if(!ctx||ctx.state!=='running'||paused)return;
    const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.value=hz;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.015);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.02);
  }
  const melodies={select:[520],match:[523,659,784],hint:[659,784],shuffle:[392,494,587],
    blocked:[260],win:[523,659,784,1047],new:[392,523]};
  function play(name) {
    if(!settings.sound||paused)return;
    (melodies[name]||[]).forEach((n,i)=>tone(n,i*.075,.18,.10,'sine'));
  }
  function musicLoop() {
    if (interval||!settings.music||paused||!ctx)return;
    const notes=[261.63,329.63,392,329.63,293.66,349.23,440,392];
    const chime=()=>{tone(notes[step++%notes.length],0,.65,.045,'sine');};
    chime();interval=setInterval(chime,1600);
  }
  function update() {
    clearInterval(interval);interval=0;
    if(!settings.music&&!settings.sound&&ctx)void ctx.suspend().catch(()=>{});
    else unlock();
  }
  function pause(value) {
    if(paused===value)return;paused=value;
    if(value) {clearInterval(interval);interval=0;if(ctx)void ctx.suspend().catch(()=>{});}
    else update();
  }
  return {unlock,play,update,pause};
}
