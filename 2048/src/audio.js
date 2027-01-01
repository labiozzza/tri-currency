import './sfx.js?v=20270101-polished-records-2048';
export function createSounds(enabled){
  let muted=!enabled,paused=false;
  const samples=window.GameSFX.create(['move','merge','spawn','win','over','merge_high','merge_combo','merge_milestone'],{enabled:()=>!muted&&!paused&&!document.hidden,volume:.74});
  return {unlock(){if(!muted&&!paused&&!document.hidden)samples.unlock()},play(cue,offset=0){samples.play(cue,offset)},
    enable(value){muted=!value;if(muted)samples.mute();else samples.unmute()},
    pause(value){paused=value;if(paused)samples.stopAll()},
    visibility(){if(document.hidden)samples.stopAll()}};
}
