// Persistent state (SM-2 word progress, streak + weekly freeze, favorites, daily challenge, theme, custom words, wishes & Pet World)

import { reviewWord } from './srs.js';
import { scheduleCloudSave } from './cloud.js';

const STORAGE_KEY = 'wordgames_state_v3';
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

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

export function defaultPetWorld() {
  return {
    coins: 120,
    totalEarned: 120,
    activePetId: 'chihuahua',
    petNames: { chihuahua: 'Мой чихуахуа' },
    unlockedPets: ['chihuahua'],
    stats: {
      hunger: 76,
      thirst: 74,
      happy: 80,
      clean: 82,
      xp: 0,
      level: 1,
      lastTick: Date.now()
    },
    ownedOutfits: ['none'],
    equippedOutfits: { chihuahua: 'none' },
    ownedToys: ['ball'],
    activeToy: 'ball',
    room: 'bedroom',
    ownedRooms: ['bedroom', 'park'],
    chestsOpened: 0,
    freeChests: 1,
    pityCounter: 0,
    careCount: 0,
    retroGranted: false,
    updatedAt: 0
  };
}

export function ensurePetWorld(state) {
  const base = defaultPetWorld();
  if (!state.petWorld || typeof state.petWorld !== 'object') {
    state.petWorld = base;
  }
  const pw = state.petWorld;
  if (typeof pw.coins !== 'number' || Number.isNaN(pw.coins)) pw.coins = base.coins;
  if (typeof pw.totalEarned !== 'number' || Number.isNaN(pw.totalEarned)) pw.totalEarned = Math.max(base.totalEarned, pw.coins);
  if (!pw.activePetId) pw.activePetId = 'chihuahua';
  if (!pw.petNames || typeof pw.petNames !== 'object') pw.petNames = { ...base.petNames };
  if (!pw.petNames.chihuahua) pw.petNames.chihuahua = base.petNames.chihuahua;
  pw.unlockedPets = [...new Set(['chihuahua', ...(Array.isArray(pw.unlockedPets) ? pw.unlockedPets : [])])];
  pw.ownedOutfits = [...new Set(['none', ...(Array.isArray(pw.ownedOutfits) ? pw.ownedOutfits : [])])];
  if (!pw.equippedOutfits || typeof pw.equippedOutfits !== 'object') pw.equippedOutfits = { ...base.equippedOutfits };
  pw.ownedToys = [...new Set(['ball', ...(Array.isArray(pw.ownedToys) ? pw.ownedToys : [])])];
  if (!pw.activeToy) pw.activeToy = 'ball';
  if (!pw.room) pw.room = 'bedroom';
  pw.ownedRooms = [...new Set(['bedroom', 'park', ...(Array.isArray(pw.ownedRooms) ? pw.ownedRooms : [])])];
  if (typeof pw.chestsOpened !== 'number') pw.chestsOpened = 0;
  if (typeof pw.freeChests !== 'number') pw.freeChests = 1;
  if (typeof pw.pityCounter !== 'number') pw.pityCounter = 0;
  if (typeof pw.careCount !== 'number') pw.careCount = 0;
  if (!pw.stats || typeof pw.stats !== 'object') pw.stats = { ...base.stats };
  for (const k of ['hunger', 'thirst', 'happy', 'clean', 'xp', 'level', 'lastTick']) {
    if (typeof pw.stats[k] !== 'number' || Number.isNaN(pw.stats[k])) pw.stats[k] = base.stats[k];
  }

  // One-time retroactive coin welcome bonus for existing players who already played games before the Pet update
  if (!pw.retroGranted) {
    const existingPlays = Object.values(state.gameStats || {}).reduce((acc, g) => acc + (g?.plays || 0), 0);
    const existingWords = Object.keys(state.wordProgress || {}).length;
    if (existingPlays > 0 || existingWords > 0) {
      const retroBonus = Math.min(900, Math.max(150, existingPlays * 15 + existingWords * 2));
      pw.coins = Math.max(pw.coins || 0, retroBonus);
      pw.totalEarned = Math.max(pw.totalEarned || 0, retroBonus);
      pw.freeChests = Math.max(pw.freeChests || 0, 1);
    }
    pw.retroGranted = true;
    pw.updatedAt = pw.updatedAt || Date.now();
  }

  return pw;
}

export function tickPetStats(state, nowMs = Date.now()) {
  const pw = ensurePetWorld(state);
  const st = pw.stats;
  const last = st.lastTick || nowMs;
  const hours = Math.max(0, (nowMs - last) / HOUR_MS);
  if (hours >= 0.4) {
    // Gentle cozy decay (never harsh, floors at 25% so pet is always happy to see you)
    st.hunger = Math.max(25, Math.round(st.hunger - hours * 2.6));
    st.thirst = Math.max(25, Math.round(st.thirst - hours * 3.1));
    st.happy = Math.max(30, Math.round(st.happy - hours * 2.0));
    st.clean = Math.max(35, Math.round(st.clean - hours * 1.4));
    st.lastTick = nowMs;
  }
  return pw;
}

export function awardPetCoins(state, amount, { grantFreeChest = false } = {}) {
  const pw = ensurePetWorld(state);
  const add = Math.max(0, Math.round(amount || 0));
  if (add > 0) {
    pw.coins = (pw.coins || 0) + add;
    pw.totalEarned = (pw.totalEarned || 0) + add;
  }
  if (grantFreeChest) {
    pw.freeChests = (pw.freeChests || 0) + 1;
  }
  pw.updatedAt = Date.now();
  return pw;
}

export function defaultState() {
  return {
    version: 5,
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
    watchedVideos: [],
    petWorld: defaultPetWorld()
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
      version: 5,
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
    ensurePetWorld(merged);
    return merged;
  } catch (_) {
    return defaultState();
  }
}

export function saveState(state) {
  ensurePetWorld(state);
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

  // Reward Pet World coins for every completed game (minimum 12 ⭐ so every game lets you care for your pet!)
  const coinsEarned = Math.max(12, Math.round(score || 0));
  awardPetCoins(state, coinsEarned);

  saveState(state);
  return { ...streakRes, coinsEarned };
}
