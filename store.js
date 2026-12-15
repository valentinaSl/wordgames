// Minimal persistent state (SM-2 word progress, streak, game stats, theme, gallery & wishes)

import { reviewWord } from './srs.js';
import { scheduleCloudSave } from './cloud.js';

const STORAGE_KEY = 'wordgames_state_v3';

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function defaultState() {
  return {
    version: 3,
    muted: false,
    streak: 0,
    lastStudyDate: null,
    theme: 'autumn_lilac',
    wordProgress: {},
    gameStats: {},
    unlockedArt: [],
    wishes: [],
    customWords: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      wordProgress: parsed.wordProgress || {},
      gameStats: parsed.gameStats || {},
      unlockedArt: Array.isArray(parsed.unlockedArt) ? parsed.unlockedArt : [],
      wishes: Array.isArray(parsed.wishes) ? parsed.wishes : [],
      customWords: Array.isArray(parsed.customWords) ? parsed.customWords : []
    };
  } catch (_) {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
  scheduleCloudSave(state);
}

export function touchStudyStreak(state) {
  const today = todayKey();
  if (state.lastStudyDate === today) return;
  if (state.lastStudyDate) {
    const prev = new Date(state.lastStudyDate + 'T00:00:00');
    const curr = new Date(today + 'T00:00:00');
    const diffDays = Math.round((curr - prev) / (24 * 60 * 60 * 1000));
    state.streak = diffDays === 1 ? (state.streak || 0) + 1 : 1;
  } else {
    state.streak = 1;
  }
  state.lastStudyDate = today;
}

export function recordWordOutcome(state, wordId, isCorrect, quality = null) {
  state.wordProgress[wordId] = reviewWord(state.wordProgress[wordId], isCorrect, quality);
  touchStudyStreak(state);
}

export function finishGameSession(state, { gameId, score = 0, bestMetric = null, lowerIsBetter = false }) {
  touchStudyStreak(state);
  const prev = state.gameStats[gameId] || { plays: 0, best: null };
  prev.plays += 1;
  if (bestMetric !== null) {
    if (prev.best === null) prev.best = bestMetric;
    else if (lowerIsBetter ? bestMetric < prev.best : bestMetric > prev.best) prev.best = bestMetric;
  } else if (score > 0 && (prev.best === null || score > prev.best)) {
    prev.best = score;
  }
  state.gameStats[gameId] = prev;
  saveState(state);
}
