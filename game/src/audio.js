// Synthesised sound effects via WebAudio. No audio files, no network:
// every effect is a few oscillators / noise bursts shaped in code.
// Audio starts only after a user gesture (autoplay policy); shot mode
// never creates the context at all.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // Two-note gobble for a jump.
    jump() {
      tone(420, 0.09, 'square', 0.12, 700);
      setTimeout(() => tone(520, 0.08, 'square', 0.1, 800), 70);
    },
    // Bright chirp for collecting corn.
    corn(combo) {
      const base = 660 + Math.min(combo, 8) * 60;
      tone(base, 0.1, 'sine', 0.16, base * 1.5);
    },
    golden() {
      tone(880, 0.12, 'sine', 0.16, 1320);
      setTimeout(() => tone(1174, 0.18, 'sine', 0.14, 1568), 90);
    },
    // Heavy thud + descending buzz for a hit.
    hit() {
      noise(0.18, 0.25, 900);
      tone(160, 0.25, 'sawtooth', 0.2, 60);
    },
    // Oven sizzle: filtered noise swell.
    sizzle() {
      noise(0.5, 0.1, 3200);
    },
    // Farmer's angry shout: low square blip.
    shout() {
      tone(220, 0.15, 'square', 0.14, 110);
    },
    // Stage-change chime.
    stage() {
      tone(523, 0.12, 'triangle', 0.16);
      setTimeout(() => tone(784, 0.16, 'triangle', 0.16), 110);
    },
    // Escape jingle.
    win() {
      [523, 659, 784, 1046].forEach((f, i) =>
        setTimeout(() => tone(f, 0.22, 'triangle', 0.18), i * 130),
      );
    },
    // Caught sting.
    caught() {
      [392, 330, 262, 196].forEach((f, i) =>
        setTimeout(() => tone(f, 0.28, 'sawtooth', 0.12), i * 160),
      );
    },
  };
}
