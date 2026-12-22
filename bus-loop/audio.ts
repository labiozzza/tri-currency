let ctx:AudioContext|undefined,noise:AudioBuffer|undefined,motor:{a:OscillatorNode,b:OscillatorNode,g:GainNode}|undefined;
export let enabled=false;
export type Cue='start'|'steps'|'door'|'brake'|'impact'|'blocked'|'victory';
function audio(){
 if(!enabled)return;
 try{
  ctx??=new AudioContext();
  if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  return ctx;
 }catch{return}
}
export function setAudio(value:boolean){enabled=value;if(!value)setMotor(false)}
export function unlock(){const a=audio();if(a?.state==='suspended')void a.resume().catch(()=>{})}
function tone(a:AudioContext,t:number,f:number,to:number,dur:number,vol:number,type:OscillatorType='sine'){
 const o=a.createOscillator(),g=a.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.018,dur*.24));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.03);
}
function hiss(a:AudioContext,t:number,dur:number,v:number,frequency:number){
 if(!noise)return;const n=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain();
 n.buffer=noise;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.65;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 n.connect(filter).connect(g).connect(a.destination);n.start(t);n.stop(t+dur+.02);
}
export function cue(key:Cue){
 const a=audio();if(!a||a.state!=='running')return;
 const t=a.currentTime;
 if(key==='start'){hiss(a,t,.17,.12,460);tone(a,t,42,92,.32,.14,'triangle');tone(a,t+.06,53,113,.28,.06,'sawtooth')}
 else if(key==='steps'){for(let i=0;i<3;i++){hiss(a,t+i*.045,.042,.044,820+i*120);tone(a,t+i*.045,160,76,.044,.018)}}
 else if(key==='door'){hiss(a,t,.14,.053,1200);tone(a,t+.07,520,610,.094,.026);tone(a,t+.16,234,132,.08,.027)}
 else if(key==='brake'){hiss(a,t,.23,.092,1850);tone(a,t,89,39,.24,.05,'triangle')}
 else if(key==='impact'){hiss(a,t,.095,.21,540);tone(a,t,119,47,.17,.20,'triangle');tone(a,t+.011,355,175,.10,.053,'square')}
 else if(key==='blocked'){tone(a,t,207,146,.13,.042,'triangle');tone(a,t+.1,171,121,.11,.027)}
 else{[440,554,659,880].forEach((f,i)=>tone(a,t+.105*i,f,f,.34,.052,'triangle'))}
}
export function setMotor(on:boolean){
 const a=on?audio():ctx;
 if(!a)return;
 if(on&&a.state==='running'&&!motor){const g=a.createGain(),f=a.createBiquadFilter(),x=a.createOscillator(),y=a.createOscillator(),t=a.currentTime;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.025,t+.18);f.type='lowpass';f.frequency.value=190;
 x.type='triangle';x.frequency.value=57;y.type='sawtooth';y.frequency.value=64;x.connect(f);y.connect(f);f.connect(g).connect(a.destination);
 x.start();y.start();motor={a:x,b:y,g};
 }else if(!on&&motor){const m=motor;motor=undefined;const t=a.currentTime;m.g.gain.cancelScheduledValues(t);m.g.gain.setTargetAtTime(.0001,t,.035);m.a.stop(t+.15);m.b.stop(t+.15)}
}
