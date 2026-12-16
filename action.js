// Games 16-21: Find the Fake, Wheel of Fortune, Survival Streak, Audio Blitz, In Context, Boss Battle

import { sfx, speakWord, speakSentence } from './audio.js';
import { shuffle, pickDistractors } from './helpers.js';

// 16. FIND THE FAKE (Найди фейк среди 4 пар)
export function runFake(ctx) {
  const rounds = 6;
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function render() {
    if (idx >= rounds) {
      ctx.finish({ coins, xp: 22, mistakes, summary: `Разоблачено ${rounds} фейковых пар!` });
      return;
    }
    const four = shuffle(ctx.allWords).slice(0, 4);
    const fakeIdx = Math.floor(Math.random() * 4);
    const fakeWord = four[fakeIdx];
    const wrongRu = pickDistractors(fakeWord, ctx.allWords.filter((w) => !four.some((f) => f.id === w.id)), 1)[0]?.ru
      || pickDistractors(fakeWord, ctx.allWords, 1)[0].ru;

    const cards = four.map((w, i) => ({
      word: w,
      ru: i === fakeIdx ? wrongRu : w.ru,
      isFake: i === fakeIdx
    }));

    ctx.setSub(`Раунд ${idx + 1}/${rounds}`);
    ctx.stage.innerHTML = `
      <div class="prompt-box" style="padding:14px;">
        <div style="font-size:30px;">🕵️</div>
        <div style="font-weight:900;font-size:17px;">Три пары верные, а одна — враньё!</div>
        <div class="muted">Нажми на фейковую пару:</div>
      </div>
      <div class="choices-grid">
        ${cards.map((c, i) => `
          <button class="choice-btn" data-fi="${i}" style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px;">
            <span style="font-weight:900;">${c.word.en}</span>
            <span style="color:var(--text-muted);">—</span>
            <span style="color:var(--accent-dark);">${c.ru}</span>
          </button>
        `).join('')}
      </div>
    `;

    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.fi);
        const ok = cards[i].isFake;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b, bi) => {
          b.disabled = true;
          if (cards[bi].isFake) b.classList.add('correct');
        });
        if (ok) {
          sfx.correct();
          speakWord(fakeWord);
          coins += 5;
          ctx.addCoins(5);
          ctx.record(fakeWord.id, true, 5);
        } else {
          sfx.wrong();
          mistakes.push(fakeWord);
          ctx.record(fakeWord.id, false, 1);
        }
        setTimeout(() => { idx += 1; render(); }, 800);
      });
    });
  }

  render();
}

// 17. WHEEL OF FORTUNE (Колесо фортуны)
export function runFortune(ctx) {
  const SEGMENTS = [
    { label: '+10 ⭐', coins: 10, color: '#F8BBD0' },
    { label: '+15 ⭐', coins: 15, color: '#D1C4E9' },
    { label: '×2 Бонус', coins: 22, color: '#FFE082' },
    { label: '+8 ⭐', coins: 8, color: '#B2DFDB' },
    { label: 'Джекпот!', coins: 30, color: '#FFAB91' },
    { label: '+12 ⭐', coins: 12, color: '#BBDEFB' }
  ];

  const rounds = ctx.words.slice(0, 4);
  let idx = 0;
  let coins = 0;
  let rotation = 0;
  let phase = 'spin';
  let currentPrize = null;
  const mistakes = [];

  function render() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 24, mistakes, summary: `Крутила колесо ${rounds.length} раза — набрано ${coins} ⭐!` });
      return;
    }
    ctx.setSub(`Спин ${idx + 1}/${rounds.length}`);
    const word = rounds[idx];

    if (phase === 'spin') {
      const sliceDeg = 360 / SEGMENTS.length;
      ctx.stage.innerHTML = `
        <div class="muted" style="text-align:center;margin-bottom:8px;">Крути барабан — потом ответь на слово, чтобы забрать приз!</div>
        <div style="position:relative;width:230px;height:230px;margin:8px auto 16px;">
          <div style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);z-index:4;font-size:24px;">🔻</div>
          <svg id="ft-wheel" viewBox="0 0 200 200" width="230" height="230" style="transition:transform 1.8s cubic-bezier(.17,.67,.22,1);transform:rotate(${rotation}deg);">
            ${SEGMENTS.map((s, i) => {
              const a1 = (i * sliceDeg - 90) * Math.PI / 180;
              const a2 = ((i + 1) * sliceDeg - 90) * Math.PI / 180;
              const x1 = 100 + 96 * Math.cos(a1), y1 = 100 + 96 * Math.sin(a1);
              const x2 = 100 + 96 * Math.cos(a2), y2 = 100 + 96 * Math.sin(a2);
              const mid = ((i + 0.5) * sliceDeg - 90) * Math.PI / 180;
              const tx = 100 + 60 * Math.cos(mid), ty = 100 + 60 * Math.sin(mid);
              return `
                <path d="M100,100 L${x1},${y1} A96,96 0 0,1 ${x2},${y2} Z" fill="${s.color}" stroke="#fff" stroke-width="2"/>
                <text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="900" fill="#2D2235">${s.label}</text>
              `;
            }).join('')}
            <circle cx="100" cy="100" r="18" fill="#fff" stroke="#E85D88" stroke-width="4"/>
          </svg>
        </div>
        <button id="ft-spin" class="btn btn-primary btn-full">🎡 Крутить колесо!</button>
      `;

      ctx.stage.querySelector('#ft-spin').addEventListener('click', (e) => {
        e.target.disabled = true;
        sfx.click();
        const segIdx = Math.floor(Math.random() * SEGMENTS.length);
        const sliceDeg = 360 / SEGMENTS.length;
        // Align chosen segment under the top pointer
        const targetOffset = 360 - (segIdx * sliceDeg + sliceDeg / 2);
        rotation += 1080 + (targetOffset - (rotation % 360) + 360) % 360;
        const wheel = ctx.stage.querySelector('#ft-wheel');
        wheel.style.transform = `rotate(${rotation}deg)`;
        currentPrize = SEGMENTS[segIdx];
        setTimeout(() => {
          sfx.coin();
          phase = 'answer';
          render();
        }, 1900);
      });
    } else {
      const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
      ctx.stage.innerHTML = `
        <div class="prompt-box">
          <div class="mastery-badge m-learn" style="margin-bottom:8px;display:inline-block;">На кону: ${currentPrize.label}</div>
          <div class="prompt-word">${word.en} <button id="ft-say" class="icon-btn">🔊</button></div>
          <div class="muted">Ответь верно и забери выигрыш!</div>
        </div>
        <div class="choices-grid cols-2">
          ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${o.ru}</button>`).join('')}
        </div>
      `;
      ctx.stage.querySelector('#ft-say').addEventListener('click', () => speakWord(word));
      ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ok = btn.dataset.id === word.id;
          btn.classList.add(ok ? 'correct' : 'wrong');
          ctx.stage.querySelectorAll('.choice-btn').forEach((b) => (b.disabled = true));
          if (ok) {
            sfx.correct();
            speakWord(word);
            coins += currentPrize.coins;
            ctx.addCoins(currentPrize.coins);
            ctx.record(word.id, true, 5);
          } else {
            sfx.wrong();
            mistakes.push(word);
            ctx.record(word.id, false, 1);
          }
          setTimeout(() => { idx += 1; phase = 'spin'; render(); }, 700);
        });
      });
    }
  }

  render();
}

// 18. SURVIVAL STREAK (Цепочка на выживание — бесконечный рекорд!)
export function runStreak(ctx) {
  let score = 0;
  let coins = 0;
  let queue = shuffle(ctx.allWords);
  const mistakes = [];

  function nextWord() {
    if (!queue.length) queue = shuffle(ctx.allWords);
    const word = queue.pop();
    const askEnToRu = Math.random() < 0.65;
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    ctx.setSub(`🔥 Серия: ${score}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box">
        <div style="font-size:13px;font-weight:900;color:#C85A11;">🔥 БЕЗ ПРАВА НА ОШИБКУ · Серия ${score}</div>
        <div class="prompt-word" style="margin-top:6px;">${askEnToRu ? word.en : word.ru}</div>
        ${askEnToRu ? `<button id="st-say" class="icon-btn" style="margin-top:6px;">🔊</button>` : ''}
      </div>
      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${askEnToRu ? o.ru : o.en}</button>`).join('')}
      </div>
      <div style="text-align:center;margin-top:14px;">
        <button id="st-stop" class="btn btn-outline btn-sm">Завершить (${coins} ⭐)</button>
      </div>
    `;

    ctx.stage.querySelector('#st-say')?.addEventListener('click', () => speakWord(word));
    ctx.stage.querySelector('#st-stop').addEventListener('click', () => {
      ctx.finish({ coins, xp: Math.min(40, 10 + score * 2), bestMetric: score, summary: `Серия ${score} слов подряд!` });
    });

    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.id === word.id;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => (b.disabled = true));
        if (ok) {
          score += 1;
          const gain = score >= 10 ? 4 : 3;
          coins += gain;
          ctx.addCoins(gain);
          ctx.record(word.id, true, 5);
          sfx.correct();
          setTimeout(nextWord, 420);
        } else {
          sfx.wrong();
          mistakes.push(word);
          ctx.record(word.id, false, 1);
          setTimeout(() => ctx.finish({
            coins,
            xp: Math.min(40, 8 + score * 2),
            mistakes,
            bestMetric: score,
            summary: `Цепочка оборвалась на слове «${word.en}» — твой результат: ${score} подряд! 🔥`
          }), 700);
        }
      });
    });
  }

  nextWord();
}

// 19. AUDIO BLITZ (Аудио-блиц — настоящие MP3-озвучки!)
export function runAudioBlitz(ctx) {
  const rounds = ctx.words.slice(0, 7);
  let idx = 0;
  let coins = 0;
  const mistakes = [];

  function render() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 24, mistakes, summary: `Отличный слух! Пройдено ${rounds.length} аудио-слов 🎧` });
      return;
    }
    const word = rounds[idx];
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    ctx.setSub(`Аудио ${idx + 1}/${rounds.length}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box" style="padding:20px 16px;">
        <div class="muted" style="margin-bottom:8px;">Послушай английское слово и угадай перевод:</div>
        <div id="au-status" style="font-size:13px;font-weight:800;color:var(--lav);min-height:20px;margin-bottom:8px;">🎧 Нажми кнопку, чтобы послушать ещё раз</div>
        <div style="display:flex;justify-content:center;gap:10px;">
          <button id="au-play" class="btn btn-lav" style="font-size:17px;padding:14px 22px;">🔊 Слушать</button>
          <button id="au-slow" class="btn btn-outline" style="padding:14px 16px;">🐢 Медленно</button>
        </div>
      </div>
      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${o.ru}</button>`).join('')}
      </div>
    `;

    const statusEl = ctx.stage.querySelector('#au-status');
    const playIt = async (rate) => {
      if (statusEl) statusEl.textContent = rate < 0.8 ? '🐢 Звучит медленно...' : '🔊 Звучит произношение...';
      await speakWord(word, rate, true);
      if (statusEl) statusEl.textContent = '🎧 Можно послушать ещё раз';
    };

    // Auto-play on round start
    setTimeout(() => playIt(0.95), 140);

    ctx.stage.querySelector('#au-play').addEventListener('click', () => playIt(0.95));
    ctx.stage.querySelector('#au-slow').addEventListener('click', () => playIt(0.68));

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
          coins += 5;
          ctx.addCoins(5);
          ctx.record(word.id, true, 5);
        } else {
          sfx.wrong();
          mistakes.push(word);
          ctx.record(word.id, false, 1);
        }
        ctx.stage.querySelector('.prompt-box').insertAdjacentHTML('beforeend', `<div style="margin-top:10px;font-weight:900;font-size:18px;">${word.en} — ${word.ru}</div>`);
        setTimeout(() => { idx += 1; render(); }, 850);
      });
    });
  }

  render();
}

// 20. BOSS BATTLE (Ротация из 8 разных боссов!)
const BOSS_ROSTER = [
  {
    id: 'dragon',
    name: 'Сонный Дракон Лени',
    sprite: '🐉',
    hp: 100,
    bg: 'linear-gradient(180deg, #3A1F47, #5E3266)',
    bar: 'linear-gradient(90deg, #F3904B, #F7C767)',
    intro: 'Зевает и дышит прокрастинацией... Разбуди его словами!',
    win: 'Дракон Лени повержен и уполз спать! 🏆'
  },
  {
    id: 'goblin',
    name: 'Глитч-Гоблин Опечаток',
    sprite: '👾',
    hp: 100,
    bg: 'linear-gradient(180deg, #24214D, #433982)',
    bar: 'linear-gradient(90deg, #FF6BB8, #80DCF2)',
    intro: 'Путает буквы и хихикает... Бей по нему точными переводами!',
    win: 'Глитч-Гоблин развалился на пиксели! 🏆'
  },
  {
    id: 'octopus',
    name: 'Осьминог Забывчивости',
    sprite: '🐙',
    hp: 110,
    bg: 'linear-gradient(180deg, #16374A, #255E72)',
    bar: 'linear-gradient(90deg, #59B3F6, #80DCF2)',
    intro: 'Прячет слова в чернильном облаке — не дай ему сбежать!',
    win: 'Осьминог побеждён, память чиста! 🏆'
  },
  {
    id: 'ghost',
    name: 'Призрак «Потом Выучу»',
    sprite: '👻',
    hp: 95,
    bg: 'linear-gradient(180deg, #352445, #5C4373)',
    bar: 'linear-gradient(90deg, #D2B3E8, #F7C767)',
    intro: 'Шепчет: «Отложи до понедельника...» — изгони его!',
    win: 'Призрак прокрастинации растаял в воздухе! 🏆'
  },
  {
    id: 'cyborg',
    name: 'Киборг-Зубрёжка 3000',
    sprite: '🤖',
    hp: 115,
    bg: 'linear-gradient(180deg, #232B3A, #3E4D66)',
    bar: 'linear-gradient(90deg, #43D19E, #80DCF2)',
    intro: 'Сканирует твой словарный запас... Покажи, на что способна!',
    win: 'Киборг перегрузился от твоих знаний! 🏆'
  },
  {
    id: 'fox',
    name: 'Хитрый Лис-Подвох',
    sprite: '🦊',
    hp: 100,
    bg: 'linear-gradient(180deg, #59221D, #8F3824)',
    bar: 'linear-gradient(90deg, #F3904B, #F7C767)',
    intro: 'Подкидывает коварные переводы — не попадись!',
    win: 'Хитрый Лис перехитрён! 🏆'
  },
  {
    id: 'cactus',
    name: 'Колючий Кактус Дедлайна',
    sprite: '🌵',
    hp: 105,
    bg: 'linear-gradient(180deg, #283C24, #496637)',
    bar: 'linear-gradient(90deg, #A3BC3E, #F7C767)',
    intro: 'Колется, если тянуть с ответом — побей его серией!',
    win: 'Кактус Дедлайна сложил иголки! 🏆'
  },
  {
    id: 'king',
    name: 'Король Словаря',
    sprite: '👑',
    hp: 120,
    bg: 'linear-gradient(180deg, #4E1F28, #822F3B)',
    bar: 'linear-gradient(90deg, #F7C767, #FF99DF)',
    intro: 'Главный босс! Проверит, кто тут реально шарит в английском.',
    win: 'Король Словаря снял корону перед тобой! 👑🏆'
  }
];

export function runBoss(ctx) {
  // Auto-rotate through all 8 bosses without repeating back-to-back
  const bossIdx = (ctx.state.bossRotationIdx || 0) % BOSS_ROSTER.length;
  ctx.state.bossRotationIdx = (bossIdx + 1) % BOSS_ROSTER.length;
  const boss = BOSS_ROSTER[bossIdx];

  const maxHp = boss.hp;
  let bossHp = maxHp;
  let playerHearts = 3;
  let combo = 0;
  let coins = 0;
  let queue = shuffle(ctx.words.length >= 8 ? ctx.words : ctx.allWords);
  const mistakes = [];

  function render(hitAnim = false, feedback = '') {
    if (bossHp <= 0) {
      const jackpot = 25;
      coins += jackpot;
      ctx.addCoins(jackpot);
      ctx.finish({
        coins,
        xp: 40,
        mistakes,
        summary: `${boss.win} (+25 ⭐ бонус)`
      });
      return;
    }
    if (playerHearts <= 0) {
      ctx.finish({
        coins,
        xp: 16,
        mistakes,
        summary: `${boss.name} устоял (осталось ${bossHp}/${maxHp} HP). Попробуй реванш!`
      });
      return;
    }

    if (!queue.length) queue = shuffle(ctx.allWords);
    const word = queue.pop();
    const askEn = Math.random() < 0.6;
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    ctx.setSub(`Босс ${bossIdx + 1}/${BOSS_ROSTER.length} · ${bossHp}/${maxHp} HP`);

    const hpPct = Math.max(0, Math.round((bossHp / maxHp) * 100));

    ctx.stage.innerHTML = `
      <div class="boss-arena" style="background:${boss.bg};">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:6px;">
          <span>${boss.sprite} ${boss.name}</span>
          <span>${bossHp} / ${maxHp} HP</span>
        </div>
        <div class="bar-track" style="background:rgba(255,255,255,0.2);height:12px;margin-bottom:10px;">
          <div class="bar-fill" style="width:${hpPct}%;background:${boss.bar};"></div>
        </div>
        <div class="boss-sprite ${hitAnim ? 'hit' : ''}">${boss.sprite}</div>
        <div style="font-size:12.5px;min-height:18px;color:#FFE082;font-weight:800;">
          ${feedback || (combo >= 2 ? `⚡ Комбо ×${combo} — следующий удар КРИТ!` : boss.intro)}
        </div>
        <div style="margin-top:6px;font-size:16px;">Твои жизни: ${'❤️'.repeat(playerHearts)}${'🖤'.repeat(3 - playerHearts)}</div>
      </div>

      <div class="prompt-box" style="padding:13px;">
        <div class="prompt-word" style="font-size:22px;">${askEn ? word.en : word.ru} ${askEn ? `<button id="bs-say" class="icon-btn">🔊</button>` : ''}</div>
      </div>
      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${askEn ? o.ru : o.en}</button>`).join('')}
      </div>
    `;

    ctx.stage.querySelector('#bs-say')?.addEventListener('click', () => speakWord(word, 0.95, true));
    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.id === word.id;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => (b.disabled = true));
        if (ok) {
          combo += 1;
          const dmg = combo >= 3 ? 25 : 15;
          bossHp = Math.max(0, bossHp - dmg);
          coins += 5;
          ctx.addCoins(5);
          ctx.record(word.id, true, 5);
          sfx.correct();
          speakWord(word);
          setTimeout(() => render(true, combo >= 3 ? `💥 КРИТ −${dmg} HP!` : `⚔️ Удар −${dmg} HP!`), 420);
        } else {
          combo = 0;
          playerHearts -= 1;
          mistakes.push(word);
          ctx.record(word.id, false, 1);
          sfx.wrong();
          setTimeout(() => render(false, `😵 Промах! «${word.en}» = ${word.ru}`), 650);
        }
      });
    });
  }

  render();
}

// 21. IN CONTEXT (В контексте — живые предложения с пропуском)
function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtmlMini(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildContextSentenceHTML(word, revealed = false, ok = true) {
  const ex = (word.example || '').trim();
  const en = (word.en || '').trim();
  if (!ex) {
    const slot = revealed
      ? `<span class="ctx-slot ${ok ? 'ok' : 'fix'}">${escapeHtmlMini(en)}</span>`
      : `<span class="ctx-slot blank">_______</span>`;
    return `In English, ${slot} means «${escapeHtmlMini(word.ru)}».`;
  }

  const base = escapeRegExp(en);
  const stem = en.length >= 4 && /e$/i.test(en) ? escapeRegExp(en.slice(0, -1)) : base;
  const re = new RegExp(`\\b(${base}(?:s|es|ed|ing|d)?|${stem}(?:ed|ing))\\b`, 'i');
  const m = ex.match(re);
  if (!m) {
    const slot = revealed
      ? `<span class="ctx-slot ${ok ? 'ok' : 'fix'}">${escapeHtmlMini(en)}</span>`
      : `<span class="ctx-slot blank">_______</span>`;
    return `${escapeHtmlMini(ex)}<div style="margin-top:6px;">${slot}</div>`;
  }

  const idx = m.index;
  const matched = m[0];
  const before = escapeHtmlMini(ex.slice(0, idx));
  const after = escapeHtmlMini(ex.slice(idx + matched.length));
  const slot = revealed
    ? `<span class="ctx-slot ${ok ? 'ok' : 'fix'}">${escapeHtmlMini(matched)}</span>`
    : `<span class="ctx-slot blank">${'•'.repeat(Math.min(9, Math.max(5, matched.length)))}</span>`;
  return `${before}${slot}${after}`;
}

export function runContext(ctx) {
  const withEx = ctx.words.filter((w) => w.example && w.example.trim());
  const extraEx = ctx.allWords.filter((w) => w.example && w.example.trim() && !withEx.some((x) => x.id === w.id));
  const fallback = ctx.words.filter((w) => !withEx.some((x) => x.id === w.id));
  const pool = [...withEx, ...shuffle(extraEx), ...fallback];
  const rounds = pool.slice(0, Math.min(6, pool.length));

  let idx = 0;
  let coins = 0;
  let hintShown = false;
  const mistakes = [];

  function render() {
    if (idx >= rounds.length) {
      ctx.finish({ coins, xp: 26, mistakes, summary: `Освоено ${rounds.length} слов в живом контексте! 📖` });
      return;
    }

    const word = rounds[idx];
    const opts = shuffle([word, ...pickDistractors(word, ctx.allWords, 3)]);
    const hasRealEx = Boolean(word.example && word.example.trim());
    ctx.setSub(`Фраза ${idx + 1}/${rounds.length}`);

    ctx.stage.innerHTML = `
      <div class="prompt-box" style="padding:18px 16px;">
        <div class="muted" style="margin-bottom:8px;font-weight:800;">📖 Вставь подходящее слово по смыслу:</div>
        <div id="ctx-sentence" class="ctx-sentence">${buildContextSentenceHTML(word, false)}</div>
        <div id="ctx-hint-area" style="margin-top:10px;min-height:28px;">
          ${hasRealEx ? (hintShown
            ? `<span class="mastery-badge m-learn">💡 Подсказка: ${escapeHtmlMini(word.ru)}</span>`
            : `<button id="ctx-hint-btn" class="wish-tag" style="padding:4px 10px;font-size:12px;">💡 Подсказка (перевод)</button>`
          ) : ''}
        </div>
      </div>

      <div class="choices-grid cols-2">
        ${opts.map((o) => `<button class="choice-btn" data-id="${o.id}">${escapeHtmlMini(o.en)}</button>`).join('')}
      </div>
      <div id="ctx-after" style="margin-top:12px;text-align:center;"></div>
    `;

    ctx.stage.querySelector('#ctx-hint-btn')?.addEventListener('click', () => {
      sfx.click();
      hintShown = true;
      const area = ctx.stage.querySelector('#ctx-hint-area');
      if (area) area.innerHTML = `<span class="mastery-badge m-learn">💡 Подсказка: ${escapeHtmlMini(word.ru)}</span>`;
    });

    ctx.stage.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.id === word.id;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.stage.querySelectorAll('.choice-btn').forEach((b) => {
          b.disabled = true;
          if (b.dataset.id === word.id) b.classList.add('correct');
        });

        const sentEl = ctx.stage.querySelector('#ctx-sentence');
        if (sentEl) sentEl.innerHTML = buildContextSentenceHTML(word, true, ok);

        if (ok) {
          sfx.correct();
          const gain = hintShown ? 4 : 6;
          coins += gain;
          ctx.addCoins(gain);
          ctx.record(word.id, true, hintShown ? 4 : 5);
        } else {
          sfx.wrong();
          mistakes.push(word);
          ctx.record(word.id, false, 1);
        }

        if (hasRealEx) speakSentence(word.example, 0.92);
        else speakWord(word, 0.95);

        const afterEl = ctx.stage.querySelector('#ctx-after');
        if (afterEl) {
          afterEl.innerHTML = `
            <div class="card" style="padding:11px 12px;margin-bottom:8px;background:${ok ? 'var(--mint-soft)' : 'var(--danger-soft)'};border-color:${ok ? 'var(--mint)' : 'var(--danger)'};">
              <div style="font-weight:900;font-size:15px;">${escapeHtmlMini(word.en)} — ${escapeHtmlMini(word.ru)}</div>
              ${hasRealEx ? `<button id="ctx-listen-ex" class="btn btn-outline btn-sm" style="margin-top:7px;">🔊 Послушать фразу ещё раз</button>` : ''}
            </div>
            <button id="ctx-next" class="btn btn-primary btn-full">${idx < rounds.length - 1 ? 'Следующая фраза →' : 'Завершить ✓'}</button>
          `;
          afterEl.querySelector('#ctx-listen-ex')?.addEventListener('click', () => speakSentence(word.example, 0.9, true));
          afterEl.querySelector('#ctx-next')?.addEventListener('click', () => {
            sfx.click();
            idx += 1;
            hintShown = false;
            render();
          });
        }
      });
    });
  }

  render();
}
