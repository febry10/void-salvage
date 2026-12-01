// Starlight Salvage — WebAudio synthesis. One clear job: every sound and
// the music loop are synthesized here; no audio file is ever loaded, so the
// game makes zero network requests. Audio starts only after a user gesture.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let step = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Sound is garnish: never let a synth error break the game.
    }
  }

  function noise(duration, volume, lowpass) {
    if (!ctx || muted) return;
    try {
      const now = ctx.currentTime;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(now);
    } catch {
      // Sound is garnish: never let a synth error break the game.
    }
  }

  // A slow, hopeful bass-and-pad loop in A minor, one bar per tick.
  const bassLine = [55, 0, 55, 65.41, 49, 0, 49, 58.27, 55, 0, 55, 65.41, 82.41, 0, 73.42, 65.41];
  const padChords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 220, 246.94]];

  function startMusic() {
    if (!ensure() || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx) return;
      const bass = bassLine[step % bassLine.length];
      if (bass) tone(bass, 0.42, 'triangle', 0.16);
      if (step % 16 === 0) {
        const chord = padChords[Math.floor(step / 16) % padChords.length];
        for (const f of chord) tone(f, 3.6, 'sine', 0.045);
      }
      if (step % 8 === 4) tone(880, 0.18, 'sine', 0.03, 1320);
      step++;
    }, 260);
  }

  return {
    unlock,
    startMusic,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      const base = 620 + Math.min(combo, 12) * 45;
      tone(base, 0.12, 'sine', 0.22, base * 1.6);
      tone(base * 2, 0.08, 'triangle', 0.08);
    },
    harpoon() {
      tone(320, 0.14, 'square', 0.07, 720);
    },
    hit() {
      noise(0.3, 0.3, 900);
      tone(140, 0.35, 'sawtooth', 0.2, 55);
    },
    explosion() {
      noise(0.55, 0.35, 700);
      tone(90, 0.5, 'sawtooth', 0.18, 38);
    },
    shield() {
      tone(523.25, 0.15, 'sine', 0.18);
      tone(783.99, 0.25, 'sine', 0.15);
    },
    wave() {
      tone(392, 0.12, 'triangle', 0.15);
      tone(523.25, 0.12, 'triangle', 0.15);
      tone(659.25, 0.22, 'triangle', 0.15);
    },
    storm() {
      tone(110, 0.6, 'sawtooth', 0.16, 220);
      noise(0.5, 0.12, 500);
    },
    gameOver() {
      tone(392, 0.25, 'triangle', 0.16, 370);
      tone(311.13, 0.25, 'triangle', 0.16, 294);
      tone(233.08, 0.6, 'triangle', 0.18, 220);
    },
  };
}
