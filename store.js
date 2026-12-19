// Persistent state (SM-2 word progress, streak + weekly freeze, favorites, daily challenge, theme, custom words & wishes)

import { reviewWord } from './srs.js';
import { scheduleCloudSave } from './cloud.js';

const STORAGE_KEY = 'wordgames_state_v3';
const DAY_MS = 24 * 60 * 60 * 1000;

export function todayKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dateOffsetKey(daysAgo, now = new Date()) {
  const d = new Date(now instanceof Date ? now.getTime() : now);
  d.setDate(d.getDate() - daysAgo);
  return todayKey(d);
}

// ISO week key (e.g. "2026-W51") so each calendar week (Mon–Sun) grants 1 free streak freeze
export function isoWeekKey(now = new Date()) {
  const d = new Date(now instanceof Date ? now.getTime() : now);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / DAY_MS) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function diffCalendarDays(dateKeyA, dateKeyB) {
  const a = new Date(dateKeyA + 'T00:00:00');
  const b = new Date(dateKeyB + 'T00:00:00');
  return Math.round((b - a) / DAY_MS);
}

export function defaultState() {
  return {
    version: 4,
    muted: false,
    streak: 0,
    bestStreak: 0,
    lastStudyDate: null,
    studyDays: [],
    streakFreezeWeek: null,
    freezeUsedDate: null,
    favoriteGames: [],
    favUpdatedAt: 0,
    dailyChallenge: null,
    theme: 'autumn_lilac',
    wordProgress: {},
    gameStats: {},
    unlockedArt: [],
    wishes: [],
    customWords: [],
    watchedVideos: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    const merged = {
      ...base,
      ...parsed,
      bestStreak: Math.max(parsed.bestStreak || 0, parsed.streak || 0),
      studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : (parsed.lastStudyDate ? [parsed.lastStudyDate] : []),
      favoriteGames: Array.isArray(parsed.favoriteGames) ? parsed.favoriteGames : [],
      favUpdatedAt: parsed.favUpdatedAt || 0,
      dailyChallenge: parsed.dailyChallenge || null,
      wordProgress: parsed.wordProgress || {},
      gameStats: parsed.gameStats || {},
      unlockedArt: Array.isArray(parsed.unlockedArt) ? parsed.unlockedArt : [],
      wishes: Array.isArray(parsed.wishes) ? parsed.wishes : [],
      customWords: Array.isArray(parsed.customWords) ? parsed.customWords : [],
      watchedVideos: Array.isArray(parsed.watchedVideos) ? parsed.watchedVideos : []
    };
    return merged;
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

export function hasWeeklyFreezeAvailable(state, now = new Date()) {
  return state.streakFreezeWeek !== isoWeekKey(now);
}

export function getStreakStatus(state, now = new Date()) {
  const today = todayKey(now);
  const freezeAvail = hasWeeklyFreezeAvailable(state, now);
  if (!state.lastStudyDate || !state.streak) {
    return { activeStreak: 0, studiedToday: false, atRisk: false, canFreezeSave: false, freezeAvailable: freezeAvail };
  }
  const diff = diffCalendarDays(state.lastStudyDate, today);
  if (diff <= 0) {
    return { activeStreak: state.streak, studiedToday: true, atRisk: false, canFreezeSave: false, freezeAvailable: freezeAvail };
  }
  if (diff === 1) {
    return { activeStreak: state.streak, studiedToday: false, atRisk: true, canFreezeSave: false, freezeAvailable: freezeAvail };
  }
  if (diff === 2 && freezeAvail) {
    return { activeStreak: state.streak, studiedToday: false, atRisk: true, canFreezeSave: true, freezeAvailable: freezeAvail };
  }
  return { activeStreak: 0, studiedToday: false, atRisk: false, canFreezeSave: false, freezeAvailable: freezeAvail };
}

export function touchStudyStreak(state, now = new Date()) {
  const today = todayKey(now);
  if (!Array.isArray(state.studyDays)) state.studyDays = [];
  if (!state.studyDays.includes(today)) {
    state.studyDays.push(today);
    state.studyDays = [...new Set(state.studyDays)].sort().slice(-90);
  }
  if (state.lastStudyDate === today) return { changed: false, freezeSaved: false };

  let freezeSaved = false;
  if (state.lastStudyDate) {
    const diffDays = diffCalendarDays(state.lastStudyDate, today);
    if (diffDays === 1) {
      state.streak = (state.streak || 0) + 1;
    } else if (diffDays === 2 && (state.streak || 0) > 0 && hasWeeklyFreezeAvailable(state, now)) {
      // Missed exactly 1 day: auto-apply the 1 free weekly streak freeze!
      state.streakFreezeWeek = isoWeekKey(now);
      state.freezeUsedDate = dateOffsetKey(1, now);
      state.streak = (state.streak || 0) + 1;
      freezeSaved = true;
    } else if (diffDays <= 0) {
      state.streak = Math.max(1, state.streak || 1);
    } else {
      state.streak = 1;
    }
  } else {
    state.streak = 1;
  }

  state.bestStreak = Math.max(state.bestStreak || 0, state.streak || 0);
  state.lastStudyDate = today;
  return { changed: true, freezeSaved };
}

export function toggleFavoriteGame(state, gameId) {
  if (!Array.isArray(state.favoriteGames)) state.favoriteGames = [];
  const idx = state.favoriteGames.indexOf(gameId);
  let added = false;
  if (idx >= 0) {
    state.favoriteGames.splice(idx, 1);
  } else {
    state.favoriteGames.push(gameId);
    added = true;
  }
  state.favUpdatedAt = Date.now();
  saveState(state);
  return added;
}

export function recordWordOutcome(state, wordId, isCorrect, quality = null) {
  state.wordProgress[wordId] = reviewWord(state.wordProgress[wordId], isCorrect, quality);
  return touchStudyStreak(state);
}

export function finishGameSession(state, { gameId, score = 0, bestMetric = null, lowerIsBetter = false }) {
  const streakRes = touchStudyStreak(state);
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
  return streakRes;
}
