// Fast, reliable pronunciation player (Local MP3 + Google Dictionary/TTS + preloading + iOS unlock + Web Speech fallback) + Web Audio SFX

let muted = false;
let audioCtx = null;
let voiceEl = null;
let audioUnlocked = false;
let playSeq = 0;
let cachedVoices = [];
let ttsResumeTimer = null;

const failedUrls = new Set();
const preloadedUrls = new Set();
const warmPool = new Map(); // url -> HTMLAudioElement (max 28)

// 1-sample silent WAV for iOS Safari HTMLAudioElement unlock
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length) cachedVoices = list;
  } catch (_) {}
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  } catch (_) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
}

function getVoiceEl() {
  if (!voiceEl && typeof Audio !== 'undefined') {
    voiceEl = new Audio();
    voiceEl.preload = 'auto';
    try { voiceEl.referrerPolicy = 'no-referrer'; } catch (_) {}
  }
  return voiceEl;
}

export function unlockAudio() {
  getCtx();
  loadVoices();
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    const el = getVoiceEl();
    if (el && !el.src) {
      el.muted = true;
      el.src = SILENT_WAV;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          el.pause();
          el.muted = false;
        }).catch(() => {
          el.muted = false;
          audioUnlocked = false;
        });
      } else {
        el.muted = false;
      }
    }
  } catch (_) {
    audioUnlocked = false;
  }
}

if (typeof window !== 'undefined') {
  const onFirstGesture = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('touchstart', onFirstGesture, true);
    window.removeEventListener('click', onFirstGesture, true);
  };
  window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
  window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
}

export function setMuted(val) {
  muted = !!val;
}

export function isMuted() {
  return muted;
}

function getCtx() {
  if (!audioCtx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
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
  },
  splash() {
    tone(580, 0.07, 'sine', 0.06, 0);
    tone(740, 0.08, 'sine', 0.06, 0.06);
    tone(920, 0.1, 'triangle', 0.06, 0.12);
  },
  petHappy() {
    tone(587.33, 0.09, 'sine', 0.07, 0);
    tone(783.99, 0.11, 'sine', 0.08, 0.08);
    tone(1046.5, 0.16, 'triangle', 0.08, 0.16);
  },
  chestOpen() {
    tone(440, 0.1, 'triangle', 0.08, 0);
    tone(554.37, 0.1, 'triangle', 0.08, 0.09);
    tone(659.25, 0.12, 'triangle', 0.09, 0.18);
    tone(880, 0.28, 'sine', 0.1, 0.28);
  }
};

function stopAllSpeech() {
  if (ttsResumeTimer) {
    clearTimeout(ttsResumeTimer);
    ttsResumeTimer = null;
  }
  if (voiceEl) {
    try {
      voiceEl.onplaying = null;
      voiceEl.onended = null;
      voiceEl.onerror = null;
      voiceEl.pause();
    } catch (_) {}
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }
}

function getPreferredEnglishVoice() {
  if (!cachedVoices.length) loadVoices();
  return (
    cachedVoices.find((v) => /en[-_]US/i.test(v.lang) && /Samantha|Siri|Google US English|Aria|Jenny|Natural/i.test(v.name)) ||
    cachedVoices.find((v) => /en[-_]US|en[-_]GB/i.test(v.lang) && /Google|Samantha|Karen|Daniel|Natural|Enhanced/i.test(v.name)) ||
    cachedVoices.find((v) => /en[-_]US/i.test(v.lang)) ||
    cachedVoices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

function speakTTS(text, rate = 0.95, seq = playSeq) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      const synth = window.speechSynthesis;
      const wasBusy = synth.speaking || synth.pending;
      if (wasBusy) synth.cancel();

      const startSpeak = () => {
        if (seq !== playSeq) { resolve(false); return; }
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = Math.max(0.6, Math.min(1.3, rate));
        const preferred = getPreferredEnglishVoice();
        if (preferred) utter.voice = preferred;
        let settled = false;
        const done = (ok) => {
          if (!settled) { settled = true; resolve(ok); }
        };
        const guard = setTimeout(() => done(true), 2200);
        utter.onstart = () => { clearTimeout(guard); done(true); };
        utter.onend = () => { clearTimeout(guard); done(true); };
        utter.onerror = () => { clearTimeout(guard); done(false); };
        try { synth.resume(); } catch (_) {}
        synth.speak(utter);
      };

      // Chrome/Safari bug: calling speak() synchronously right after cancel() can silently drop the utterance
      if (wasBusy) {
        ttsResumeTimer = setTimeout(startSpeak, 45);
      } else {
        startSpeak();
      }
    } catch (_) {
      resolve(false);
    }
  });
}

function isLocalUrl(url) {
  return typeof url === 'string' && (url.startsWith('./') || url.startsWith('/') || (!url.startsWith('http://') && !url.startsWith('https://')));
}

function buildWordAudioCandidates(wordOrText) {
  const rawText = typeof wordOrText === 'string' ? wordOrText : (wordOrText?.en || '');
  const audioUrl = typeof wordOrText === 'object' ? wordOrText?.audio : null;
  const clean = String(rawText).trim();
  const bare = clean.replace(/^to\s+/i, '').trim().toLowerCase();
  const candidates = [];

  // 1. Verified local MP3 in app bundle (instant!)
  if (audioUrl && isLocalUrl(audioUrl) && !failedUrls.has(audioUrl)) {
    candidates.push({ url: audioUrl, timeout: 1500 });
  }

  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (online && clean) {
    // 2. Fast Google Dictionary studio US MP3 for single English words (~150–300ms, 8KB, zero 404s)
    if (/^[a-z]+$/.test(bare)) {
      const gDict = `https://ssl.gstatic.com/dictionary/static/sounds/20200429/${encodeURIComponent(bare)}--_us_1.mp3`;
      if (!failedUrls.has(gDict)) candidates.push({ url: gDict, timeout: 950 });
    }

    // 3. Custom external audio URL ONLY if it's NOT broken dictionaryapi.dev (which 404s with 1.1s latency)
    if (audioUrl && !isLocalUrl(audioUrl) && !/api\.dictionaryapi\.dev/i.test(audioUrl) && !failedUrls.has(audioUrl)) {
      candidates.push({ url: audioUrl, timeout: 1100 });
    }
  }

  return { clean, candidates };
}

function playAudioUrl(url, rate, timeoutMs, seq) {
  return new Promise((resolve) => {
    if (seq !== playSeq) { resolve(false); return; }
    try {
      const el = getVoiceEl();
      if (!el) { resolve(false); return; }

      let settled = false;
      let timer = null;

      const cleanup = () => {
        if (timer) { clearTimeout(timer); timer = null; }
        el.onplaying = null;
        el.onended = null;
        el.onerror = null;
      };

      const done = (ok, markFailed = false) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (!ok && markFailed) failedUrls.add(url);
        resolve(ok);
      };

      timer = setTimeout(() => {
        if (!settled) {
          try { el.pause(); } catch (_) {}
          done(false, false);
        }
      }, timeoutMs);

      el.onplaying = () => {
        if (seq !== playSeq) {
          try { el.pause(); } catch (_) {}
          done(false, false);
          return;
        }
        done(true, false);
      };
      el.onended = () => done(true, false);
      el.onerror = () => done(false, true);

      el.muted = false;
      el.volume = 1.0;
      if (el.src !== url) {
        el.src = url;
      } else {
        try { el.currentTime = 0; } catch (_) {}
      }
      el.playbackRate = Math.max(0.6, Math.min(1.4, rate));

      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.catch(() => {
          // Play rejected (autoplay lock or corrupt stream): do not hang
          done(false, false);
        });
      }
    } catch (_) {
      resolve(false);
    }
  });
}

// Silently warm up browser cache for active game/dictionary words so taps play in ~0ms!
export function preloadWordsAudio(words = []) {
  if (!Array.isArray(words) || !words.length) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const slice = words.slice(0, 14);
  for (const w of slice) {
    const { candidates } = buildWordAudioCandidates(w);
    const first = candidates[0];
    if (!first || preloadedUrls.has(first.url) || failedUrls.has(first.url)) continue;
    preloadedUrls.add(first.url);
    try {
      const a = new Audio();
      try { a.referrerPolicy = 'no-referrer'; } catch (_) {}
      a.preload = 'auto';
      a.src = first.url;
      a.onerror = () => {
        failedUrls.add(first.url);
        warmPool.delete(first.url);
      };
      warmPool.set(first.url, a);
      if (warmPool.size > 28) {
        const oldestKey = warmPool.keys().next().value;
        warmPool.delete(oldestKey);
      }
    } catch (_) {}
  }
}

// Plays instant cached/local/Google pronunciation with strict timeout + reliable Web Speech fallback
export async function speakWord(wordOrText, rate = 0.95, force = false) {
  if ((muted && !force) || !wordOrText) return false;
  unlockAudio();

  const seq = ++playSeq;
  stopAllSpeech();

  const { clean, candidates } = buildWordAudioCandidates(wordOrText);
  if (!clean) return false;

  for (const cand of candidates) {
    if (seq !== playSeq) return false;
    const ok = await playAudioUrl(cand.url, rate, cand.timeout, seq);
    if (ok) return true;
  }

  if (seq !== playSeq) return false;
  return speakTTS(clean, rate, seq);
}

// Speaks a full English example sentence (instant native Web Speech API — 0ms latency, zero 404s)
export async function speakSentence(sentence, rate = 0.92, force = false) {
  if ((muted && !force) || !sentence) return false;
  unlockAudio();

  const clean = String(sentence).trim();
  if (!clean) return false;

  const seq = ++playSeq;
  stopAllSpeech();

  return speakTTS(clean, rate, seq);
}
