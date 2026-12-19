// Puzzles: Filword, Number Cipher, Pinterest Picture Reveal, Mini-Crossword

import { sfx, speakWord } from './audio.js';
import { PINTEREST_GALLERY } from './catalog.js';
import { shuffle, pickDistractors, buildFilwordGrid, buildMiniCrossword } from './helpers.js';

// 1. FILWORD (Word Search)
export function runFilword(ctx) {
  const { size, grid, placed } = buildFilwordGrid(ctx.words.slice(0, 6));
  const total = placed.length;
  let foundCount = 0;
  let coins = 0;
  let selecting = false;
  let startCell = null;
  let selectedCells = [];
  const foundCellSet = new Set();

  ctx.setSub(`Найдено 0/${total}`);

  function lineBetween(r0, c0, r1, c1) {
    const dr = r1 - r0;
    const dc = c1 - c0;
    if (dr !== 0 && dc !== 0) return [];
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    const sr = dr === 0 ? 0 : dr / Math.abs(dr);
    const sc = dc === 0 ? 0 : dc / Math.abs(dc);
    const res = [];
    for (let i = 0; i <= steps; i++) res.push(`${r0 + sr * i},${c0 + sc * i}`);
    return res;
  }

  function render() {
    ctx.stage.innerHTML = `
      <div class="muted" style="text-align:center;margin-bottom:8px;">Проведи пальцем по буквам по горизонтали или вертикали</div>
      <div id="fw-grid" class="letter-grid" style="grid-template-columns:repeat(${size},1fr);">
        ${grid.map((row, r) => row.map((ch, c) => {
          const key = `${r},${c}`;
          const cls = foundCellSet.has(key) ? 'found' : (selectedCells.includes(key) ? 'sel' : '');
          return `<div class="grid-cell ${cls}" data-r="${r}" data-c="${c}">${ch}</div>`;
        }).join('')).join('')}
      </div>
      <div class="card" style="margin-top:12px;padding:12px;">
        <div style="font-weight:900;font-size:13px;margin-bottom:6px;">Найди переводы (нажми для подсказки 🔊):</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${placed.map((p, idx) => `
            <button class="wish-tag ${p.found ? 'active' : ''}" data-hint="${idx}" style="${p.found ? 'background:#3BB784;border-color:#3BB784;text-decoration:line-through;' : ''}">
              ${p.found ? `${p.word.en} — ${p.word.ru}` : `${p.word.ru} (${p.word.letters.length})`}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const gridEl = ctx.stage.querySelector('#fw-grid');

    function cellFromPoint(x, y) {
      const el = document.elementFromPoint(x, y);
      if (el && el.classList.contains('grid-cell')) {
        return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
      }
      return null;
    }

    function paintSelection() {
      gridEl.querySelectorAll('.grid-cell').forEach((el) => {
        const key = `${el.dataset.r},${el.dataset.c}`;
        el.classList.toggle('sel', selectedCells.includes(key));
      });
    }

    function commitSelection() {
      if (!selecting) return;
      selecting = false;
      const selStr = selectedCells.join('|');
      const revStr = [...selectedCells].reverse().join('|');
      const match = placed.find((p) => !p.found && (p.cells.join('|') === selStr || p.cells.join('|') === revStr));
      if (match) {
        match.found = true;
        match.cells.forEach((k) => foundCellSet.add(k));
        foundCount += 1;
        coins += 6;
        ctx.addCoins(6);
        ctx.record(match.word.id, true, 5);
        sfx.correct();
        speakWord(match.word);
        ctx.setSub(`Найдено ${foundCount}/${total}`);
        selectedCells = [];
        render();
        if (foundCount >= total) {
          setTimeout(() => ctx.finish({ coins, xp: 24, summary: `Все ${total} слов найдены в филворде!` }), 450);
        }
      } else {
        selectedCells = [];
        paintSelection();
      }
    }

    gridEl.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.grid-cell');
      if (!cell) return;
      selecting = true;
      startCell = { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
      selectedCells = [`${startCell.r},${startCell.c}`];
      paintSelection();
    });

    gridEl.addEventListener('pointermove', (e) => {
      if (!selecting || !startCell) return;
      const hit = cellFromPoint(e.clientX, e.clientY);
      if (!hit) return;
      const line = lineBetween(startCell.r, startCell.c, hit.r, hit.c);
      if (line.length) {
        selectedCells = line;
        paintSelection();
      }
    });

    const onUp = () => commitSelection();
    window.addEventListener('pointerup', onUp, { once: false });
    ctx.onCleanup(() => window.removeEventListener('pointerup', onUp));

    ctx.stage.querySelectorAll('[data-hint]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = placed[Number(btn.dataset.hint)];
        speakWord(p.word);
        if (!p.found) {
          btn.textContent = `${p.word.ru} (${p.word.letters[0]}... · ${p.word.letters.length})`;
        }
      });
    });
  }

  render();
}

// 2. NUMBER CIPHER (Cryptogram — Lite & Detective x2 modes)
export function runCipher(ctx) {
  const rounds = ctx.words.slice(0, 5);
  let mode = null;
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function renderModePick() {
    ctx.setSub('Выбери режим шифра');
    ctx.stage.innerHTML = `
      <div class="prompt-box">
        <div style="font-size:44px;margin-bottom:6px;">🔐</div>
        <div class="prompt-word" style="font-size:21px;">Цифровой шифр</div>
        <div class="prompt-sub">Каждая буква спрятана за цифрой (1 = A, 2 = E...). Расшифруй слово!</div>
      </div>
      <div class="choices-grid">
        <button id="cm-lite" class="choice-btn" style="text-align:left;">
          <div>🌿 <strong>Режим «Лайт»</strong></div>
          <div class="muted" style="margin-top:3px;">Весь ключ цифр открыт → расшифровываешь слово и выбираешь перевод</div>
        </button>
        <button id="cm-det" class="choice-btn" style="text-align:left;background:#FFF7E1;border-color:#F3CF7A;">
          <div>🕵️ <strong>Режим «Детектив» (×2 очки)</strong></div>
          <div class="muted" style="margin-top:3px;">1–2 буквы в ключе спрятаны под «?» — догадайся по смыслу перевода!</div>
        </button>
      </div>
    `;
    ctx.stage.querySelector('#cm-lite').addEventListener('click', () => { mode = 'lite'; playRound(); });
    ctx.stage.querySelector('#cm-det').addEventListener('click', () => { mode = 'detective'; playRound(); });
  }

  function playRound() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 26, mistakes, summary: `Расшифровано ${rounds.length} слов (${mode === 'detective' ? 'Детектив ×2' : 'Лайт'})!` });
      return;
    }
    const word = rounds[idx];
    const letters = word.en.toUpperCase().replace(/[^A-Z]/g, '').split('');
    const uniq = shuffle([...new Set(letters)]);
    const extras = shuffle('AEIOURSTLNMDPC'.split('').filter((ch) => !uniq.includes(ch))).slice(0, 2);
    const keyLetters = shuffle([...uniq, ...extras]);
    const letterToNum = {};
    keyLetters.forEach((ch, i) => { letterToNum[ch] = i + 1; });

    const hiddenSet = new Set();
    if (mode === 'detective') {
      const toHide = shuffle(uniq).slice(0, letters.length >= 6 ? 2 : 1);
      toHide.forEach((ch) => hiddenSet.add(ch));
    }

    const filled = Array(letters.length).fill('');
    let cursor = 0;
    let phase = 'decode';
    let hadError = false;
    ctx.setSub(`Слово ${idx + 1}/${rounds.length}`);

    function render() {
      if (phase === 'decode') {
        const numEntries = keyLetters.map((ch) => ({ num: letterToNum[ch], ch, hidden: hiddenSet.has(ch) }))
          .sort((a, b) => a.num - b.num);
        const kbLetters = mode === 'detective'
          ? shuffle([...new Set([...keyLetters, ...shuffle('AEIOURSTLN'.split('')).slice(0, 3)])])
          : keyLetters;

        ctx.stage.innerHTML = `
          <div class="card" style="padding:12px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-weight:900;font-size:13px;">🔑 Ключ шифра:</span>
              ${mode === 'detective' ? `<span class="mastery-badge m-learn">Перевод: ${word.ru}</span>` : `<span class="muted">Тапай буквы ниже</span>`}
            </div>
            <div class="cipher-key-grid">
              ${numEntries.map((e) => `
                <button class="cipher-key-tile ${e.hidden ? 'mystery' : ''}" data-keych="${e.hidden ? '' : e.ch}">
                  <div class="ck-num">${e.num}</div>
                  <div class="ck-let">${e.hidden ? '?' : e.ch}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="cipher-slots">
            ${letters.map((ch, i) => `
              <div class="cipher-slot ${i === cursor ? 'active' : ''}" data-slot="${i}">
                <div class="cs-let">${filled[i] || ''}</div>
                <div class="cs-num">${letterToNum[ch]}</div>
              </div>
            `).join('')}
          </div>

          ${mode === 'detective' ? `
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0;">
              ${kbLetters.map((ch) => `<button class="kb-key" style="min-width:38px;flex:0 0 auto;" data-det="${ch}">${ch}</button>`).join('')}
            </div>
          ` : ''}

          <div style="display:flex;gap:8px;justify-content:center;margin-top:8px;">
            <button id="cp-back" class="btn btn-outline btn-sm">⌫ Стереть</button>
            <button id="cp-check" class="btn btn-primary btn-sm">Проверить слово</button>
          </div>
        `;

        const placeLetter = (ch) => {
          if (!ch) return;
          sfx.click();
          filled[cursor] = ch;
          const nextEmpty = filled.findIndex((v, i) => i > cursor && !v);
          cursor = nextEmpty !== -1 ? nextEmpty : Math.min(letters.length - 1, cursor + 1);
          render();
        };

        ctx.stage.querySelectorAll('[data-keych]').forEach((b) => {
          b.addEventListener('click', () => placeLetter(b.dataset.keych));
        });
        ctx.stage.querySelectorAll('[data-det]').forEach((b) => {
          b.addEventListener('click', () => placeLetter(b.dataset.det));
        });
        ctx.stage.querySelectorAll('[data-slot]').forEach((s) => {
          s.addEventListener('click', () => { cursor = Number(s.dataset.slot); render(); });
        });
        ctx.stage.querySelector('#cp-back').addEventListener('click', () => {
          if (filled[cursor]) filled[cursor] = '';
          else if (cursor > 0) { cursor -= 1; filled[cursor] = ''; }
          render();
        });
        ctx.stage.querySelector('#cp-check').addEventListener('click', () => {
          if (filled.join('') === letters.join('')) {
            sfx.correct();
            speakWord(word);
            if (mode === 'detective') {
              const reward = hadError ? 6 : 10;
              coins += reward;
              ctx.addCoins(reward);
              ctx.record(word.id, !hadError, hadError ? 3 : 5);
              idx += 1;
              setTimeout(playRound, 550);
            } else {
              coins += 4;
              ctx.addCoins(4);
              phase = 'meaning';
              render();
            }
          } else {
            hadError = true;
            sfx.wrong();
            mistakes.push(word);
            for (let i = 0; i < letters.length; i++) {
              if (filled[i] !== letters[i]) filled[i] = '';
            }
            const firstEmpty = filled.findIndex((v) => !v);
            cursor = firstEmpty === -1 ? 0 : firstEmpty;
            render();
          }
        });
      } else {
        const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
        ctx.stage.innerHTML = `
          <div class="prompt-box">
            <div class="muted">Расшифровано! 🎉</div>
            <div class="prompt-word">${word.en} <button id="cp-say" class="icon-btn">🔊</button></div>
            <div class="prompt-sub">Выбери перевод этого слова:</div>
          </div>
          <div class="choices-grid cols-2">
            ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${o.ru}</button>`).join('')}
          </div>
        `;
        ctx.stage.querySelector('#cp-say').addEventListener('click', () => speakWord(word));
        ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const ok = btn.dataset.id === word.id;
            btn.classList.add(ok ? 'correct' : 'wrong');
            if (ok) {
              sfx.correct();
              coins += 3;
              ctx.addCoins(3);
              ctx.record(word.id, !hadError, hadError ? 3 : 5);
            } else {
              sfx.wrong();
              mistakes.push(word);
              ctx.record(word.id, false, 1);
            }
            ctx.stage.querySelectorAll('.choice-btn').forEach((b) => (b.disabled = true));
            setTimeout(() => { idx += 1; playRound(); }, 650);
          });
        });
      }
    }

    render();
  }

  renderModePick();
}

// 3. PINTEREST PICTURE REVEAL ("Открой картинку" — real aesthetic art from Pinterest!)
export function runPixelArt(ctx) {
  const unlocked = ctx.state.unlockedArt || [];
  const lockedPool = PINTEREST_GALLERY.filter((a) => !unlocked.includes(a.id));
  const art = lockedPool.length
    ? lockedPool[Math.floor(Math.random() * lockedPool.length)]
    : PINTEREST_GALLERY[Math.floor(Math.random() * PINTEREST_GALLERY.length)];

  const TOTAL_TILES = 8;
  const rounds = ctx.words.slice(0, TOTAL_TILES);
  const tileOrder = shuffle(Array.from({ length: TOTAL_TILES }, (_, i) => i));
  const openedTiles = new Set();
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function showCompletedReveal() {
    if (!ctx.state.unlockedArt.includes(art.id)) ctx.state.unlockedArt.push(art.id);
    ctx.setSub('Картинка открыта! ✨');
    sfx.win();
    ctx.stage.innerHTML = `
      <div style="text-align:center;animation:fadeSlideUp 0.3s ease;">
        <div style="font-size:18px;font-weight:900;margin-bottom:8px;">✨ Картинка полностью открыта!</div>
        <div class="reveal-frame" style="width:280px;height:320px;border-color:var(--accent);">
          <img class="reveal-photo" referrerpolicy="no-referrer" src="${art.src}" alt="${art.title}" />
        </div>
        <div class="muted" style="margin-bottom:12px;">
          Сохранено в коллекцию: ${ctx.state.unlockedArt.length} / ${PINTEREST_GALLERY.length} 🖼️
        </div>
        <button id="rv-finish" class="btn btn-primary btn-full">⭐ Завершить (+${coins} очков)</button>
      </div>
    `;
    ctx.stage.querySelector('#rv-finish').addEventListener('click', () => {
      ctx.finish({
        coins,
        xp: 26,
        mistakes,
        rewardImage: art.src,
        summary: `Открыта эстетичная картинка (${ctx.state.unlockedArt.length}/${PINTEREST_GALLERY.length} в коллекции)!`
      });
    });
  }

  function render() {
    if (idx >= rounds.length) {
      // Open any remaining tiles & show full gorgeous image!
      for (let i = 0; i < TOTAL_TILES; i++) openedTiles.add(i);
      showCompletedReveal();
      return;
    }

    const word = rounds[idx];
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    ctx.setSub(`Открыто ${openedTiles.size}/${TOTAL_TILES} · Слово ${idx + 1}/${rounds.length}`);

    ctx.stage.innerHTML = `
      <div class="reveal-frame">
        <img class="reveal-photo" referrerpolicy="no-referrer" src="${art.src}" alt="Секретная картинка" />
        <div class="reveal-cover-grid">
          ${Array.from({ length: TOTAL_TILES }, (_, ti) => `
            <div class="reveal-tile ${openedTiles.has(ti) ? 'open' : ''}">✦</div>
          `).join('')}
        </div>
      </div>

      <div class="prompt-box" style="padding:12px;">
        <div style="font-size:21px;font-weight:900;">${word.en} <button id="px-say" class="icon-btn">🔊</button></div>
        <div class="muted">Угадай перевод — и откроется кусочек картинки!</div>
      </div>

      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${o.ru}</button>`).join('')}
      </div>
    `;

    ctx.stage.querySelector('#px-say').addEventListener('click', () => speakWord(word));
    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.id === word.id;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => {
          b.disabled = true;
          if (b.dataset.id === word.id) b.classList.add('correct');
        });
        if (ok) {
          sfx.correct();
          speakWord(word);
          coins += 4;
          ctx.addCoins(4);
          ctx.record(word.id, true, 4);
        } else {
          sfx.wrong();
          mistakes.push(word);
          ctx.record(word.id, false, 1);
        }
        // Reveal next tile so picture always completes smoothly
        const nextTile = tileOrder.find((t) => !openedTiles.has(t));
        if (nextTile !== undefined) {
          openedTiles.add(nextTile);
          const tileEl = ctx.stage.querySelectorAll('.reveal-tile')[nextTile];
          if (tileEl) tileEl.classList.add('open');
        }
        setTimeout(() => { idx += 1; render(); }, 650);
      });
    });
  }

  render();
}

// 4. MINI-CROSSWORD (High-contrast crisp visible grid!)
export function runCrossword(ctx) {
  const cw = buildMiniCrossword(ctx.words.slice(0, 12));
  const userGrid = Array.from({ length: cw.rows }, () => Array(cw.cols).fill(''));
  const numMap = {};
  cw.entries.forEach((e) => { numMap[`${e.r},${e.c}`] = e.num; });

  let activeEntryIdx = 0;
  let activePos = 0;
  const solvedEntries = new Set();
  let coins = 0;

  ctx.setSub(`Кроссворд · 0/${cw.entries.length}`);

  function checkSolved() {
    cw.entries.forEach((e, i) => {
      if (solvedEntries.has(i)) return;
      const done = e.cells.every((cell) => userGrid[cell.r][cell.c] === cell.letter);
      if (done) {
        solvedEntries.add(i);
        coins += 7;
        ctx.addCoins(7);
        ctx.record(e.word.id, true, 5);
        sfx.correct();
        speakWord(e.word);
        // Auto-jump to next unsolved word
        const nextUnsolved = cw.entries.findIndex((_, idx) => !solvedEntries.has(idx));
        if (nextUnsolved !== -1) {
          activeEntryIdx = nextUnsolved;
          activePos = 0;
        }
      }
    });
    ctx.setSub(`Кроссворд · ${solvedEntries.size}/${cw.entries.length}`);
    if (solvedEntries.size >= cw.entries.length) {
      setTimeout(() => ctx.finish({ coins, xp: 28, summary: `Кроссворд из ${cw.entries.length} слов решён!` }), 500);
    }
  }

  function render() {
    const entry = cw.entries[activeEntryIdx];
    const activeCell = entry.cells[activePos] || entry.cells[0];
    const activeSet = new Set(entry.cells.map((c) => `${c.r},${c.c}`));
    const solvedCellSet = new Set();
    cw.entries.forEach((e, i) => {
      if (solvedEntries.has(i)) e.cells.forEach((c) => solvedCellSet.add(`${c.r},${c.c}`));
    });

    ctx.stage.innerHTML = `
      <div class="cw-grid" style="grid-template-columns:repeat(${cw.cols},1fr);">
        ${cw.grid.map((row, r) => row.map((sol, c) => {
          if (!sol) return `<div class="cw-cell cw-empty"></div>`;
          const key = `${r},${c}`;
          const isCur = activeCell.r === r && activeCell.c === c;
          const isWord = activeSet.has(key);
          const isSolved = solvedCellSet.has(key);
          const num = numMap[key];
          const cls = isSolved ? 'cw-solved' : isCur ? 'cw-cur' : isWord ? 'cw-word' : '';
          return `
            <div class="cw-cell ${cls}" data-r="${r}" data-c="${c}">
              ${num ? `<span class="grid-cell-num">${num}</span>` : ''}
              ${userGrid[r][c] || ''}
            </div>`;
        }).join('')).join('')}
      </div>

      <div class="card" style="padding:10px 12px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
          <span style="font-size:13.5px;font-weight:900;color:var(--lav);">
            ${entry.num}. ${entry.dir === 'H' ? '→ По горизонтали' : '↓ По вертикали'}: «${entry.word.ru}» (${entry.word.letters.length} б.)
          </span>
          <button id="cw-hint" class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:11.5px;">💡 Буква</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          ${cw.entries.map((e, i) => `
            <button class="wish-tag ${i === activeEntryIdx ? 'active' : ''}" data-cw="${i}" style="${solvedEntries.has(i) ? 'background:#3BB784;border-color:#3BB784;color:#fff;' : ''}">
              ${e.num}. ${e.word.ru}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="kb-wrap">
        ${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, ri) => `
          <div class="kb-row">
            ${row.split('').map((ch) => `<button class="kb-key" data-k="${ch}">${ch}</button>`).join('')}
            ${ri === 2 ? `<button class="kb-key wide" data-k="BACK">⌫</button>` : ''}
          </div>
        `).join('')}
      </div>
    `;

    ctx.stage.querySelector('#cw-hint').addEventListener('click', () => {
      const e = cw.entries[activeEntryIdx];
      const cell = e.cells.find((x) => userGrid[x.r][x.c] !== x.letter);
      if (cell) {
        userGrid[cell.r][cell.c] = cell.letter;
        sfx.click();
        checkSolved();
        render();
      }
    });

    ctx.stage.querySelectorAll('[data-cw]').forEach((b) => {
      b.addEventListener('click', () => {
        activeEntryIdx = Number(b.dataset.cw);
        activePos = 0;
        render();
      });
    });

    ctx.stage.querySelectorAll('.cw-cell[data-r]').forEach((el) => {
      el.addEventListener('click', () => {
        const r = Number(el.dataset.r);
        const c = Number(el.dataset.c);
        const matches = cw.entries.map((e, idx) => ({ idx, pos: e.cells.findIndex((x) => x.r === r && x.c === c) })).filter((x) => x.pos !== -1);
        if (matches.length) {
          // Toggle between H and V if clicking an intersection
          const other = matches.find((m) => m.idx !== activeEntryIdx) || matches[0];
          activeEntryIdx = other.idx;
          activePos = other.pos;
          render();
        }
      });
    });

    ctx.stage.querySelectorAll('[data-k]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.k;
        sfx.click();
        const e = cw.entries[activeEntryIdx];
        const cell = e.cells[activePos];
        if (k === 'BACK') {
          if (userGrid[cell.r][cell.c]) {
            userGrid[cell.r][cell.c] = '';
          } else if (activePos > 0) {
            activePos -= 1;
            const prev = e.cells[activePos];
            userGrid[prev.r][prev.c] = '';
          }
        } else {
          userGrid[cell.r][cell.c] = k;
          if (activePos < e.cells.length - 1) activePos += 1;
          checkSolved();
        }
        render();
      });
    });
  }

  render();
}
