// Ember Nova — sound. One clear job: every beep, boom and tune, synthesized
// live with WebAudio. No audio files, no network, nothing to download.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, low) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  // A slow ember bass pulse: two notes alternating, quiet, every 0.42s.
  const bassLine = [110, 110, 130.8, 98];
  function startMusic() {
    if (musicTimer || !ensure()) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx) return;
      const n = bassLine[step % bassLine.length];
      step++;
      tone(n, 0.4, 'triangle', 0.05);
      if (step % 8 === 0) tone(n * 2, 0.3, 'sine', 0.03);
    }, 420);
  }

  return {
    unlock() { ensure(); startMusic(); },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(880, 0.09, 'square', 0.05, 440); },
    boom() { noise(0.25, 0.22, 900); tone(160, 0.25, 'sawtooth', 0.08, 40); },
    pickup() { tone(660, 0.08, 'sine', 0.09); tone(990, 0.12, 'sine', 0.09); },
    hurt() { tone(220, 0.3, 'sawtooth', 0.14, 55); noise(0.2, 0.15, 500); },
    waveHorn() { tone(392, 0.18, 'triangle', 0.1); tone(523, 0.28, 'triangle', 0.1); },
    overdrive() { tone(523, 0.1, 'square', 0.08); tone(784, 0.14, 'square', 0.08); tone(1046, 0.2, 'square', 0.08); },
    gameOver() {
      [392, 311, 262, 196].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 220);
      });
    },
  };
}
