// Original OpenAI Sound recordings, native playback. No synthetic oscillators or music.
const names={select:'mahjong_01_tile_tap.wav',match:'mahjong_02_match.wav',blocked:'mahjong_03_blocked.wav',shuffle:'mahjong_04_shuffle.wav',win:'mahjong_05_win.wav',water:'mahjong_06_stream.wav'};
const aliases={invalid:'blocked',hint:'select',new:'select'};
export function createAudio(settings){
  let ctx,fx,water,loop=null,loading=null,paused=false,armed=false,epoch=0;
  let active=null;const decoded={};
  function stop(source){if(source){try{source.stop();}catch{}try{source.disconnect();}catch{}}}
  function levels(){if(ctx){fx.gain.value=settings.sound&&!paused?.95:0;water.gain.value=settings.music&&!paused?(settings.waterVolume??45)/100:0;}}
  function refresh(){levels();if(!ctx||ctx.state!=='running'||paused||!settings.music||!decoded.water){if(loop){stop(loop);loop=null;}return;}
    if(loop)return;const s=ctx.createBufferSource();s.buffer=decoded.water;s.loop=true;s.loopStart=0;s.loopEnd=s.buffer.duration;s.connect(water);loop=s;s.start();}
  function unlock(gesture=true){
    if(gesture)armed=true;if(!armed||paused||(!settings.sound&&!settings.music))return;
    try{if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();fx=ctx.createGain();water=ctx.createGain();fx.connect(ctx.destination);water.connect(ctx.destination);}
      levels();if(!loading)loading=Promise.all(Object.entries(names).map(async ([name,file])=>{try{const r=await fetch('./assets/audio/'+file);if(!r.ok)throw Error('audio');decoded[name]=await ctx.decodeAudioData(await r.arrayBuffer());}catch{}})).then(refresh);
      if(ctx.state!=='running')ctx.resume().then(refresh,()=>{});else refresh();
    }catch{}
  }
  function play(name){
    if(!settings.sound||paused||!armed||!ctx)return;name=aliases[name]||name;
    const mark=++epoch;
    const emit=()=>{if(mark!==epoch||paused||!settings.sound||ctx.state!=='running'||!decoded[name])return;
      // One dedicated effect at a time; no delayed old cues or stacking.
      stop(active);const s=ctx.createBufferSource();s.buffer=decoded[name];s.connect(fx);active=s;s.onended=()=>{if(active===s)active=null;try{s.disconnect();}catch{}};s.start();};
    if(decoded[name]&&ctx.state==='running')emit();
    else Promise.all([loading,ctx.resume().catch(()=>{})]).then(emit,()=>{});
  }
  function update(gesture=true){epoch++;if(active){stop(active);active=null;}levels();refresh();if(!paused&&(!settings.sound&&!settings.music)){if(ctx)ctx.suspend().catch(()=>{});}else unlock(gesture);}
  function pause(value){if(paused===value)return;paused=value;epoch++;levels();if(active){stop(active);active=null;}refresh();if(paused){if(ctx)ctx.suspend().catch(()=>{});}else unlock(false);}
  return {unlock,play,update,pause};
}
