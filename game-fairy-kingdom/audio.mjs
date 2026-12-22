export async function makeAudio(prefs){
 const manifest=await fetch('./assets/audio.json').then(r=>r.json()).catch(()=>({}));
 const buffers=new Map();let ctx,output,musicGain,fxGain,playing,theme,unlocked=false;let paused=false;
 function url(path){return './'+(path.startsWith('assets/')?path:'assets/'+path);}
 async function buffer(path){if(!path||!ctx)return null;if(!buffers.has(path)){const p=fetch(url(path)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>null);buffers.set(path,p);}return buffers.get(path);}
 async function startMusic(){const path=manifest.music?.[theme]??manifest.music?.map??manifest.music?.default;if(!unlocked||!prefs.music||paused||!path)return;const b=await buffer(path);if(!b||!prefs.music||paused||path!==(manifest.music?.[theme]??manifest.music?.map??manifest.music?.default)||playing?.path===path)return;
 const source=ctx.createBufferSource();source.buffer=b;source.loop=true;const gain=ctx.createGain();gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(.77,ctx.currentTime+.38);source.connect(gain).connect(musicGain);source.start();stopMusic();playing={source,gain,path};}
 function stopMusic(){if(!playing)return;const {source,gain}=playing;gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.07);source.stop(ctx.currentTime+.3);playing=null;}
 async function unlock(){if(!unlocked){const AudioContext=window.AudioContext??window.webkitAudioContext;if(!AudioContext)return;ctx=new AudioContext();output=ctx.createDynamicsCompressor();musicGain=ctx.createGain();fxGain=ctx.createGain();musicGain.gain.value=.75;fxGain.gain.value=.77;musicGain.connect(output);fxGain.connect(output);output.connect(ctx.destination);unlocked=true;}
 if(ctx.state!=='running')try{await ctx.resume();}catch{}void startMusic();}
 const recent=new Map();
 async function fx(name){if(!unlocked||!prefs.sound||paused)return;const path=manifest.effects?.[name]??manifest.effects?.[name==='archer'?'arrow':name==='crystal'||name==='sun'?'magic':name];if(!path)return;const now=ctx.currentTime;if((recent.get(name)??-10)+.11>now)return;recent.set(name,now);const b=await buffer(path);if(!b||!prefs.sound||paused)return;const source=ctx.createBufferSource();source.buffer=b;source.connect(fxGain);source.start();}
 function refresh(){if(!prefs.music||paused)stopMusic();else void startMusic();}
 return {unlock,fx,refresh,scene(key){theme=key;refresh();},hold(value){paused=value;refresh();},status(){return {unlocked,running:ctx?.state==='running',track:playing?.path??null,files:Object.keys(manifest.effects??{}).length};}};
}
