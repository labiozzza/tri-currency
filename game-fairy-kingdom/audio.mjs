
export async function makeAudio(prefs){
 const manifest=await fetch('./assets/audio.json').then(r=>r.json()).catch(()=>({}));
 const buffers=new Map(),decoded=new Set(),recent=new Map(),voices=new Set(),history=[];
 const pausedUI=new Set(['select','menu','close','deploy','skill','levelup','upgrade','sell','pause','resume','clear','survival','wave','victory','defeat','build','spawn','hero-move','hero-withdraw','unlock','story','enlist']);
 const aliases={archer:'arrow',crystal:'magic',sun:'magic','archer-recruit':'arrow'};
 const gains={select:.90,menu:.87,close:.84,clear:.86,pause:.92,resume:.87,deploy:.82,build:.84,spawn:.66,upgrade:.76,sell:.81,skill:.75,levelup:.75,swing:.62,guard:.68,hound:.65,wisp:.60,hit:.60,damage:.72,arrow:.83,magic:.80,wave:.70,survival:.70,victory:.73,defeat:.70,heal:.65,monk:.72,'hero-move':.84,'hero-withdraw':.81,unlock:.75,story:.79,enlist:.75,'kisa-star':.70,'ultimate-warden':.74,'ultimate-ranger':.70,'ultimate-mystic':.72,'ultimate-kisa':.73};
 const delays={arrow:.085,magic:.10,guard:.105,hound:.105,wisp:.13,swing:.10,hit:.095,damage:.10,select:.055,menu:.10,close:.10,build:.10,spawn:.13,wave:.35,survival:.40,victory:.7,defeat:.7,levelup:.45,heal:.15,monk:.11,'hero-move':.10,'hero-withdraw':.15,unlock:.35,story:.12,enlist:.4,'kisa-star':.14,'ultimate-warden':.40,'ultimate-ranger':.35,'ultimate-mystic':.45,'ultimate-kisa':.48};
 let ctx,output,musicGain,fxGain,playing,theme='map',unlocked=false,paused=false,musicRequest=0;
 function url(path){return './'+(path.startsWith('assets/')?path:'assets/'+path);}
 async function buffer(path){
  if(!path||!ctx)return null;
  if(!buffers.has(path)){
   const p=fetch(url(path)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()})
   .then(b=>ctx.decodeAudioData(b)).then(b=>{decoded.add(path);return b;}).catch(()=>{buffers.delete(path);return null;});
   buffers.set(path,p);
  }
  return buffers.get(path);
 }
 function themePath(){return manifest.music?.[theme]??manifest.music?.map??manifest.music?.default;}
 function stopMusic(){
  if(!playing)return;const {source,gain}=playing;playing=null;
  try{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.065);source.stop(ctx.currentTime+.27);}catch{}
 }
 async function startMusic(){
  const request=++musicRequest,path=themePath();
  if(!unlocked||!prefs.music||paused||!path||playing?.path===path)return;
  const b=await buffer(path);
  if(!b||request!==musicRequest||!prefs.music||paused||path!==themePath()||playing?.path===path)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=b;source.loop=true;gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(.82,ctx.currentTime+.34);
  source.connect(gain).connect(musicGain);source.start();stopMusic();playing={source,gain,path};
 }
 function syncGain(){
  if(!ctx)return;
  const now=ctx.currentTime;musicGain.gain.cancelScheduledValues(now);musicGain.gain.setTargetAtTime(.55*(prefs.musicVolume??1),now,.05);
  fxGain.gain.cancelScheduledValues(now);fxGain.gain.setTargetAtTime(prefs.sound?.valueOf()? .86*(prefs.soundVolume??1):0,now,.018);
 }
 async function unlock(){
  if(!unlocked){const AudioContext=window.AudioContext??window.webkitAudioContext;if(!AudioContext)return;
   ctx=new AudioContext();output=ctx.createDynamicsCompressor();
   output.threshold.value=-17;output.knee.value=20;output.ratio.value=3;output.attack.value=.006;output.release.value=.17;
   musicGain=ctx.createGain();fxGain=ctx.createGain();musicGain.gain.value=.55;fxGain.gain.value=prefs.sound?.valueOf()? .86:0;
   musicGain.connect(output);fxGain.connect(output);output.connect(ctx.destination);unlocked=true;
   // Small local one-shot files are decoded in advance, never synthesized at runtime.
   void Promise.all(Object.values(manifest.effects??{}).map(buffer));
  }
  if(ctx.state!=='running')try{await ctx.resume();}catch{}
  syncGain();void startMusic();
 }
 function stopVoice(v){if(!voices.has(v))return;try{v.gain.gain.cancelScheduledValues(ctx.currentTime);v.gain.gain.setTargetAtTime(0,ctx.currentTime,.012);v.source.stop(ctx.currentTime+.055);}catch{}}
 function stopCombat(){for(const v of voices)if(!pausedUI.has(v.name))stopVoice(v);}
 async function fx(name){
  const original=name;name=aliases[name]??name;
  if(!unlocked||!prefs.sound||(paused&&!pausedUI.has(name)))return;
  const path=manifest.effects?.[name];if(!path)return;
  const now=ctx.currentTime,delay=delays[name]??.10;
  if((recent.get(name)??-10)+delay>now)return;
  recent.set(name,now);const b=await buffer(path);
  if(!b||!prefs.sound||(paused&&!pausedUI.has(name))||ctx.state!=='running')return;
  // Preserve prompt interface cues even during a busy battle. Combat voices
  // are limited so simultaneous projectiles never drown UI or clip the mix.
  if(voices.size>=18){const old=[...voices].find(v=>!pausedUI.has(v.name));if(old)stopVoice(old);else if(!pausedUI.has(name))return;}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;
  gain.gain.value=gains[name]??.72;source.connect(gain).connect(fxGain);
  const v={source,gain,name};voices.add(v);source.onended=()=>{voices.delete(v);try{source.disconnect();gain.disconnect();}catch{}};
  source.start();history.push({name,requested:original,at:ctx.currentTime,duration:b.duration,channels:b.numberOfChannels,path});if(history.length>48)history.shift();
 }
 function refresh(){syncGain();if(!prefs.music||paused){++musicRequest;stopMusic();}else void startMusic();if(!prefs.sound)for(const v of voices)stopVoice(v);}
 return {unlock,fx,refresh,scene(key){theme=key;refresh();},hold(value){paused=Boolean(value);if(paused)stopCombat();refresh();},status(){return {unlocked,running:ctx?.state==='running',track:playing?.path??null,files:Object.keys(manifest.effects??{}).length,decoded:decoded.size,activeVoices:voices.size,held:paused,history:history.slice()};}};
}
