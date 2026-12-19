// Games 11-15: Blitz Match, Swipe True/False, Memory, Word Bingo, Time Bomb

import { sfx, speakWord } from './audio.js';
import { renderWordCardVisual } from './art.js';
import { shuffle, pickDistractors } from './helpers.js';

// 11. BLITZ MATCH (Блиц-пары на скорость)
export function runMatch(ctx) {
  const pairs = ctx.words.slice(0, 6);
  const tiles = shuffle([
    ...pairs.map((w) => ({ key: w.id, side: 'en', text: w.en, word: w, matched: false })),
    ...pairs.map((w) => ({ key: w.id, side: 'ru', text: w.ru, word: w, matched: false }))
  ]);

  let selected = null;
  let matchedCount = 0;
  let coins = 0;
  const startTime = Date.now();
  const mistakes = [];

  const timer = setInterval(() => {
    const sec = ((Date.now() - startTime) / 1000).toFixed(1);
    ctx.setSub(`⏱️ ${sec}с · ${matchedCount}/${pairs.length}`);
  }, 100);
  ctx.onCleanup(() => clearInterval(timer));

  function render() {
    ctx.stage.innerHTML = `
      <div class="muted" style="text-align:center;margin-bottom:10px;">Соедини пары «слово ↔ перевод» как можно быстрее!</div>
      <div class="match-grid">
        ${tiles.map((t, i) => `
          <button class="match-tile ${t.side} ${t.matched ? 'matched' : ''} ${selected === i ? 'selected' : ''}" data-i="${i}">
            ${t.text}
          </button>
        `).join('')}
      </div>
    `;

    ctx.stage.querySelectorAll('.match-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.i);
        const tile = tiles[i];
        if (tile.matched || selected === i) return;
        sfx.click();
        if (tile.side === 'en') speakWord(tile.word);

        if (selected === null) {
          selected = i;
          render();
          return;
        }
        const prev = tiles[selected];
        if (prev.key === tile.key && prev.side !== tile.side) {
          prev.matched = true;
          tile.matched = true;
          matchedCount += 1;
          coins += 4;
          ctx.addCoins(4);
          ctx.record(tile.word.id, true, 5);
          sfx.correct();
          selected = null;
          render();
          if (matchedCount >= pairs.length) {
            clearInterval(timer);
            const totalSec = Number(((Date.now() - startTime) / 1000).toFixed(1));
            const speedBonus = totalSec < 18 ? 10 : totalSec < 30 ? 5 : 0;
            if (speedBonus) { coins += speedBonus; ctx.addCoins(speedBonus); }
            setTimeout(() => ctx.finish({
              coins,
              xp: 24,
              mistakes,
              bestMetric: totalSec,
              lowerIsBetter: true,
              summary: `Все 6 пар за ${totalSec} сек!${speedBonus ? ` (+${speedBonus}⭐ за скорость)` : ''}`
            }), 450);
          }
        } else {
          sfx.wrong();
          mistakes.push(tile.word);
          ctx.record(tile.word.id, false, 1);
          const a = selected;
          selected = null;
          btn.classList.add('wrong');
          ctx.stage.querySelector(`[data-i="${a}"]`)?.classList.add('wrong');
          setTimeout(render, 360);
        }
      });
    });
  }

  render();
}

// 12. SWIPE TRUE/FALSE (Свайп: Правда или Ложь)
export function runSwipe(ctx) {
  const baseWords = ctx.words.slice(0, 10);
  const deck = baseWords.map((w) => {
    const isTrue = Math.random() < 0.5;
    const shownRu = isTrue ? w.ru : pickDistractors(w, ctx.allWords, 1)[0].ru;
    return { word: w, shownRu, isTrue };
  });

  let idx = 0;
  let combo = 0;
  let coins = 0;
  let locked = false;
  let nextTimer = null;
  const mistakes = [];

  function goNext() {
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
    locked = false;
    idx += 1;
    render();
  }

  function answer(userSaysTrue) {
    if (locked) return;
    locked = true;
    const card = deck[idx];
    const ok = userSaysTrue === card.isTrue;
    let gain = 0;
    if (ok) {
      combo += 1;
      gain = combo >= 4 ? 5 : 3;
      coins += gain;
      ctx.addCoins(gain);
      ctx.record(card.word.id, true, 4);
      sfx.correct();
    } else {
      combo = 0;
      mistakes.push(card.word);
      ctx.record(card.word.id, false, 1);
      sfx.wrong();
    }

    ctx.setSub(`Карточка ${idx + 1}/${deck.length} · Комбо ×${combo}`);

    const cardEl = ctx.stage.querySelector('#sw-card');
    const fbEl = ctx.stage.querySelector('#sw-feedback');
    const btnsEl = ctx.stage.querySelector('#sw-btns');
    if (cardEl) {
      cardEl.style.transform = '';
      cardEl.style.borderColor = ok ? 'var(--mint)' : 'var(--danger)';
      cardEl.style.background = ok ? 'var(--mint-soft)' : 'var(--danger-soft)';
    }
    if (fbEl) {
      fbEl.style.display = 'block';
      fbEl.style.background = ok ? '#E8FAF3' : '#FDECEC';
      fbEl.style.color = ok ? '#126E4B' : '#B0222E';
      fbEl.style.border = `1.5px solid ${ok ? 'var(--mint)' : 'var(--danger)'}`;
      if (ok) {
        fbEl.innerHTML = card.isTrue
          ? `✅ Правильно! +${gain} · <b>${card.word.en}</b> — ${card.word.ru}`
          : `✅ Правильно, это ложь! +${gain}<div style="font-weight:700;margin-top:3px;">Настоящий перевод: <b>${card.word.ru}</b></div>`;
      } else {
        fbEl.innerHTML = card.isTrue
          ? `❌ Неверно — это была <b>Правда</b>!<div style="font-weight:700;margin-top:3px;">${card.word.en} — <b>${card.word.ru}</b></div>`
          : `❌ Неверно — это была <b>Ложь</b>!<div style="font-weight:700;margin-top:3px;">Правильно: ${card.word.en} — <b>${card.word.ru}</b></div>`;
      }
    }
    if (btnsEl) {
      btnsEl.style.gridTemplateColumns = '1fr';
      btnsEl.innerHTML = `<button id="sw-next" class="btn btn-primary btn-full" style="padding:14px;font-size:16px;">Дальше →</button>`;
      btnsEl.querySelector('#sw-next').addEventListener('click', goNext);
    }

    nextTimer = setTimeout(goNext, ok ? 1100 : 2100);
  }

  function render() {
    if (idx >= deck.length) {
      ctx.finish({ coins, xp: 24, mistakes, summary: `Пройдено ${deck.length} карточек в свайп-блице!` });
      return;
    }
    const card = deck[idx];
    ctx.setSub(`Карточка ${idx + 1}/${deck.length} · Комбо ×${combo}`);

    ctx.stage.innerHTML = `
      <div class="muted" style="text-align:center;">Свайпни вправо (Правда ✅) или влево (Ложь ❌)</div>
      <div id="sw-card" class="swipe-card">
        <div style="width:110px;height:80px;border-radius:14px;overflow:hidden;margin:0 auto 10px;">
          ${renderWordCardVisual(card.word, true)}
        </div>
        <div style="font-size:26px;font-weight:900;">${card.word.en} <button id="sw-say" class="icon-btn">🔊</button></div>
        <div style="font-size:14px;color:var(--text-muted);margin:8px 0;">означает</div>
        <div style="font-size:23px;font-weight:900;color:var(--accent-dark);">«${card.shownRu}»</div>
        <div id="sw-feedback" style="display:none;margin-top:12px;padding:10px 12px;border-radius:12px;font-size:14px;font-weight:900;line-height:1.35;"></div>
      </div>
      <div id="sw-btns" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button id="sw-no" class="btn" style="background:var(--danger-soft);color:#B0222E;padding:16px;font-size:16px;">❌ Ложь</button>
        <button id="sw-yes" class="btn" style="background:var(--mint-soft);color:#126E4B;padding:16px;font-size:16px;">✅ Правда</button>
      </div>
    `;

    ctx.stage.querySelector('#sw-say').addEventListener('click', (e) => { e.stopPropagation(); speakWord(card.word); });
    ctx.stage.querySelector('#sw-no').addEventListener('click', () => answer(false));
    ctx.stage.querySelector('#sw-yes').addEventListener('click', () => answer(true));

    // Touch / pointer swipe gesture
    const cardEl = ctx.stage.querySelector('#sw-card');
    let startX = null;
    cardEl.addEventListener('pointerdown', (e) => {
      if (locked || e.target.closest('button')) return;
      startX = e.clientX;
      cardEl.setPointerCapture(e.pointerId);
    });
    cardEl.addEventListener('pointermove', (e) => {
      if (locked || startX === null) return;
      const dx = e.clientX - startX;
      cardEl.style.transform = `translateX(${dx}px) rotate(${dx * 0.05}deg)`;
      cardEl.style.borderColor = dx > 35 ? 'var(--mint)' : dx < -35 ? 'var(--danger)' : 'var(--border)';
    });
    cardEl.addEventListener('pointerup', (e) => {
      if (locked || startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (dx > 65) answer(true);
      else if (dx < -65) answer(false);
      else {
        cardEl.style.transform = '';
        cardEl.style.borderColor = 'var(--border)';
      }
    });
  }

  render();
}

// 13. MEMORY (Мемори — рубашкой вверх)
export function runMemory(ctx) {
  const pairs = ctx.words.slice(0, 6);
  const deck = shuffle([
    ...pairs.map((w) => ({ key: w.id, side: 'en', text: w.en, word: w, flipped: false, matched: false })),
    ...pairs.map((w) => ({ key: w.id, side: 'ru', text: w.ru, word: w, flipped: false, matched: false }))
  ]);

  let open = [];
  let lock = false;
  let moves = 0;
  let matched = 0;
  let coins = 0;

  ctx.setSub('Ходов: 0 · 0/6');

  function render() {
    ctx.stage.innerHTML = `
      <div class="muted" style="text-align:center;margin-bottom:10px;">Переворачивай по 2 карточки и найди все пары!</div>
      <div class="match-grid">
        ${deck.map((c, i) => `
          <button class="match-tile ${c.matched ? 'matched' : c.flipped ? c.side : 'facedown'}" data-i="${i}">
            ${c.flipped || c.matched ? c.text : '✦'}
          </button>
        `).join('')}
      </div>
    `;

    ctx.stage.querySelectorAll('.match-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.i);
        const card = deck[i];
        if (lock || card.flipped || card.matched) return;
        sfx.click();
        card.flipped = true;
        if (card.side === 'en') speakWord(card.word);
        open.push(i);
        render();

        if (open.length === 2) {
          moves += 1;
          lock = true;
          const [a, b] = open;
          if (deck[a].key === deck[b].key && deck[a].side !== deck[b].side) {
            deck[a].matched = true;
            deck[b].matched = true;
            matched += 1;
            coins += 5;
            ctx.addCoins(5);
            ctx.record(deck[a].word.id, true, 5);
            sfx.correct();
            open = [];
            lock = false;
            ctx.setSub(`Ходов: ${moves} · ${matched}/${pairs.length}`);
            render();
            if (matched >= pairs.length) {
              const bonus = moves <= 10 ? 8 : 0;
              if (bonus) { coins += bonus; ctx.addCoins(bonus); }
              setTimeout(() => ctx.finish({
                coins,
                xp: 24,
                bestMetric: moves,
                lowerIsBetter: true,
                summary: `Все 6 пар открыты за ${moves} ходов!`
              }), 450);
            }
          } else {
            ctx.setSub(`Ходов: ${moves} · ${matched}/${pairs.length}`);
            setTimeout(() => {
              deck[a].flipped = false;
              deck[b].flipped = false;
              open = [];
              lock = false;
              render();
            }, 720);
          }
        }
      });
    });
  }

  render();
}

// 14. WORD BINGO (Бинго слов 3x3 — rock-solid, zero freeze!)
export function runBingo(ctx) {
  // Always pick 9 strictly unique words
  const seenIds = new Set();
  const uniquePool = [];
  for (const w of [...ctx.words, ...ctx.allWords]) {
    if (!seenIds.has(w.id)) {
      seenIds.add(w.id);
      uniquePool.push(w);
    }
    if (uniquePool.length >= 9) break;
  }
  const boardWords = shuffle(uniquePool);
  const callOrder = shuffle([...boardWords]);
  const stamped = Array(boardWords.length).fill(false);
  let callIdx = 0;
  let coins = 0;
  let bingosAwarded = 0;
  let wrongOnCurrent = 0;
  let busy = false;
  const mistakes = [];

  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  function getCompletedLines() {
    return LINES.filter((line) => line.every((i) => stamped[i]));
  }

  function render() {
    const completedLines = getCompletedLines();
    const goldCells = new Set(completedLines.flat());

    if (callIdx >= callOrder.length || stamped.every(Boolean)) {
      ctx.finish({ coins, xp: 28, mistakes, summary: `Фулл-хаус в Бинго! Закрыто линий: ${completedLines.length} 🎲` });
      return;
    }

    const target = callOrder[callIdx];
    ctx.setSub(`Бинго · ${callIdx + 1}/${callOrder.length} · Линий: ${completedLines.length}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box" style="padding:13px;">
        <div class="muted">Найди и закрой на поле слово:</div>
        <div class="prompt-word" style="font-size:22px;color:var(--accent-dark);">${target.ru} <button id="bg-say" class="icon-btn" title="Подсказка аудио">🔊</button></div>
        ${wrongOnCurrent >= 2 ? `<div style="font-size:12px;font-weight:800;color:var(--mint);margin-top:4px;">Подсказка: начинается на «${target.en[0].toUpperCase()}»</div>` : ''}
      </div>

      <div class="match-grid" style="grid-template-columns:repeat(3,1fr);">
        ${boardWords.map((w, i) => {
          const isSt = stamped[i];
          const isGold = goldCells.has(i);
          const style = isGold
            ? 'background:#FFF3C4;border-color:#F5A623;color:#8D5700;'
            : isSt
              ? 'background:var(--mint-soft);border-color:var(--mint);color:#126A4A;'
              : '';
          return `
            <button class="match-tile" data-bi="${i}" style="min-height:74px;${style}" ${isSt ? 'disabled' : ''}>
              ${isSt ? `${isGold ? '🏆' : '⭐'}<br/>${w.en}` : w.en}
            </button>`;
        }).join('')}
      </div>

      ${completedLines.length > 0 ? `
        <div style="text-align:center;margin-top:12px;">
          <div style="font-weight:900;color:var(--mint);margin-bottom:8px;">🎉 БИНГО (${completedLines.length} лин.)! Можешь закончить или добить всё поле!</div>
          <button id="bg-claim" class="btn btn-primary btn-sm">🏆 Завершить (${coins} ⭐)</button>
        </div>
      ` : ''}
    `;

    ctx.stage.querySelector('#bg-say').addEventListener('click', () => speakWord(target, 0.95, true));
    ctx.stage.querySelector('#bg-claim')?.addEventListener('click', () => {
      ctx.finish({ coins, xp: 24, mistakes, summary: `Бинго! Закрыто линий: ${completedLines.length} 🎲` });
    });

    ctx.stage.querySelectorAll('[data-bi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (busy) return;
        const i = Number(btn.dataset.bi);
        if (stamped[i]) return;
        if (boardWords[i].id === target.id) {
          busy = true;
          stamped[i] = true;
          wrongOnCurrent = 0;
          sfx.correct();
          speakWord(target);
          coins += 4;
          ctx.addCoins(4);
          ctx.record(target.id, true, 5);
          const linesNow = getCompletedLines().length;
          if (linesNow > bingosAwarded) {
            const extra = (linesNow - bingosAwarded) * 10;
            bingosAwarded = linesNow;
            coins += extra;
            ctx.addCoins(extra);
            sfx.win();
          }
          callIdx += 1;
          setTimeout(() => {
            busy = false;
            render();
          }, 120);
        } else {
          wrongOnCurrent += 1;
          sfx.wrong();
          mistakes.push(target);
          ctx.record(target.id, false, 1);
          btn.classList.add('wrong');
          setTimeout(() => {
            btn.classList.remove('wrong');
            if (wrongOnCurrent === 2) render();
          }, 320);
        }
      });
    });
  }

  render();
}

// 15. TIME BOMB (Бомба с таймером)
export function runBomb(ctx) {
  const rounds = ctx.words.slice(0, 8);
  let idx = 0;
  let lives = 3;
  let coins = 0;
  let timeLeft = 7.0;
  let timer = null;
  const mistakes = [];

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }
  ctx.onCleanup(stopTimer);

  function nextRound() {
    stopTimer();
    if (idx >= rounds.length || lives <= 0) {
      ctx.finish({
        coins,
        xp: 25,
        mistakes,
        summary: lives > 0 ? `Обезвредила все ${rounds.length} бомб! 💣` : `Бомба рванула на слове ${idx}/${rounds.length}!`
      });
      return;
    }

    const word = rounds[idx];
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    timeLeft = 7.0;
    ctx.setSub(`💣 ${idx + 1}/${rounds.length} · ${'❤️'.repeat(lives)}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box" style="background:linear-gradient(180deg,#FFF5F5,#FFF);">
        <div style="font-size:44px;line-height:1;">💣</div>
        <div class="bar-track" style="margin:8px 0 10px;height:12px;">
          <div id="bm-bar" class="bar-fill" style="width:100%;background:linear-gradient(90deg,#FF9F43,#EE5253);transition:width 0.1s linear;"></div>
        </div>
        <div class="prompt-word">${word.en}</div>
        <div class="muted">Успей выбрать перевод!</div>
      </div>
      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${o.ru}</button>`).join('')}
      </div>
    `;

    speakWord(word);

    const barEl = ctx.stage.querySelector('#bm-bar');
    timer = setInterval(() => {
      timeLeft -= 0.1;
      if (barEl) barEl.style.width = `${Math.max(0, (timeLeft / 7) * 100)}%`;
      if (timeLeft <= 0) {
        stopTimer();
        lives -= 1;
        sfx.wrong();
        mistakes.push(word);
        ctx.record(word.id, false, 1);
        idx += 1;
        setTimeout(nextRound, 450);
      }
    }, 100);

    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopTimer();
        const ok = btn.dataset.id === word.id;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => (b.disabled = true));
        if (ok) {
          sfx.correct();
          const gain = timeLeft > 3.5 ? 5 : 4;
          coins += gain;
          ctx.addCoins(gain);
          ctx.record(word.id, true, 5);
        } else {
          sfx.wrong();
          lives -= 1;
          mistakes.push(word);
          ctx.record(word.id, false, 1);
        }
        idx += 1;
        setTimeout(nextRound, 520);
      });
    });
  }

  nextRound();
}
