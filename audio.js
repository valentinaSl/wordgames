// Local MP3 pronunciation player + Web Speech API fallback + Web Audio API SFX

let muted = false;
let audioCtx = null;
let currentVoiceAudio = null;

export function setMuted(val) {
  muted = !!val;
}

export function isMuted() {
  return muted;
}

function getCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  } catch (_) {}
}

export const sfx = {
  click() { tone(520, 0.06, 'triangle', 0.05); },
  correct() {
    tone(523.25, 0.11, 'sine', 0.08, 0);
    tone(659.25, 0.14, 'sine', 0.08, 0.08);
  },
  wrong() {
    tone(240, 0.14, 'sawtooth', 0.05, 0);
    tone(190, 0.18, 'sawtooth', 0.05, 0.1);
  },
  coin() {
    tone(880, 0.09, 'sine', 0.08, 0);
    tone(1174.66, 0.16, 'sine', 0.08, 0.07);
  },
  win() {
    tone(523.25, 0.12, 'triangle', 0.09, 0);
    tone(659.25, 0.12, 'triangle', 0.09, 0.1);
    tone(783.99, 0.14, 'triangle', 0.09, 0.2);
    tone(1046.5, 0.28, 'triangle', 0.1, 0.3);
  },
  pop() {
    tone(420, 0.05, 'sine', 0.07, 0);
    tone(180, 0.07, 'triangle', 0.06, 0.03);
  },
  eat() {
    tone(360, 0.08, 'triangle', 0.07, 0);
    tone(440, 0.08, 'triangle', 0.07, 0.1);
    tone(540, 0.12, 'sine', 0.07, 0.2);
  }
};

function speakTTS(text, rate = 0.95) {
  if (!text || !('speechSynthesis' in window)) return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en[-_]US|en[-_]GB/i.test(v.lang) && /Google|Samantha|Karen|Daniel|Natural/i.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);
      window.speechSynthesis.speak(utter);
    } catch (_) {
      resolve(false);
    }
  });
}

// Plays verified local MP3 audio (force=true ignores mute when user explicitly clicks Listen in Audio Blitz)
export function speakWord(wordOrText, rate = 0.95, force = false) {
  if ((muted && !force) || !wordOrText) return Promise.resolve(false);
  const text = typeof wordOrText === 'string' ? wordOrText : wordOrText.en;
  const audioUrl = typeof wordOrText === 'object' ? wordOrText.audio : null;

  if (currentVoiceAudio) {
    try { currentVoiceAudio.pause(); currentVoiceAudio.currentTime = 0; } catch (_) {}
    currentVoiceAudio = null;
  }

  if (audioUrl) {
    return new Promise((resolve) => {
      try {
        const a = new Audio(audioUrl);
        a.preload = 'auto';
        a.volume = 1.0;
        a.playbackRate = rate;
        currentVoiceAudio = a;
        a.onended = () => resolve(true);
        a.onerror = () => speakTTS(text, rate).then(resolve);
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => resolve(true)).catch(() => {
            // Autoplay blocked on first load — don't spam error, user can click Play button
            resolve(false);
          });
        } else {
          resolve(true);
        }
      } catch (_) {
        speakTTS(text, rate).then(resolve);
      }
    });
  }
  return speakTTS(text, rate);
}
