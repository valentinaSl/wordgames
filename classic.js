// Classic Games: Wordle (3-word round with clear translation clues!), Word Skeleton, Letter Wheel, Typo Detective

import { sfx, speakWord } from './audio.js';
import { renderWordCardVisual } from './art.js';
import { shuffle, generateTypos } from './helpers.js';

function lettersLabel(n) {
  if (n >= 2 && n <= 4) return 'буквы';
  return 'букв';
}

// WORDLE — 3 words per game, translation + visual clue shown right away!
export function runWordle(ctx) {
  const pool = ctx.words.filter((w) => {
    const clean = w.en.replace(/[^a-zA-Z]/g, '');
    return clean.length >= 4 && clean.length <= 7;
  });
  const rounds = (pool.length >= 3 ? pool : ctx.allWords).slice(0, 3);
  let rIdx = 0;
  let coins = 0;
  const mistakes = [];

  let answer = '';
  let target = null;
  let L = 5;
  const MAX_TRIES = 5;
  let guesses = [];
  let current = '';
  let keyColors = {};
  let revealedFirst = false;

  function startWord() {
    if (rIdx >= rounds.length) {
      ctx.finish({ coins, xp: 28, mistakes, summary: `Пройдено ${rounds.length} слова в Wordle! 🟩` });
      return;
    }
    target = rounds[rIdx];
    answer = target.en.toUpperCase().replace(/[^A-Z]/g, '');
    L = answer.length;
    guesses = [];
    current = '';
    keyColors = {};
    revealedFirst = false;
    ctx.setSub(`Слово ${rIdx + 1}/${rounds.length} · ${L} ${lettersLabel(L)}`);
    render();
  }

  function evaluate(guess) {
    const res = Array(L).fill('gray');
    const ansArr = answer.split('');
    for (let i = 0; i < L; i++) {
      if (guess[i] === ansArr[i]) {
        res[i] = 'green';
        ansArr[i] = null;
      }
    }
    for (let i = 0; i < L; i++) {
      if (res[i] === 'green') continue;
      const foundIdx = ansArr.indexOf(guess[i]);
      if (foundIdx !== -1) {
        res[i] = 'yellow';
        ansArr[foundIdx] = null;
      }
    }
    return res;
  }

  function render() {
    ctx.stage.innerHTML = `
      <div class="card" style="padding:10px 12px;margin-bottom:8px;display:flex;align-items:center;gap:10px;">
        <div style="width:54px;height:44px;border-radius:10px;overflow:hidden;flex:0 0 auto;">
          ${renderWordCardVisual(target, true)}
        </div>
        <div style="flex:1;min-width:0;">
          <div class="muted" style="font-size:11.5px;">Впиши английское слово (${L} ${lettersLabel(L)}):</div>
          <div style="font-weight:900;font-size:18px;color:var(--accent-dark);">${target.ru}</div>
          ${revealedFirst ? `<div style="font-size:12px;font-weight:800;color:var(--mint);">Первая буква: ${answer[0]}</div>` : ''}
        </div>
        <div style="display:flex;gap:5px;">
          <button id="wd-say" class="icon-btn" title="Послушать">🔊</button>
          ${!revealedFirst ? `<button id="wd-first" class="icon-btn" title="Подсказать первую букву">💡</button>` : ''}
        </div>
      </div>

      <div class="wordle-board">
        ${Array.from({ length: MAX_TRIES }, (_, r) => {
          const g = guesses[r];
          const isCur = r === guesses.length;
          return `
            <div class="wordle-row">
              ${Array.from({ length: L }, (_, c) => {
                const ch = g ? g.word[c] : (isCur ? (current[c] || '') : '');
                const cls = g ? `w-${g.eval[c]}` : '';
                return `<div class="wordle-tile ${cls}" style="${L >= 7 ? 'width:36px;height:36px;font-size:17px;' : 'width:40px;height:40px;'}">${ch}</div>`;
              }).join('')}
            </div>`;
        }).join('')}
      </div>

      <div class="muted" style="text-align:center;font-size:11.5px;margin-bottom:4px;">
        🟩 буква на месте · 🟨 есть в слове, но не там · Нажми <strong>ОК</strong> для проверки
      </div>

      <div class="kb-wrap">
        ${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, ri) => `
          <div class="kb-row">
            ${ri === 2 ? `<button class="kb-key wide" data-k="ENTER">ОК</button>` : ''}
            ${row.split('').map((ch) => `<button class="kb-key ${keyColors[ch] ? `k-${keyColors[ch]}` : ''}" data-k="${ch}">${ch}</button>`).join('')}
            ${ri === 2 ? `<button class="kb-key wide" data-k="BACK">⌫</button>` : ''}
          </div>
        `).join('')}
      </div>
    `;

    ctx.stage.querySelector('#wd-say').addEventListener('click', () => speakWord(target));
    ctx.stage.querySelector('#wd-first')?.addEventListener('click', () => {
      revealedFirst = true;
      if (!current) current = answer[0];
      render();
    });
    ctx.stage.querySelectorAll('[data-k]').forEach((b) => {
      b.addEventListener('click', () => handleKey(b.dataset.k));
    });
  }

  function handleKey(k) {
    if (k === 'BACK') {
      current = current.slice(0, -1);
      sfx.click();
      render();
      return;
    }
    if (k === 'ENTER') {
      if (current.length < L) {
        sfx.wrong();
        return;
      }
      const ev = evaluate(current);
      guesses.push({ word: current, eval: ev });
      for (let i = 0; i < L; i++) {
        const ch = current[i];
        const prev = keyColors[ch];
        if (ev[i] === 'green') keyColors[ch] = 'green';
        else if (ev[i] === 'yellow' && prev !== 'green') keyColors[ch] = 'yellow';
        else if (!prev) keyColors[ch] = 'gray';
      }
      const won = current === answer;
      current = '';
      render();
      if (won) {
        sfx.correct();
        speakWord(target);
        const gain = Math.max(8, 15 - (guesses.length - 1) * 2);
        coins += gain;
        ctx.addCoins(gain);
        ctx.record(target.id, true, 5);
        setTimeout(() => { rIdx += 1; startWord(); }, 750);
      } else if (guesses.length >= MAX_TRIES) {
        sfx.wrong();
        speakWord(target);
        mistakes.push(target);
        ctx.record(target.id, false, 1);
        ctx.stage.querySelector('.card')?.insertAdjacentHTML('afterend', `<div style="text-align:center;font-weight:900;color:var(--danger);margin-bottom:6px;">Правильно: ${target.en}</div>`);
        setTimeout(() => { rIdx += 1; startWord(); }, 1100);
      }
      return;
    }
    if (/^[A-Z]$/.test(k) && current.length < L) {
      current += k;
      sfx.click();
      render();
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Backspace') handleKey('BACK');
    else if (e.key === 'Enter') handleKey('ENTER');
    else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
  };
  window.addEventListener('keydown', onKeyDown);
  ctx.onCleanup(() => window.removeEventListener('keydown', onKeyDown));

  startWord();
}

// WORD SKELETON (Скелет слова — дотыкать пропавшие буквы)
export function runSkeleton(ctx) {
  const rounds = ctx.words.slice(0, 6);
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function playRound() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 22, mistakes, summary: `Восстановлено ${rounds.length} слов!` });
      return;
    }
    const word = rounds[idx];
    const letters = word.en.toUpperCase().replace(/[^A-Z]/g, '').split('');
    const hideCount = Math.max(2, Math.floor(letters.length * 0.45));
    const hiddenIndices = shuffle(letters.map((_, i) => i)).slice(0, hideCount).sort((a, b) => a - b);
    const missingChars = hiddenIndices.map((i) => letters[i]);
    const extraChars = shuffle('AEIOURSTLN'.split('')).slice(0, 2);
    const bank = shuffle([...missingChars, ...extraChars]).map((ch, i) => ({ id: i, ch, used: false }));
    const filled = {};
    let hadErr = false;

    ctx.setSub(`Слово ${idx + 1}/${rounds.length}`);

    function render() {
      const nextSlot = hiddenIndices.find((i) => !filled[i]);
      ctx.stage.innerHTML = `
        <div class="prompt-box">
          <div style="width:92px;height:68px;border-radius:12px;overflow:hidden;margin:0 auto 8px;">
            ${renderWordCardVisual(word, true)}
          </div>
          <div style="font-size:19px;font-weight:900;margin-bottom:10px;">${word.ru} <button id="sk-say" class="icon-btn">🔊</button></div>
          <div style="display:flex;justify-content:center;gap:5px;flex-wrap:wrap;">
            ${letters.map((ch, i) => {
              const isHidden = hiddenIndices.includes(i);
              const val = isHidden ? (filled[i] || '') : ch;
              const isNext = i === nextSlot;
              return `<div class="wordle-tile ${!isHidden ? '' : isNext ? 'selected' : ''}" style="width:36px;height:40px;font-size:18px;${isHidden ? 'border-color:var(--accent);background:var(--accent-soft);' : 'background:#F6F1F8;'}">${val}</div>`;
            }).join('')}
          </div>
        </div>
        <div class="muted" style="text-align:center;margin-bottom:8px;">Нажми на пропавшие буквы по порядку:</div>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
          ${bank.map((b) => `<button class="btn btn-outline" style="min-width:46px;font-size:18px;${b.used ? 'opacity:0.25;' : ''}" data-bid="${b.id}" ${b.used ? 'disabled' : ''}>${b.ch}</button>`).join('')}
        </div>
      `;

      ctx.stage.querySelector('#sk-say').addEventListener('click', () => speakWord(word));
      ctx.stage.querySelectorAll('[data-bid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = bank.find((x) => x.id === Number(btn.dataset.bid));
          if (!item || nextSlot === undefined) return;
          if (item.ch === letters[nextSlot]) {
            item.used = true;
            filled[nextSlot] = item.ch;
            sfx.click();
            const allDone = hiddenIndices.every((i) => filled[i]);
            render();
            if (allDone) {
              sfx.correct();
              speakWord(word);
              const reward = hadErr ? 3 : 5;
              coins += reward;
              ctx.addCoins(reward);
              ctx.record(word.id, !hadErr, hadErr ? 3 : 5);
              setTimeout(() => { idx += 1; playRound(); }, 600);
            }
          } else {
            hadErr = true;
            sfx.wrong();
            mistakes.push(word);
            btn.style.borderColor = 'var(--danger)';
            setTimeout(() => (btn.style.borderColor = ''), 350);
          }
        });
      });
    }

    render();
  }

  playRound();
}

// LETTER WHEEL (Колесо букв — как Wordscapes)
export function runWheelWords(ctx) {
  const rounds = ctx.words.slice(0, 5);
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function playRound() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 24, mistakes, summary: `Собрано ${rounds.length} слов в колесе букв!` });
      return;
    }
    const word = rounds[idx];
    const target = word.en.toUpperCase().replace(/[^A-Z]/g, '');
    const tiles = shuffle(target.split('')).map((ch, i) => ({ id: i, ch }));
    let picked = [];
    let hadErr = false;

    ctx.setSub(`Слово ${idx + 1}/${rounds.length}`);

    function render() {
      const built = picked.map((id) => tiles.find((t) => t.id === id).ch).join('');
      const R = 82;
      const cx = 110;
      const cy = 110;

      ctx.stage.innerHTML = `
        <div class="prompt-box" style="padding:12px;">
          <div class="muted">Собери английское слово:</div>
          <div style="font-size:20px;font-weight:900;">${word.ru} <button id="ww-say" class="icon-btn">🔊</button></div>
          <div style="margin-top:8px;min-height:36px;font-size:24px;font-weight:900;letter-spacing:3px;color:var(--accent-dark);">
            ${built || '·'.repeat(target.length)}
          </div>
        </div>

        <div class="wheel-wrap">
          ${tiles.map((t, i) => {
            const angle = (i / tiles.length) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * R;
            const y = cy + Math.sin(angle) * R;
            const used = picked.includes(t.id);
            return `<button class="wheel-letter ${used ? 'used' : ''}" data-tid="${t.id}" style="left:${x}px;top:${y}px;">${t.ch}</button>`;
          }).join('')}
        </div>

        <div style="display:flex;justify-content:center;gap:8px;margin-top:8px;">
          <button id="ww-clear" class="btn btn-outline btn-sm">Сбросить</button>
          <button id="ww-back" class="btn btn-soft btn-sm">⌫ Убрать</button>
        </div>
      `;

      ctx.stage.querySelector('#ww-say').addEventListener('click', () => speakWord(word));
      ctx.stage.querySelector('#ww-clear').addEventListener('click', () => { picked = []; render(); });
      ctx.stage.querySelector('#ww-back').addEventListener('click', () => { picked.pop(); render(); });

      ctx.stage.querySelectorAll('[data-tid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tid = Number(btn.dataset.tid);
          if (picked.includes(tid)) return;
          sfx.click();
          picked.push(tid);
          const attempt = picked.map((id) => tiles.find((t) => t.id === id).ch).join('');
          render();
          if (attempt.length === target.length) {
            if (attempt === target) {
              sfx.correct();
              speakWord(word);
              const reward = hadErr ? 4 : 6;
              coins += reward;
              ctx.addCoins(reward);
              ctx.record(word.id, !hadErr, hadErr ? 3 : 5);
              setTimeout(() => { idx += 1; playRound(); }, 600);
            } else {
              hadErr = true;
              sfx.wrong();
              mistakes.push(word);
              setTimeout(() => { picked = []; render(); }, 450);
            }
          }
        });
      });
    }

    render();
  }

  playRound();
}

// TYPO DETECTIVE (Опечатка-детектив)
export function runTypoDetective(ctx) {
  const rounds = ctx.words.slice(0, 7);
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function render() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 22, mistakes, summary: `Проверено ${rounds.length} слов на опечатки!` });
      return;
    }
    const word = rounds[idx];
    const correct = word.en.toLowerCase();
    const typos = generateTypos(correct);
    const opts = shuffle([correct, ...typos]);
    ctx.setSub(`Дело ${idx + 1}/${rounds.length}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box">
        <div class="muted">Найди единственное правильное написание:</div>
        <div class="prompt-word" style="font-size:22px;margin-top:4px;">${word.ru} <button id="tp-say" class="icon-btn">🔊</button></div>
      </div>
      <div class="choices-grid">
        ${opts.map((o) => `<button class="choice-btn" data-val="${o}" style="font-size:18px;letter-spacing:0.5px;">${o}</button>`).join('')}
      </div>
    `;

    ctx.stage.querySelector('#tp-say').addEventListener('click', () => speakWord(word));
    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.val === correct;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => {
          b.disabled = true;
          if (b.dataset.val === correct) b.classList.add('correct');
        });
        if (ok) {
          sfx.correct();
          speakWord(word);
          coins += 4;
          ctx.addCoins(4);
          ctx.record(word.id, true, 5);
        } else {
          sfx.wrong();
          mistakes.push(word);
          ctx.record(word.id, false, 1);
        }
        setTimeout(() => { idx += 1; render(); }, 700);
      });
    });
  }

  render();
}
