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

export function selectPracticeWords(allWords, progressMap, count = 6, filterFn = null, now = Date.now()) {
  const pool = filterFn ? allWords.filter(filterFn) : [...allWords];
  if (pool.length === 0) return [];

  const scored = pool.map((w) => {
    const p = progressMap[w.id];
    let priority = 0;
    if (!p || !p.lastSeen) {
      // Tier 2: Unseen / new words (custom words & newer weeks slightly boosted)
      const weekBoost = typeof w.week === 'number' ? w.week * 2 : 12;
      priority = 95 + weekBoost + Math.random() * 10;
    } else if ((p.due || 0) <= now) {
      // Tier 1: Due / overdue words ALWAYS highest priority (especially ones with mistakes)
      const mistakeBoost = Math.min(40, (p.wrong || 0) * 8);
      priority = 140 + mistakeBoost + (2.5 - (p.ease || 2.5)) * 25 + Math.random() * 10;
    } else if (p.reps >= 3 && p.interval >= 7) {
      // Tier 4: Mastered words not yet due — RARE! Lowest priority, proportional to how soon they're due
      const daysLeft = Math.max(1, ((p.due || now) - now) / DAY_MS);
      priority = Math.max(1, 10 - Math.min(9, daysLeft * 0.4)) + Math.random() * 4;
    } else {
      // Tier 3: Still learning (not due today, but can fill extra practice rounds before mastered words)
      const weakness = (p.wrong || 0) * 5 + (2.5 - (p.ease || 2.5)) * 15;
      priority = 38 + weakness + Math.random() * 12;
    }
    return { word: w, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  const chosen = scored.slice(0, Math.min(count, scored.length)).map((x) => x.word);
  // Light shuffle so order isn't predictable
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
