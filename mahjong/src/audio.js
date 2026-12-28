// Original OpenAI Sound recordings. No synthetic oscillators or music.
const names={select:'mahjong_01_tile_tap.wav',match:'mahjong_02_match.wav',blocked:'mahjong_03_blocked.wav',shuffle:'mahjong_04_shuffle.wav',win:'mahjong_05_win.wav',brook:'mahjong_06_stream.wav',forest:'ambient-forest.wav',river:'ambient-river.wav',waterfall:'ambient-waterfall.wav',rain:'ambient-rain.wav',combo:'combo.wav'};
const aliases={invalid:'blocked',hint:'select',new:'select'};
export function createAudio(settings){
 let ctx,fx,water,loop=null,loading={},paused=false,armed=false,epoch=0,sceneEpoch=0,active=null;
 const decoded={};
 function stop(s){if(s){try{s.stop();}catch{}try{s.disconnect();}catch{}}}
 function gain(node,v,t=.16){if(!ctx)return;node.gain.cancelScheduledValues(ctx.currentTime);node.gain.setTargetAtTime(v,ctx.currentTime,t);}
 function levels(){if(ctx){gain(fx,settings.sound&&!paused?.95:0,.04);gain(water,settings.music&&!paused?(settings.waterVolume??45)/100:0,.12);}}
 function load(name){if(decoded[name])return Promise.resolve(decoded[name]);if(!loading[name])loading[name]=fetch('./assets/audio/'+names[name]).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>(decoded[name]=b)).catch(()=>{delete loading[name];return null});return loading[name];}
 // Sound engineer already verified gapless PCM loop wraps; play exact source buffers.
 function retire(){if(!loop)return;const old=loop;loop=null;gain(old.g,0,.07);setTimeout(()=>{stop(old.s);old.g.disconnect();},400);}
 async function refresh(){levels();const key=settings.ambient||'brook',mark=++sceneEpoch;
  if(!ctx||ctx.state!=='running'||paused||!settings.music){retire();return;}if(loop?.key===key)return;
  const b=await load(key);if(!b||mark!==sceneEpoch||paused||!settings.music||ctx.state!=='running')return;
  retire();const s=ctx.createBufferSource(),g=ctx.createGain();g.gain.value=0;s.buffer=b;s.loop=true;s.connect(g);g.connect(water);loop={key,s,g};s.start();gain(g,1,.10);
 }
 function unlock(gesture=true){if(gesture)armed=true;if(!armed||paused||(!settings.sound&&!settings.music))return;try{
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();fx=ctx.createGain();water=ctx.createGain();fx.connect(ctx.destination);water.connect(ctx.destination);for(const n of ['select','match','blocked','shuffle','win','combo'])load(n);}
  levels();if(ctx.state!=='running')ctx.resume().then(refresh,()=>{});else refresh();
 }catch{}}
 function play(name){if(!settings.sound||paused||!armed||!ctx)return;name=aliases[name]||name;const mark=++epoch;
  const emit=b=>{if(mark!==epoch||paused||!settings.sound||ctx.state!=='running'||!b)return;stop(active);const s=ctx.createBufferSource();s.buffer=b;s.connect(fx);active=s;s.onended=()=>{if(active===s)active=null;try{s.disconnect();}catch{}};s.start();};if(decoded[name])emit(decoded[name]);else load(name).then(emit);
 }
 function update(gesture=true){epoch++;stop(active);active=null;levels();refresh();if(!paused&&(!settings.sound&&!settings.music)){if(ctx)ctx.suspend().catch(()=>{});}else unlock(gesture);}
 function pause(value){if(paused===value)return;paused=value;epoch++;levels();stop(active);active=null;refresh();if(paused){if(ctx)ctx.suspend().catch(()=>{});}else unlock(false);}
 return {unlock,play,update,pause};
}