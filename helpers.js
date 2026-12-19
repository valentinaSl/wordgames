// Shared helpers for all 20 mini-games

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickDistractors(targetWord, allWords, count = 3) {
  const others = shuffle(allWords.filter((w) => w.id !== targetWord.id));
  return others.slice(0, count);
}

export function generateTypos(wordStr) {
  const w = wordStr.toLowerCase();
  const variants = new Set();
  const vowels = ['a', 'e', 'i', 'o', 'u'];

  // 1. Adjacent swap
  for (let i = 1; i < w.length - 1; i++) {
    if (w[i] !== w[i + 1]) {
      variants.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
    }
  }
  // 2. Vowel replacement
  for (let i = 0; i < w.length; i++) {
    if (vowels.includes(w[i])) {
      for (const v of vowels) {
        if (v !== w[i]) variants.add(w.slice(0, i) + v + w.slice(i + 1));
      }
    }
  }
  // 3. Double or drop a middle letter
  if (w.length >= 4) {
    const mid = Math.floor(w.length / 2);
    variants.add(w.slice(0, mid) + w[mid] + w.slice(mid));
    variants.add(w.slice(0, mid) + w.slice(mid + 1));
  }
  variants.delete(w);
  return shuffle([...variants]).slice(0, 3);
}

// Auto-generate an 8x8 (or 9x9) Filword grid placing words horizontally & vertically
export function buildFilwordGrid(words) {
  // Clean leading "to " for letter-grid games so verbs saved as "to befriend" play as "BEFRIEND"
  const clean = words
    .map((w) => ({ ...w, letters: w.en.replace(/^to\s+/i, '').toUpperCase().replace(/[^A-Z]/g, '') }))
    .filter((w) => w.letters.length >= 3 && w.letters.length <= 8);
  const maxLen = Math.max(7, ...clean.map((w) => w.letters.length));
  const size = Math.min(9, Math.max(8, maxLen));
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed = [];

  for (const w of clean) {
    let ok = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const horiz = Math.random() < 0.55;
      const r = Math.floor(Math.random() * (horiz ? size : size - w.letters.length + 1));
      const c = Math.floor(Math.random() * (horiz ? size - w.letters.length + 1 : size));
      let fits = true;
      for (let i = 0; i < w.letters.length; i++) {
        const rr = horiz ? r : r + i;
        const cc = horiz ? c + i : c;
        if (grid[rr][cc] && grid[rr][cc] !== w.letters[i]) {
          fits = false;
          break;
        }
      }
      if (fits) {
        const cells = [];
        for (let i = 0; i < w.letters.length; i++) {
          const rr = horiz ? r : r + i;
          const cc = horiz ? c + i : c;
          grid[rr][cc] = w.letters[i];
          cells.push(`${rr},${cc}`);
        }
        placed.push({ word: w, cells, found: false });
        ok = true;
        break;
      }
    }
    if (!ok && placed.length >= 4) break;
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return { size, grid, placed };
}

// Auto-generate a compact intersecting Mini-Crossword (picks best of 15 layouts, max 9x9)
export function buildMiniCrossword(words) {
  const pool = words
    .map((w) => ({ ...w, letters: w.en.replace(/^to\s+/i, '').toUpperCase().replace(/[^A-Z]/g, '') }))
    .filter((w) => w.letters.length >= 4 && w.letters.length <= 8);

  if (!pool.length) return { rows: 5, cols: 5, grid: [], entries: [] };

  let best = null;

  for (let trial = 0; trial < 15; trial++) {
    const clean = shuffle(pool);
    const S = 11;
    const grid = Array.from({ length: S }, () => Array(S).fill(''));
    const placed = [];

    const first = clean[0];
    const startC = Math.floor((S - first.letters.length) / 2);
    const startR = Math.floor(S / 2);
    for (let i = 0; i < first.letters.length; i++) grid[startR][startC + i] = first.letters[i];
    placed.push({ word: first, r: startR, c: startC, dir: 'H' });

    for (let idx = 1; idx < clean.length && placed.length < 5; idx++) {
      const cand = clean[idx];
      let done = false;
      for (const p of placed) {
        if (done) break;
        const newDir = p.dir === 'H' ? 'V' : 'H';
        for (let i = 0; i < p.word.letters.length && !done; i++) {
          const ch = p.word.letters[i];
          const pr = p.dir === 'H' ? p.r : p.r + i;
          const pc = p.dir === 'H' ? p.c + i : p.c;
          for (let j = 0; j < cand.letters.length && !done; j++) {
            if (cand.letters[j] !== ch) continue;
            const r0 = newDir === 'V' ? pr - j : pr;
            const c0 = newDir === 'H' ? pc - j : pc;
            if (r0 < 0 || c0 < 0) continue;
            if (newDir === 'V' && r0 + cand.letters.length > S) continue;
            if (newDir === 'H' && c0 + cand.letters.length > S) continue;

            let valid = true;
            const br = newDir === 'V' ? r0 - 1 : r0;
            const bc = newDir === 'H' ? c0 - 1 : c0;
            if (br >= 0 && bc >= 0 && grid[br][bc]) valid = false;
            const ar = newDir === 'V' ? r0 + cand.letters.length : r0;
            const ac = newDir === 'H' ? c0 + cand.letters.length : c0;
            if (ar < S && ac < S && grid[ar][ac]) valid = false;

            for (let k = 0; k < cand.letters.length && valid; k++) {
              const rr = newDir === 'V' ? r0 + k : r0;
              const cc = newDir === 'H' ? c0 + k : c0;
              if (grid[rr][cc]) {
                if (grid[rr][cc] !== cand.letters[k]) valid = false;
              } else {
                if (newDir === 'V') {
                  if ((cc > 0 && grid[rr][cc - 1]) || (cc < S - 1 && grid[rr][cc + 1])) valid = false;
                } else {
                  if ((rr > 0 && grid[rr - 1][cc]) || (rr < S - 1 && grid[rr + 1][cc])) valid = false;
                }
              }
            }
            if (valid) {
              for (let k = 0; k < cand.letters.length; k++) {
                const rr = newDir === 'V' ? r0 + k : r0;
                const cc = newDir === 'H' ? c0 + k : c0;
                grid[rr][cc] = cand.letters[k];
              }
              placed.push({ word: cand, r: r0, c: c0, dir: newDir });
              done = true;
            }
          }
        }
      }
    }

    let minR = S, maxR = 0, minC = S, maxC = 0;
    for (let r = 0; r < S; r++) {
      for (let c = 0; c < S; c++) {
        if (grid[r][c]) {
          minR = Math.min(minR, r);
          maxR = Math.max(maxR, r);
          minC = Math.min(minC, c);
          maxC = Math.max(maxC, c);
        }
      }
    }
    const rows = maxR - minR + 1;
    const cols = maxC - minC + 1;
    const score = placed.length * 10 - Math.max(0, cols - 9) * 5 - Math.max(0, rows - 9) * 5;
    if (!best || score > best.score) {
      best = { score, rows, cols, minR, minC, grid, placed };
    }
  }

  const cropped = Array.from({ length: best.rows }, (_, r) =>
    Array.from({ length: best.cols }, (_, c) => best.grid[r + best.minR][c + best.minC])
  );
  const entries = best.placed.map((p, i) => ({
    num: i + 1,
    word: p.word,
    dir: p.dir,
    r: p.r - best.minR,
    c: p.c - best.minC,
    cells: Array.from({ length: p.word.letters.length }, (_, k) => ({
      r: p.dir === 'V' ? p.r - best.minR + k : p.r - best.minR,
      c: p.dir === 'H' ? p.c - best.minC + k : p.c - best.minC,
      letter: p.word.letters[k]
    }))
  }));
  return { rows: best.rows, cols: best.cols, grid: cropped, entries };
}

// 6 adorable 10x10 pixel art illustrations for "Открой картинку"
export const PIXEL_ARTS = [
  {
    id: 'px_cat',
    title: 'Котик в облаках',
    palette: { '.': '#F9F2F7', '1': '#F4A663', '2': '#FFF3E0', '3': '#2D2235', '4': '#F48FB1' },
    rows: [
      '..........',
      '.11....11.',
      '.141..141.',
      '.11111111.',
      '.11111111.',
      '.13111131.',
      '.14144141.',
      '..122221..',
      '..112211..',
      '..........'
    ]
  },
  {
    id: 'px_heart',
    title: 'Розовое сердце',
    palette: { '.': '#FFF5F9', '1': '#E85D88', '2': '#FF9EB8', '3': '#FFFFFF' },
    rows: [
      '..........',
      '.111..111.',
      '1221111111',
      '1231111111',
      '1111111111',
      '.11111111.',
      '..111111..',
      '...1111...',
      '....11....',
      '..........'
    ]
  },
  {
    id: 'px_sakura',
    title: 'Цветок сакуры',
    palette: { '.': '#FFF6FA', '1': '#F48FB1', '2': '#FBCFE8', '3': '#FFD166', '4': '#74C69D' },
    rows: [
      '....11....',
      '...1221...',
      '.11122111.',
      '1221331221',
      '.11333311.',
      '..121121..',
      '.12211221.',
      '..114411..',
      '....444...',
      '....4.....'
    ]
  },
  {
    id: 'px_cake',
    title: 'Клубничный тортик',
    palette: { '.': '#FFF9F0', '1': '#E85D88', '2': '#FFFFFF', '3': '#F7C98B', '4': '#74C69D' },
    rows: [
      '....4.....',
      '...111....',
      '...111....',
      '..222222..',
      '.22222222.',
      '.33333333.',
      '.11111111.',
      '.33333333.',
      '.22222222.',
      '..........'
    ]
  },
  {
    id: 'px_star',
    title: 'Счастливая звезда',
    palette: { '.': '#2C214A', '1': '#FFD166', '2': '#FFF3B0', '3': '#2D2235', '4': '#F48FB1' },
    rows: [
      '....11....',
      '....11....',
      '...1221...',
      '1111221111',
      '.11311311.',
      '..141141..',
      '..111111..',
      '.111..111.',
      '.11....11.',
      '..........'
    ]
  },
  {
    id: 'px_matcha',
    title: 'Чашка матча',
    palette: { '.': '#F4FBF7', '1': '#74C69D', '2': '#FFFFFF', '3': '#D9B99B', '4': '#B7E4C7' },
    rows: [
      '...4..4...',
      '....4..4..',
      '..222222..',
      '.21111112.',
      '.211111122',
      '.2222222.2',
      '.22222222.',
      '..222222..',
      '.33333333.',
      '..........'
    ]
  }
];
