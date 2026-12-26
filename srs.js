// SM-2 Spaced Repetition engine (time-gated level-ups so words can't be "mastered" in one day)

const DAY_MS = 24 * 60 * 60 * 1000;

// Snap next review to 04:00 local time after `days` calendar days (min 12h away)
// So studying at 21:00 today unlocks the next level tomorrow morning, never twice on the same day.
function computeNextDue(now, days) {
  const d = new Date(now);
  d.setDate(d.getDate() + Math.max(1, Math.round(days)));
  d.setHours(4, 0, 0, 0);
  const minTime = now + 12 * 60 * 60 * 1000;
  return Math.max(d.getTime(), minTime);
}

export function createInitialWordProgress() {
  return {
    reps: 0,
    interval: 0,
    ease: 2.5,
    due: 0,
    correct: 0,
    wrong: 0,
    lastSeen: 0,
    lastLevelUp: 0
  };
}

export function reviewWord(prev, isCorrect, qualityOverride = null, now = Date.now()) {
  const p = { ...createInitialWordProgress(), ...(prev || {}) };
  const q = qualityOverride !== null ? qualityOverride : (isCorrect ? 4 : 1);

  p.lastSeen = now;
  if (q < 3) {
    // Mistakes ALWAYS count immediately so forgotten words return to active practice
    p.wrong += 1;
    p.reps = 0;
    p.interval = 0;
    p.ease = Math.max(1.3, +(p.ease - 0.2).toFixed(2));
    p.due = now + 10 * 60 * 1000; // Re-show in 10 minutes
    return p;
  }

  p.correct += 1;

  // Time-gate: ONLY level up & extend interval if the word is new (reps === 0) or actually DUE!
  // Extra games on the same day are great practice, but CANNOT skip days to rush "Выучено".
  const canLevelUp = p.reps === 0 || now >= (p.due || 0);
  if (!canLevelUp) {
    return p;
  }

  if (p.reps === 0) {
    p.interval = 1; // Level 1/3 → next check tomorrow
  } else if (p.reps === 1) {
    p.interval = 3; // Level 2/3 → next check in 3 days
  } else if (p.reps === 2) {
    p.interval = 7; // Level 3/3 (Выучено 🌟) → next check in 7 days
  } else {
    p.interval = Math.max(10, Math.round(p.interval * p.ease));
  }

  p.reps += 1;
  p.lastLevelUp = now;
  const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  p.ease = Math.max(1.3, +(p.ease + delta).toFixed(2));
  p.due = computeNextDue(now, p.interval);
  return p;
}

export function getMasteryLevel(progress) {
  if (!progress || (progress.correct === 0 && progress.wrong === 0)) {
    return { key: 'new', label: 'Новое', cls: 'm-new' };
  }
  if (progress.reps >= 3 && progress.interval >= 7) {
    return { key: 'good', label: 'Выучено 🌟', cls: 'm-good' };
  }
  if (progress.reps === 0) {
    return { key: 'learn', label: 'Повторить', cls: 'm-learn' };
  }
  return { key: 'learn', label: `Учу · ${Math.min(progress.reps, 2)}/3`, cls: 'm-learn' };
}

export function isWordDue(progress, now = Date.now()) {
  if (!progress || !progress.lastSeen) return true;
  return (progress.due || 0) <= now;
}

export function selectPracticeWords(
  allWords,
  progressMap,
  count = 6,
  filterFn = null,
  now = Date.now(),
  recentIds = null
) {
  const pool = filterFn ? allWords.filter(filterFn) : [...allWords];
  if (pool.length === 0) return [];

  const recentSet = recentIds instanceof Set ? recentIds : new Set(recentIds || []);
  const dNow = new Date(now);
  const todayStart = new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate()).getTime();
  const COOLDOWN_MS = 20 * 60 * 1000; // 20 min cooldown so a word never spams back-to-back

  const scored = pool.map((w) => {
    const p = progressMap[w.id];
    const lastSeen = p?.lastSeen || 0;
    const seenInRecentRounds = recentSet.has(w.id);
    const seenVeryRecently = lastSeen > 0 && (now - lastSeen) < COOLDOWN_MS;
    const seenToday = lastSeen >= todayStart;
    const isFreshDueMistake = Boolean(p && p.reps === 0 && (p.due || 0) <= now && !seenInRecentRounds);

    let priority = 0;

    if (seenInRecentRounds || (seenVeryRecently && !isFreshDueMistake)) {
      // Bottom tier: just shown in recent rounds or <20 min ago — never repeat until other words rotate in
      const ageMinutes = lastSeen ? Math.min(20, (now - lastSeen) / 60000) : 0;
      priority = -120 + ageMinutes + Math.random() * 15;
    } else if (!p || !lastSeen) {
      // Tier 1: Brand-new / never-seen words ALWAYS get top rotation (custom words slightly boosted)
      const customBoost = w.custom ? 10 : 0;
      priority = 155 + customBoost + Math.random() * 25;
    } else if ((p.due || 0) <= now) {
      // Tier 1b: Due / overdue words (capped mistake bonus + wide randomness so old mistakes don't monopolize)
      const mistakeBoost = Math.min(14, (p.wrong || 0) * 3);
      priority = 142 + mistakeBoost + Math.random() * 26;
    } else if (!seenToday) {
      // Tier 2: Not yet seen today — rotate through all remaining words before repeating anything today
      const isMastered = p.reps >= 3 && p.interval >= 7;
      if (isMastered) {
        priority = 62 + Math.random() * 32;
      } else {
        const weakness = Math.min(12, (p.wrong || 0) * 2 + Math.max(0, 2.5 - (p.ease || 2.5)) * 6);
        priority = 92 + weakness + Math.random() * 34;
      }
    } else {
      // Tier 3: Already practiced earlier today (>20 min ago) — oldest seen first + random mix
      const hoursAgo = Math.min(12, (now - lastSeen) / (60 * 60 * 1000));
      priority = 18 + hoursAgo * 2 + Math.random() * 24;
    }

    return { word: w, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  const chosen = scored.slice(0, Math.min(count, scored.length)).map((x) => x.word);
  // Fisher-Yates shuffle so order is never predictable
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
}

export function formatNextReview(progress, now = Date.now()) {
  if (!progress || !progress.lastSeen) return 'Ждёт старта';
  const diff = (progress.due || 0) - now;
  if (diff <= 0) return 'Повторить сегодня';

  const dNow = new Date(now);
  const dDue = new Date(progress.due);
  const dayStartNow = new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate()).getTime();
  const dayStartDue = new Date(dDue.getFullYear(), dDue.getMonth(), dDue.getDate()).getTime();
  const calDays = Math.round((dayStartDue - dayStartNow) / DAY_MS);

  if (calDays <= 0) {
    const mins = Math.max(1, Math.round(diff / (60 * 1000)));
    return mins < 60 ? `Через ${mins} мин` : `Через ${Math.round(mins / 60)} ч`;
  }
  if (calDays === 1) return 'Повтор завтра';
  return `Через ${calDays} дн.`;
}
