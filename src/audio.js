export function createAudioEngine(options = {}) {
  const defaultCtxClass =
    typeof globalThis !== 'undefined'
      ? globalThis.AudioContext || globalThis.webkitAudioContext || null
      : null;
  const AudioContextClass =
    'AudioContextClass' in options ? options.AudioContextClass : defaultCtxClass;

  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (muted || !AudioContextClass) return null;
    try {
      if (!ctx) {
        ctx = new AudioContextClass();
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function getNoiseBuffer(audioCtx) {
    if (noiseBuffer) return noiseBuffer;
    const sampleRate = audioCtx.sampleRate || 44100;
    const length = Math.floor(sampleRate * 0.4);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
  }

  function playTone(audioCtx, { type = 'sine', freqStart, freqEnd, duration, gain = 0.14, delay = 0 }) {
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(audioCtx, { filterFreq = 1200, q = 1.2, duration = 0.2, gain = 0.12, delay = 0 }) {
    const now = audioCtx.currentTime + delay;
    const src = audioCtx.createBufferSource();
    src.buffer = getNoiseBuffer(audioCtx);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);
    const amp = audioCtx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(audioCtx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playEffect(effectName) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    try {
      switch (effectName) {
        case 'smoke':
          playNoise(audioCtx, { filterFreq: 900, q: 0.9, duration: 0.24, gain: 0.11 });
          playTone(audioCtx, { type: 'sawtooth', freqStart: 190, freqEnd: 110, duration: 0.14, gain: 0.08, delay: 0.18 });
          playTone(audioCtx, { type: 'sawtooth', freqStart: 170, freqEnd: 95, duration: 0.14, gain: 0.07, delay: 0.34 });
          break;
        case 'vapor':
          playNoise(audioCtx, { filterFreq: 2400, q: 1.5, duration: 0.26, gain: 0.08 });
          break;
        case 'gulp':
          playTone(audioCtx, { type: 'sine', freqStart: 220, freqEnd: 520, duration: 0.11, gain: 0.14 });
          playTone(audioCtx, { type: 'sine', freqStart: 260, freqEnd: 580, duration: 0.11, gain: 0.12, delay: 0.12 });
          break;
        case 'shot':
          playTone(audioCtx, { type: 'triangle', freqStart: 1200, freqEnd: 900, duration: 0.08, gain: 0.1 });
          playTone(audioCtx, { type: 'sawtooth', freqStart: 160, freqEnd: 70, duration: 0.22, gain: 0.14, delay: 0.08 });
          break;
        case 'crunch':
          playNoise(audioCtx, { filterFreq: 1600, q: 0.7, duration: 0.08, gain: 0.14 });
          playNoise(audioCtx, { filterFreq: 1300, q: 0.7, duration: 0.09, gain: 0.13, delay: 0.1 });
          break;
        case 'fizz':
          playNoise(audioCtx, { filterFreq: 4200, q: 1.1, duration: 0.18, gain: 0.09 });
          playTone(audioCtx, { type: 'square', freqStart: 520, freqEnd: 780, duration: 0.12, gain: 0.06, delay: 0.08 });
          break;
        case 'slump':
          playTone(audioCtx, { type: 'triangle', freqStart: 240, freqEnd: 115, duration: 0.3, gain: 0.12 });
          break;
        case 'yawn':
          playTone(audioCtx, { type: 'sine', freqStart: 340, freqEnd: 150, duration: 0.42, gain: 0.11 });
          break;
        case 'heal':
          playTone(audioCtx, { type: 'sine', freqStart: 440, freqEnd: 440, duration: 0.14, gain: 0.1 });
          playTone(audioCtx, { type: 'sine', freqStart: 554.37, freqEnd: 554.37, duration: 0.15, gain: 0.1, delay: 0.09 });
          playTone(audioCtx, { type: 'sine', freqStart: 659.25, freqEnd: 659.25, duration: 0.22, gain: 0.1, delay: 0.18 });
          break;
        default:
          playTone(audioCtx, { type: 'sine', freqStart: 300, freqEnd: 200, duration: 0.15, gain: 0.08 });
      }
    } catch {
      // Never block gameplay on audio synthesis error
    }
  }

  function playCollapse() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    try {
      playTone(audioCtx, { type: 'sine', freqStart: 880, freqEnd: 880, duration: 0.9, gain: 0.12 });
      playTone(audioCtx, { type: 'sawtooth', freqStart: 120, freqEnd: 55, duration: 0.45, gain: 0.1 });
    } catch {
      // No-op
    }
  }

  function playVictory() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playTone(audioCtx, {
          type: 'triangle',
          freqStart: freq,
          freqEnd: freq,
          duration: 0.28,
          gain: 0.11,
          delay: idx * 0.1,
        });
      });
    } catch {
      // No-op
    }
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(val) {
      muted = Boolean(val);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playEffect,
    playCollapse,
    playVictory,
  };
}
