/* Original local game effects. No oscillator or remote dependency. */
(function(global){
'use strict';
var instances=[];
function create(names,options){
  options=options||{};var active=[],raw={},decoded={},loading={},ctx=null,master=null,unlockPending=Promise.resolve(false),
  epoch=0,starts={},errors={},last={},volume=options.volume==null?.72:options.volume,loopSource=null,loopGain=null,loopWanted=null,loopPending=false,loopEpoch=0;
  function enabled(){try{return !options.enabled||options.enabled()}catch(_){return false}}
  var allowed={};names.forEach(function(name){allowed[name]=true});
  function fetchRaw(name){
    if(!raw[name])raw[name]=fetch('./assets/audio/'+name+'.wav',{cache:'force-cache'}).then(function(r){if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).catch(function(err){delete raw[name];errors[name]=String(err);return null});
    return raw[name]
  }
  function decode(name){
    if(decoded[name])return Promise.resolve(decoded[name]);
    if(loading[name])return loading[name];
    if(!ctx)return Promise.resolve(null);
    loading[name]=fetchRaw(name).then(function(bytes){
      if(!bytes)return null;
      return new Promise(function(resolve){var done=false;function ok(v){if(done)return;done=true;resolve(v)}function bad(e){if(done)return;done=true;errors[name]=String(e);resolve(null)}
        try{var result=ctx.decodeAudioData(bytes.slice(0),ok,bad);if(result&&result.then)result.then(ok,bad)}catch(e){bad(e)}
      })
    }).then(function(buffer){delete loading[name];if(buffer){decoded[name]=buffer;delete errors[name]}return buffer});
    return loading[name]
  }
  function unlock(){
    if(!enabled())return Promise.resolve(false);
    if(!ctx){try{var C=global.AudioContext||global.webkitAudioContext;if(!C)return Promise.resolve(false);ctx=new C();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination)}catch(e){errors.context=String(e);return Promise.resolve(false)}}
    // Call resume synchronously inside the pointer/click/key gesture. Decode may
    // happen asynchronously, but the AudioContext is already unlocked.
    var pending=ctx.state==='suspended'||ctx.state==='interrupted'?ctx.resume():Promise.resolve();
    names.forEach(decode);
    unlockPending=Promise.resolve(pending).then(function(){return ctx.state==='running'}).catch(function(e){errors.context=String(e);return false});return unlockPending
  }
  function stopAll(){epoch++;stopLoop();active.slice().forEach(function(a){try{a.stop()}catch(_){}});active=[]}
  function play(name,offset){
    if(!enabled()||!allowed[name]||!ctx)return;
    var st=Date.now(),e=epoch,gap=name==='sand'?105:(name==='coin'||name==='star')?50:90;
    if(st-(last[name]||0)<gap)return;last[name]=st;
    function emit(buffer){
      if(!buffer||e!==epoch||!enabled()||ctx.state!=='running'||Date.now()-st>1500)return;
      while(active.length>=5){var old=active.shift();try{old.stop()}catch(_){}}
      try{
        var source=ctx.createBufferSource();source.buffer=buffer;source.connect(master);
        source.onended=function(){active=active.filter(function(x){return x!==source});try{source.disconnect()}catch(_){}};
        source.start(ctx.currentTime+Math.max(0,Number(offset)||0));active.push(source);starts[name]=(starts[name]||0)+1
      }catch(err){errors[name]=String(err)}
    }
    if(decoded[name]&&ctx.state==='running'){emit(decoded[name]);return}
    decode(name).then(function(buffer){
      // A genuine gesture can still be completing resume while decoding.
      if(ctx.state==='running')emit(buffer);
      else unlockPending.then(function(ok){if(ok)emit(buffer)}).catch(function(){})
    }).catch(function(){})
  }
  function stopLoop(){
   loopEpoch++;loopWanted=null;loopPending=false;
   if(loopSource){var old=loopSource,g=loopGain;loopSource=null;loopGain=null;try{if(g&&ctx){var t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.009);old.stop(t+.010)}else old.stop()}catch(_){}}
  }
  function loop(name,value){
    if(!value||!enabled()){if(loopWanted!==null||loopSource)stopLoop();return}
    if(!allowed[name]||!ctx||ctx.state!=='running')return;
    if(loopWanted!==name){stopLoop();loopWanted=name}
    if(loopPending||loopSource)return;loopPending=true;var mark=loopEpoch;
    decode(name).then(function(b){
      if(mark!==loopEpoch)return;
      loopPending=false;if(!b||!enabled()||loopWanted!==name||ctx.state!=='running')return;
      try{var source=ctx.createBufferSource(),g=ctx.createGain();source.buffer=b;source.loop=true;
        source.loopStart=0;source.loopEnd=b.duration;g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(.30,ctx.currentTime+.009);source.connect(g).connect(master);
        source.onended=function(){try{source.disconnect();g.disconnect()}catch(_){}if(loopSource===source)loopSource=null};
        source.start();loopSource=source;loopGain=g;starts[name]=(starts[name]||0)+1
      }catch(err){errors[name]=String(err)}
    });
  }
  function mute(){stopAll();if(master)master.gain.value=0}
  function unmute(){if(master)master.gain.value=volume;return unlock()}
  // Fetch only same-origin static files before first interaction. SW install
  // separately stores every clip for cold offline launches.
  names.forEach(fetchRaw);
  var api={unlock:unlock,play:play,loop:loop,mute:mute,unmute:unmute,stopAll:stopAll,status:function(){
    return {state:ctx?ctx.state:'not-created',decoded:Object.keys(decoded),starts:Object.assign({},starts),errors:Object.assign({},errors),active:active.length+(loopSource?1:0),loop:loopSource?loopWanted:null,enabled:enabled(),vol:master?master.gain.value:volume}
  }};
  instances.push(api);return api
}
global.GameSFX={create:create,diagnostics:function(){return instances.map(function(i){return i.status()})}};
})(window);
