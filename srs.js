// SM-2 Spaced Repetition engine

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialWordProgress() {
  return {
    reps: 0,
    interval: 0,
    ease: 2.5,
    due: 0,
    correct: 0,
    wrong: 0,
    lastSeen: 0
  };
}

export function reviewWord(prev, isCorrect, qualityOverride = null) {
  const p = { ...createInitialWordProgress(), ...(prev || {}) };
  const now = Date.now();
  const q = qualityOverride !== null ? qualityOverride : (isCorrect ? 4 : 1);

  p.lastSeen = now;
  if (q < 3) {
    p.wrong += 1;
    p.reps = 0;
    p.interval = 1;
    p.ease = Math.max(1.3, +(p.ease - 0.2).toFixed(2));
    // Re-show in 10 minutes or next session
    p.due = now + 10 * 60 * 1000;
  } else {
    p.correct += 1;
    if (p.reps === 0) {
      p.interval = 1;
    } else if (p.reps === 1) {
      p.interval = 3;
    } else {
      p.interval = Math.max(4, Math.round(p.interval * p.ease));
    }
    p.reps += 1;
    const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
    p.ease = Math.max(1.3, +(p.ease + delta).toFixed(2));
    p.due = now + p.interval * DAY_MS;
  }
  return p;
}

export function getMasteryLevel(progress) {
  if (!progress || (progress.correct === 0 && progress.wrong === 0)) {
    return { key: 'new', label: 'Новое', cls: 'm-new' };
  }
  if (progress.reps >= 3 && progress.interval >= 7) {
    return { key: 'good', label: 'Выучено 🌟', cls: 'm-good' };
  }
  return { key: 'learn', label: 'Учу', cls: 'm-learn' };
}

export function isWordDue(progress, now = Date.now()) {
  if (!progress || !progress.lastSeen) return true;
  return (progress.due || 0) <= now;
}

export function selectPracticeWords(allWords, progressMap, count = 6, filterFn = null) {
  const pool = filterFn ? allWords.filter(filterFn) : [...allWords];
  if (pool.length === 0) return [];
  const now = Date.now();

  const scored = pool.map((w) => {
    const p = progressMap[w.id];
    let priority = 0;
    if (!p || !p.lastSeen) {
      // Unseen words (newer weeks slightly boosted)
      priority = 80 + (w.week || 1) * 2 + Math.random() * 10;
    } else if ((p.due || 0) <= now) {
      // Due / overdue words highest priority, especially ones with mistakes
      const mistakeBoost = Math.min(40, (p.wrong || 0) * 8);
      priority = 120 + mistakeBoost + (2.5 - (p.ease || 2.5)) * 25 + Math.random() * 10;
    } else {
      // Future words (lowest priority, still available for endless play)
      const weakness = (p.wrong || 0) * 5 + (2.5 - (p.ease || 2.5)) * 15;
      priority = 20 + weakness + Math.random() * 15;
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

export function formatNextReview(progress) {
  if (!progress || !progress.lastSeen) return 'Ждёт старта';
  const diff = (progress.due || 0) - Date.now();
  if (diff <= 0) return 'Повторить сегодня';
  const hours = Math.round(diff / (60 * 60 * 1000));
  if (hours < 24) return `Через ${Math.max(1, hours)} ч`;
  const days = Math.round(diff / DAY_MS);
  return `Через ${days} дн.`;
}
