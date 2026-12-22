// Synthesized tones are created only after a user gesture enables sound.
const cues = {
  move: [[330, .045, 0]],
  merge: [[440, .07, 0], [660, .09, .055]],
  spawn: [[580, .035, 0]],
  win: [[523, .12, 0], [659, .12, .10], [784, .2, .20]],
  over: [[330, .13, 0], [247, .2, .12]]
};

export function createSounds(enabled) {
  let context, muted = !enabled, paused = false;
  const voices = new Set();
  function stop() {
    for (const voice of voices) { try { voice.stop(); } catch {} }
    voices.clear();
  }
  function unlock() {
    if (muted || paused || document.hidden) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ||= new Audio();
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch {}
  }
  function play(cue, offset = 0) {
    if (muted || paused || document.hidden || context?.state !== 'running') return;
    for (const [hz, duration, delay] of cues[cue] || []) {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const start = context.currentTime + offset + delay;
      oscillator.type = cue === 'over' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(hz, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.045, start + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(gain).connect(context.destination);
      voices.add(oscillator);
      oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start); oscillator.stop(start + duration + .01);
    }
  }
  return {
    unlock, play,
    enable(value) { muted = !value; if (muted) stop(); else unlock(); },
    pause(value) { paused = value; if (paused) stop(); },
    visibility() { if (document.hidden) stop(); }
  };
}
