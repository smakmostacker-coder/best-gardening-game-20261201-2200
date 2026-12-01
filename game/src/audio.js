// SUNNYPATCH — audio.js
// One job: every sound the game makes, synthesised with WebAudio.
// No audio files, no network: short oscillator blips and filtered noise.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // A single tone: frequency slides from f0 to f1 over `dur` seconds.
  function tone(f0, f1, dur, type, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // A burst of filtered noise, for water splashes and rustles.
  function noise(dur, freq, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },

    plant() { tone(320, 180, 0.12, 'triangle', 0.18); noise(0.08, 900, 0.08); },
    water() { noise(0.35, 1600, 0.16); tone(700, 420, 0.3, 'sine', 0.06); },
    harvest() {
      tone(523, 523, 0.09, 'triangle', 0.16);
      tone(659, 659, 0.09, 'triangle', 0.16, 0.08);
      tone(784, 784, 0.14, 'triangle', 0.18, 0.16);
    },
    coin() { tone(988, 988, 0.07, 'square', 0.07); tone(1319, 1319, 0.12, 'square', 0.07, 0.06); },
    buy() { tone(440, 660, 0.1, 'triangle', 0.14); },
    error() { tone(160, 110, 0.18, 'sawtooth', 0.1); },
    pest() { tone(220, 90, 0.25, 'sawtooth', 0.09); noise(0.15, 500, 0.08); },
    shoo() { noise(0.12, 2400, 0.12); tone(500, 900, 0.1, 'sine', 0.08); },
    dawn() {
      tone(392, 392, 0.12, 'triangle', 0.12);
      tone(523, 523, 0.12, 'triangle', 0.12, 0.11);
      tone(659, 659, 0.2, 'triangle', 0.13, 0.22);
    },
    rain() { noise(0.6, 1200, 0.1); },
    season() {
      tone(523, 523, 0.12, 'triangle', 0.14);
      tone(659, 659, 0.12, 'triangle', 0.14, 0.12);
      tone(784, 784, 0.12, 'triangle', 0.14, 0.24);
      tone(1047, 1047, 0.22, 'triangle', 0.15, 0.36);
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.15, i * 0.13));
    },
    lose() { tone(392, 392, 0.2, 'triangle', 0.12); tone(330, 330, 0.2, 'triangle', 0.12, 0.2); tone(262, 220, 0.4, 'triangle', 0.12, 0.4); },
  };
}
