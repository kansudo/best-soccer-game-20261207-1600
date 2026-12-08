// Every sound is synthesised with WebAudio: no audio files, no network, nothing to load.
// A kick is a filtered thump, a whistle is two sine tones, a cheer is shaped noise.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.25); },
    kick(power = 0.5) {
      tone(150 + power * 60, 0.12, 'sine', 0.5 + power * 0.4);
      noise(0.08, 0.25, 900);
    },
    bounce() { tone(220, 0.06, 'sine', 0.18); },
    tackle() { noise(0.12, 0.3, 500); },
    whistle(times = 1) {
      for (let i = 0; i < times; i++) tone(2350, 0.28, 'sine', 0.22, i * 0.36);
    },
    longWhistle() {
      tone(2350, 0.5, 'sine', 0.22);
      tone(2350, 0.5, 'sine', 0.22, 0.6);
      tone(2350, 0.9, 'sine', 0.22, 1.2);
    },
    cheer(big = false) {
      noise(big ? 2.2 : 1.2, big ? 0.5 : 0.3, 1100);
      if (big) noise(2.2, 0.3, 700, 0.15);
    },
    groan() { noise(0.9, 0.22, 500); },
  };
}
