// Pure WordGames application shell: 18 Mini-Games + SM-2 Dictionary + Pinterest Themes + Sister Wishbox

import { THEME_ITEMS, GAMES_CATALOG } from './catalog.js';
import {
  loadState, saveState, recordWordOutcome, finishGameSession, touchStudyStreak,
  todayKey, dateOffsetKey, getStreakStatus, hasWeeklyFreezeAvailable, toggleFavoriteGame,
  ensurePetWorld, awardPetCoins
} from './store.js';
import { loadVideosCatalog, renderVideosTab, closeVideoPlayer } from './videos.js?v=22';
import { renderPetTab, setPetSubTab, syncMilestoneUnlocks, clearPetTimers } from './petworld.js?v=26';
import { getMasteryLevel, isWordDue, selectPracticeWords, formatNextReview } from './srs.js';
import { renderWordCardVisual } from './art.js';
import { sfx, speakWord, speakSentence, preloadWordsAudio, setMuted, isMuted } from './audio.js';
import {
  initCloudAuth, getCloudUser, pullCloudState, pushCloudState, mergeStates,
  sendMagicLink, signInWithEmailPassword, signUpWithEmailPassword, signOutCloud,
  fetchGrammarMood
} from './cloud.js';

import { runFilword, runCipher, runPixelArt, runCrossword } from './puzzles.js';
import { runWordle, runSkeleton, runWheelWords, runTypoDetective } from './classic.js';
import { runMatch, runSwipe, runMemory, runBingo, runBomb } from './fast.js';
import { runFake, runFortune, runStreak, runAudioBlitz, runContext, runBoss, buildContextSentenceHTML } from './action.js';

const GAME_RUNNERS = {
  filword: runFilword,
  cipher: runCipher,
  pixelart: runPixelArt,
  crossword: runCrossword,
  wordle: runWordle,
  skeleton: runSkeleton,
  wheelwords: runWheelWords,
  typo: runTypoDetective,
  match: runMatch,
  swipe: runSwipe,
  memory: runMemory,
  bingo: runBingo,
  bomb: runBomb,
  fake: runFake,
  fortune: runFortune,
  streak: runStreak,
  audio: runAudioBlitz,
  context: runContext,
  boss: runBoss
};

let state = loadState();
let vocabData = { weeks: [] };
let baseWords = [];
let allWords = [];
let currentTab = 'pet';
let gameFilter = 'all';
let wordWeekFilter = 'all';
let wishCategory = '🎮 Идея игры';
let addWordDraft = null;
let addWordLoading = false;
let addWordError = '';
let activeGameCleanups = [];
let grammarStatus = null;
let recentShownWordIds = [];

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function rebuildAllWords() {
  const custom = Array.isArray(state.customWords) ? state.customWords : [];
  const seen = new Set(baseWords.map((w) => (w.en || '').toLowerCase()));
  const cleanCustom = custom
    .filter((w) => w && w.en && w.ru && !seen.has(w.en.toLowerCase()))
    .map((w) => ({ ...w, week: 'my', custom: true }));
  allWords = [...baseWords, ...cleanCustom];
}

const $main = document.getElementById('main-view');
const $overlay = document.getElementById('game-overlay');
const $gameStage = document.getElementById('game-stage');
const $modal = document.getElementById('modal-root');
const $toast = document.getElementById('toast-root');

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $toast.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'autumn_lilac');
}

function updateHUD() {
  applyTheme();
  const pw = ensurePetWorld(state);
  const coinsEl = document.getElementById('hud-coins-val');
  if (coinsEl) coinsEl.textContent = pw.coins || 0;
  const st = getStreakStatus(state);
  const streakBtn = document.getElementById('hud-streak-btn');
  document.getElementById('hud-streak-val').textContent = st.activeStreak;
  if (streakBtn) {
    streakBtn.classList.toggle('streak-lit', st.studiedToday && st.activeStreak > 0);
    streakBtn.title = st.canFreezeSave
      ? `Серия ${st.activeStreak} дн. — заморозка ❄️ готова спасти её сегодня!`
      : `Серия: ${st.activeStreak} дн. (рекорд: ${state.bestStreak || st.activeStreak})`;
  }
  document.getElementById('hud-sound-btn').textContent = isMuted() ? '🔇' : '🔊';
  const cloudBtn = document.getElementById('hud-cloud-btn');
  const user = getCloudUser();
  if (cloudBtn) {
    cloudBtn.textContent = user ? '☁️ ✔' : '☁️ Войти';
    cloudBtn.title = user ? `Синхронизация: ${user.email}` : 'Привязать почту (чтобы прогресс не пропал)';
  }
}

// ==================== STREAK & WEEKLY FREEZE MODAL ====================
function openStreakModal() {
  const st = getStreakStatus(state);
  const freezeAvail = hasWeeklyFreezeAvailable(state);
  const studySet = new Set(state.studyDays || []);
  const dayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const last7 = [];
  for (let offset = 6; offset >= 0; offset--) {
    const key = dateOffsetKey(offset);
    const d = new Date(key + 'T12:00:00');
    last7.push({
      key,
      label: dayNames[d.getDay()],
      done: studySet.has(key),
      frozen: state.freezeUsedDate === key && !studySet.has(key),
      isToday: offset === 0
    });
  }

  $modal.classList.remove('hidden');
  $modal.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <h3 style="margin:0;font-size:18px;font-weight:900;">🔥 Огонёк и серия</h3>
        <button id="st-close" class="icon-btn">✕</button>
      </div>

      <div style="font-size:48px;line-height:1.1;margin-top:4px;">${st.studiedToday ? '🔥' : (st.activeStreak > 0 ? '🕯️' : '✨')}</div>
      <div style="font-size:28px;font-weight:900;color:var(--accent-dark);">${st.activeStreak} ${st.activeStreak === 1 ? 'день' : (st.activeStreak >= 2 && st.activeStreak <= 4 ? 'дня' : 'дней')} подряд</div>
      <div class="muted" style="margin-top:2px;">
        Рекорд: <b>${Math.max(state.bestStreak || 0, st.activeStreak)}</b> · ${st.studiedToday ? 'Сегодня огонёк уже зажжён!' : (st.activeStreak > 0 ? 'Сыграй 1 раунд сегодня, чтобы не потерять серию' : 'Сыграй любую игру — зажжёшь серию!')}
      </div>

      <div class="streak-week-row">
        ${last7.map((d) => `
          <div class="streak-day-cell ${d.done ? 'done' : ''} ${d.frozen ? 'frozen' : ''} ${d.isToday ? 'today' : ''}">
            <span>${d.label}</span>
            <span style="font-size:16px;">${d.done ? '🔥' : (d.frozen ? '❄️' : '·')}</span>
          </div>
        `).join('')}
      </div>

      <div class="card" style="text-align:left;padding:11px 13px;margin-bottom:0;background:${freezeAvail ? '#EBF7FD' : 'var(--surface-soft)'};border-color:${freezeAvail ? '#87CBEF' : 'var(--border)'};">
        <div style="font-weight:900;font-size:13.5px;">❄️ Заморозка серии: ${freezeAvail ? '1 доступна на этой неделе' : 'уже использована на этой неделе'}</div>
        <div class="muted" style="font-size:12px;margin-top:3px;">
          ${st.canFreezeSave
            ? 'Пропустила вчера? Не страшно — просто сыграй сегодня, и заморозка автоматически спасёт твой огонёк!'
            : (freezeAvail
              ? 'Если случайно пропустишь 1 день, заморозка сама сработает при следующем заходе и спасёт серию. Обновляется каждый понедельник.'
              : 'Заморозка спасла твою серию на этой неделе — новая бесплатная появится в понедельник!')}
        </div>
      </div>
    </div>
  `;

  $modal.querySelector('#st-close').addEventListener('click', () => $modal.classList.add('hidden'));
}

// ==================== DAILY CHALLENGE (3-game smart mix) ====================
const DC_SLOTS = [
  ['match', 'swipe', 'memory', 'fake', 'bingo'],
  ['context', 'audio', 'context', 'typo', 'skeleton'],
  ['boss', 'fortune', 'pixelart', 'wheelwords', 'cipher']
];

function buildDailyPlaylist() {
  const picked = [];
  for (const bucket of DC_SLOTS) {
    const avail = bucket.filter((id) => GAME_RUNNERS[id] && !picked.includes(id));
    picked.push(avail[Math.floor(Math.random() * avail.length)]);
  }
  return picked;
}

function getOrCreateDailyChallenge(forceNew = false) {
  const today = todayKey();
  const dc = state.dailyChallenge;
  if (!forceNew && dc && dc.date === today && Array.isArray(dc.games) && dc.games.length === 3) {
    return dc;
  }
  state.dailyChallenge = {
    date: today,
    games: buildDailyPlaylist(),
    step: 0,
    completed: false,
    totalScore: 0
  };
  saveState(state);
  return state.dailyChallenge;
}

function startDailyChallenge(bonus = false) {
  const dc = getOrCreateDailyChallenge(bonus);
  if (dc.completed && !bonus) {
    return startDailyChallenge(true);
  }
  const idx = Math.min(dc.step || 0, dc.games.length - 1);
  launchGame(dc.games[idx], { isDailyChallenge: true });
}

// ==================== EMAIL CLOUD SYNC MODAL ====================
function openCloudModal() {
  const user = getCloudUser();
  let mode = 'password'; // 'password' | 'magic'

  function draw() {
    $modal.classList.remove('hidden');
    if (user) {
      $modal.innerHTML = `
        <div class="modal-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;font-size:18px;font-weight:900;">☁️ Облако подключено</h3>
            <button id="cl-close" class="icon-btn">✕</button>
          </div>
          <div class="card" style="background:var(--mint-soft);border-color:var(--mint);padding:12px;">
            <div style="font-weight:900;font-size:14px;color:#126A4A;">✓ Привязано к почте</div>
            <div style="font-weight:800;font-size:14px;margin-top:3px;word-break:break-all;">${user.email}</div>
            <div class="muted" style="margin-top:4px;">Весь прогресс по словам, повторения SM-2 и рекорды сохраняются автоматически. На новом телефоне просто войди с этой же почтой!</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="cl-sync-now" class="btn btn-primary btn-sm">🔄 Синхронизировать</button>
            <button id="cl-logout" class="btn btn-outline btn-sm">Выйти</button>
          </div>
        </div>
      `;
      $modal.querySelector('#cl-close').addEventListener('click', () => $modal.classList.add('hidden'));
      $modal.querySelector('#cl-sync-now').addEventListener('click', async () => {
        const ok = await pushCloudState(state);
        toast(ok ? 'Прогресс сохранён в облако ☁️' : 'Не удалось синхронизировать');
      });
      $modal.querySelector('#cl-logout').addEventListener('click', async () => {
        await signOutCloud();
        updateHUD();
        $modal.classList.add('hidden');
        render();
        toast('Вышли из аккаунта');
      });
      return;
    }

    $modal.innerHTML = `
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0;font-size:18px;font-weight:900;">☁️ Привязать почту</h3>
          <button id="cl-close" class="icon-btn">✕</button>
        </div>
        <div class="muted" style="margin-bottom:10px;">
          Твой прогресс по словам и график повторений сохранятся в облаке — при смене телефона ничего не пропадёт!
        </div>

        <div class="filter-row" style="margin-bottom:10px;">
          <button class="filter-pill ${mode === 'password' ? 'active' : ''}" data-clm="password">🔑 Почта и пароль</button>
          <button class="filter-pill ${mode === 'magic' ? 'active' : ''}" data-clm="magic">✉️ Ссылка на почту</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <input id="cl-email" type="email" class="text-input" placeholder="Твоя почта (например, name@gmail.com)" />
          ${mode === 'password' ? `<input id="cl-pass" type="password" class="text-input" placeholder="Пароль (минимум 6 символов)" />` : ''}
          <div id="cl-msg" style="font-size:12.5px;font-weight:800;min-height:18px;color:var(--accent-dark);"></div>

          ${mode === 'magic' ? `
            <button id="cl-send-magic" class="btn btn-primary btn-full">✉️ Отправить ссылку для входа</button>
            <div class="muted" style="font-size:11.5px;text-align:center;">Придёт письмо без пароля — просто нажми на ссылку в письме.</div>
          ` : `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button id="cl-login-pw" class="btn btn-primary">Войти</button>
              <button id="cl-signup-pw" class="btn btn-lav">Создать</button>
            </div>
          `}
        </div>
      </div>
    `;

    $modal.querySelector('#cl-close').addEventListener('click', () => $modal.classList.add('hidden'));
    $modal.querySelectorAll('[data-clm]').forEach((b) => {
      b.addEventListener('click', () => { sfx.click(); mode = b.dataset.clm; draw(); });
    });

    const msgEl = $modal.querySelector('#cl-msg');
    const getEmail = () => ($modal.querySelector('#cl-email').value || '').trim();

    $modal.querySelector('#cl-send-magic')?.addEventListener('click', async (e) => {
      const email = getEmail();
      if (!email || !email.includes('@')) { msgEl.textContent = 'Введи корректную почту'; return; }
      e.target.disabled = true;
      msgEl.textContent = 'Отправляем письмо...';
      const res = await sendMagicLink(email);
      e.target.disabled = false;
      if (res.ok) {
        sfx.correct();
        msgEl.style.color = '#126A4A';
        msgEl.textContent = '✓ Письмо отправлено! Открой почту и нажми на ссылку для входа.';
      } else {
        msgEl.style.color = 'var(--danger)';
        const err = String(res.error || '');
        msgEl.textContent = /rate limit/i.test(err) ? 'Лимит писем исчерпан — войди через «🔑 Почта и пароль», там письмо не нужно!' : err;
      }
    });

    $modal.querySelector('#cl-login-pw')?.addEventListener('click', async (e) => {
      const email = getEmail();
      const pass = $modal.querySelector('#cl-pass').value || '';
      if (!email.includes('@') || pass.length < 6) { msgEl.textContent = 'Введи почту и пароль (от 6 символов)'; return; }
      e.target.disabled = true;
      const res = await signInWithEmailPassword(email, pass);
      e.target.disabled = false;
      if (res.ok) {
        await syncAfterSignIn();
        $modal.classList.add('hidden');
        toast('Вошли и синхронизировали прогресс! ☁️');
      } else {
        msgEl.textContent = 'Неверная почта или пароль (или аккаунт ещё не создан)';
      }
    });

    $modal.querySelector('#cl-signup-pw')?.addEventListener('click', async (e) => {
      const email = getEmail();
      const pass = $modal.querySelector('#cl-pass').value || '';
      if (!email.includes('@') || pass.length < 6) { msgEl.textContent = 'Введи почту и пароль (от 6 символов)'; return; }
      e.target.disabled = true;
      const res = await signUpWithEmailPassword(email, pass);
      e.target.disabled = false;
      if (res.ok) {
        if (res.needsConfirm) {
          msgEl.style.color = '#126A4A';
          msgEl.textContent = '✓ Проверь почту и подтверди аккаунт по ссылке из письма!';
        } else {
          await syncAfterSignIn();
          $modal.classList.add('hidden');
          toast('Аккаунт создан, прогресс в облаке! ☁️');
        }
      } else {
        msgEl.textContent = res.error;
      }
    });
  }

  draw();
}

async function syncAfterSignIn() {
  const cloud = await pullCloudState();
  if (cloud) {
    state = mergeStates(state, cloud);
  }
  rebuildAllWords();
  saveState(state);
  await pushCloudState(state);
  updateHUD();
  render();
}

// ==================== THEME PICKER MODAL (Free 1-click Pinterest palettes!) ====================
function openThemeModal() {
  $modal.classList.remove('hidden');
  $modal.innerHTML = `
    <div class="modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;font-size:18px;font-weight:900;">🎨 Цвета приложения</h3>
        <button id="tm-close" class="icon-btn">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        ${THEME_ITEMS.map((t) => {
          const active = (state.theme || 'autumn_lilac') === t.id;
          return `
            <button class="shop-item ${active ? 'equipped' : ''}" data-pick-theme="${t.id}" style="cursor:pointer;padding:10px;">
              <div style="font-size:24px;">${t.emoji}</div>
              <div style="font-weight:900;font-size:13px;">${t.name}</div>
              <div style="display:flex;gap:3px;margin:4px 0;">
                ${t.swatches.map((hex) => `<span style="width:15px;height:15px;border-radius:50%;background:${hex};border:1px solid rgba(0,0,0,0.12);display:inline-block;"></span>`).join('')}
              </div>
              <span class="mastery-badge ${active ? 'm-good' : 'm-new'}">${active ? 'Активна ✓' : 'Выбрать'}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  $modal.querySelector('#tm-close').addEventListener('click', () => $modal.classList.add('hidden'));
  $modal.querySelectorAll('[data-pick-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      state.theme = b.dataset.pickTheme;
      saveState(state);
      applyTheme();
      const chosen = THEME_ITEMS.find((x) => x.id === state.theme);
      toast(`Цвета: ${chosen.emoji} ${chosen.name}`);
      $modal.classList.add('hidden');
    });
  });
}

// ==================== CUSTOM WORD ADDER (Auto-translate + Picture + Audio) ====================
const QUICK_EMOJIS = ['✨', '🌸', '📖', '🌿', '☕', '🦋', '💡', '🎵'];

function fetchWithTimeout(url, ms = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

function pickAutoEmoji(en, ru, pos = '') {
  const hay = `${en} ${ru}`.toLowerCase();
  if (/cat|dog|fox|bird|animal|butterfly|кот|собак|птиц|бабоч|звер/.test(hay)) return '🦋';
  if (/flower|bloom|rose|garden|tree|leaf|forest|цвет|сад|дерев|лист|лес|трав/.test(hay)) return '🌸';
  if (/book|read|story|page|write|word|книг|чит|истор|слов|пис/.test(hay)) return '📖';
  if (/coffee|tea|cake|eat|food|sweet|drink|кофе|чай|еда|вкус|слад|пить/.test(hay)) return '☕';
  if (/music|song|sing|sound|melody|музык|песн|звук|мелод/.test(hay)) return '🎵';
  if (/idea|think|mind|smart|learn|know|иде|дум|умн|знан|мысл/.test(hay)) return '💡';
  if (/nature|wind|rain|sun|sky|sea|water|природ|ветер|дожд|солнц|неб|мор|вод/.test(hay)) return '🌿';
  if (pos === 'verb') return '⚡';
  if (pos === 'adjective') return '🌸';
  return '✨';
}

function shuffleList(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function preloadNextImage(draft) {
  if (!draft || !Array.isArray(draft.images) || draft.images.length < 2) return;
  const nextUrl = draft.images[(draft.imgIdx + 1) % draft.images.length];
  if (nextUrl) {
    const im = new Image();
    im.src = nextUrl;
  }
}

async function fetchImagePool(query, page = 1) {
  const q = (query || '').trim();
  if (!q) return { urls: [], pageCount: 1 };

  const jobs = [
    fetchWithTimeout(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20&page=${page}&mature=false&category=photograph,illustration`,
      6500
    ).then((r) => (r.ok ? r.json() : null))
  ];

  if (page === 1) {
    jobs.push(
      fetchWithTimeout(
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|mime&iiurlwidth=480&format=json&origin=*`,
        6000
      ).then((r) => (r.ok ? r.json() : null)),
      q.length >= 3
        ? fetchWithTimeout(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q.replace(/ /g, '_'))}`,
            5000
          ).then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null)
    );
  }

  const settled = await Promise.allSettled(jobs);
  const pool = [];
  let pageCount = 1;

  // 1. Openverse photos & illustrations (240+ diverse results per word!)
  const ov = settled[0]?.status === 'fulfilled' ? settled[0].value : null;
  if (ov && Array.isArray(ov.results)) {
    pageCount = Math.min(10, Math.max(1, ov.page_count || 1));
    for (const item of ov.results) {
      const u = item?.thumbnail || item?.url;
      if (u && !/\.svg(\?|$)/i.test(u)) pool.push(u);
    }
  }

  // 2. Wikimedia Commons bitmap photos (page 1 supplement)
  const cm = settled[1]?.status === 'fulfilled' ? settled[1].value : null;
  if (cm?.query?.pages) {
    for (const p of Object.values(cm.query.pages)) {
      const info = p?.imageinfo?.[0];
      if (info && /jpeg|jpg|png|webp/i.test(info.mime || '') && info.thumburl) {
        pool.push(info.thumburl);
      }
    }
  }

  // 3. Wikipedia summary thumbnail (page 1 supplement)
  const wk = settled[2]?.status === 'fulfilled' ? settled[2].value : null;
  if (wk && wk.type === 'standard') {
    const src = wk.thumbnail?.source || '';
    const isDisambig = /may refer to|commonly refers to/i.test(wk.extract || '');
    if (src && !/\.svg(\?|$)/i.test(src) && !isDisambig) pool.push(src);
  }

  const unique = [...new Set(pool)];
  return { urls: shuffleList(unique), pageCount };
}

async function translateText(text, from, to) {
  try {
    const data = await fetchWithTimeout(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&dt=bd&q=${encodeURIComponent(text)}`
    ).then((r) => r.json());
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const res = data[0].map((part) => (Array.isArray(part) ? part[0] : '')).join('').trim();
      if (res && res.toLowerCase() !== text.toLowerCase()) return res;
    }
  } catch (_) {}
  try {
    const mm = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`
    ).then((r) => r.json());
    const cand = (mm?.responseData?.translatedText || '').trim();
    if (cand && cand.toLowerCase() !== text.toLowerCase()) return cand;
  } catch (_) {}
  return '';
}

async function lookupEnglishWord(raw) {
  const clean = raw.trim().replace(/\s+/g, ' ');
  const isRussianInput = /[а-яА-ЯёЁ]/.test(clean) && !/[a-zA-Z]/.test(clean);

  let en = clean;
  let ru = '';

  if (isRussianInput) {
    ru = clean.toLowerCase();
    const translatedEn = await translateText(clean, 'ru', 'en');
    en = (translatedEn || '').replace(/^the\s+|^a\s+|^an\s+|^to\s+/i, '').trim();
    if (en && en.length < 30) en = en.charAt(0).toLowerCase() + en.slice(1);
    if (!en || !/[a-zA-Z]/.test(en)) {
      throw new Error('Не удалось перевести слово на английский');
    }
  }

  const low = en.toLowerCase();
  const [trRes, dictRes, imgRes] = await Promise.allSettled([
    isRussianInput ? Promise.resolve(ru) : translateText(en, 'en', 'ru'),
    fetchWithTimeout(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(low)}`).then((r) => (r.ok ? r.json() : null)),
    fetchImagePool(en, 1)
  ]);

  if (!isRussianInput) {
    ru = trRes.status === 'fulfilled' ? (trRes.value || '') : '';
    if (ru && en === en.toLowerCase() && ru.length < 30) {
      ru = ru.charAt(0).toLowerCase() + ru.slice(1);
    }
  }

  // Phonetic, real audio & example sentence
  let phonetic = '';
  let audio = null;
  let example = '';
  let pos = '';
  if (dictRes.status === 'fulfilled' && Array.isArray(dictRes.value) && dictRes.value[0]) {
    const entry = dictRes.value[0];
    phonetic = entry.phonetic || (entry.phonetics || []).find((p) => p.text)?.text || '';
    // Keep audio null so audio.js uses instant Google Dictionary / Google TTS instead of broken dictionaryapi.dev 404s
    audio = null;
    const meanings = entry.meanings || [];
    pos = meanings[0]?.partOfSpeech || '';
    for (const m of meanings) {
      for (const d of (m.definitions || [])) {
        if (d.example) { example = d.example; break; }
      }
      if (example) break;
    }
  }

  // Randomized image pool (Openverse + Wikimedia Commons + Wikipedia)
  const poolInfo = imgRes.status === 'fulfilled' && imgRes.value ? imgRes.value : { urls: [], pageCount: 1 };
  const images = poolInfo.urls || [];
  const image = images[0] || null;

  const emoji = pickAutoEmoji(en, ru, pos);
  const draft = {
    en,
    ru,
    phonetic,
    example,
    audio,
    image,
    images,
    imgIdx: 0,
    imgPage: 1,
    imgMaxPage: poolInfo.pageCount || 1,
    imgLoadingMore: false,
    usePhoto: Boolean(image),
    emoji
  };
  preloadNextImage(draft);
  return draft;
}

function renderAddWordBoxHTML() {
  const draft = addWordDraft;
  const currentImg = draft && draft.usePhoto ? (draft.images?.[draft.imgIdx] || draft.image || null) : null;
  const previewWord = draft ? { ...draft, image: currentImg } : null;
  const totalPics = draft?.images?.length || 0;

  return `
    <div class="card" id="add-word-card" style="background:linear-gradient(180deg, var(--surface) 0%, var(--surface-soft) 100%);border-color:var(--border);">
      <div class="card-title" style="font-size:15px;">
        <span>✨ Добавить своё слово</span>
      </div>
      <div class="muted" style="margin-bottom:8px;">
        Встретила новое слово? Впиши его на английском или русском (например, <b>corn</b> или <b>кукуруза</b>) — подберу перевод, озвучку и картинки на выбор!
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <input id="aw-input" type="text" class="text-input" placeholder="Слово (напр. corn или кукуруза)..." value="${escHtml(draft?.en || '')}" autocomplete="off" autocapitalize="none" style="flex:1;padding:10px 12px;font-size:14px;" />
        <button id="aw-search" class="btn btn-primary btn-sm" ${addWordLoading ? 'disabled' : ''}>${addWordLoading ? '⏳ Ищу...' : '🔍 Найти'}</button>
      </div>
      ${addWordError ? `<div style="margin-top:7px;font-size:12.5px;font-weight:800;color:var(--danger);">${escHtml(addWordError)}</div>` : ''}

      ${draft ? `
        <div style="margin-top:12px;padding-top:12px;border-top:1.5px dashed var(--border);">
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
            <div style="width:116px;height:88px;border-radius:14px;overflow:hidden;flex:0 0 auto;border:1.5px solid var(--border);box-shadow:var(--shadow-sm);background:var(--surface-soft);">
              ${renderWordCardVisual(previewWord, true)}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:18px;font-weight:900;">${escHtml(draft.en)}</span>
                <button id="aw-say" class="icon-btn" title="Послушать">🔊</button>
              </div>
              ${draft.phonetic ? `<div class="muted" style="font-size:12px;">${escHtml(draft.phonetic)}</div>` : ''}
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">
                ${totalPics > 0 ? `
                  <button id="aw-next-pic" class="btn btn-soft btn-sm" style="padding:5px 10px;font-size:12px;" ${draft.imgLoadingMore ? 'disabled' : ''}>${draft.imgLoadingMore ? '⏳ Ещё...' : `🔄 Другая`}</button>
                  <button id="aw-toggle-pic" class="wish-tag" style="padding:5px 9px;font-size:11.5px;">${draft.usePhoto ? '🎨 Арт' : '📷 Фото'}</button>
                ` : ''}
              </div>
            </div>
          </div>

          ${!draft.usePhoto ? `
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:9px;">
              ${QUICK_EMOJIS.map((em) => `<button class="wish-tag ${draft.emoji === em ? 'active' : ''}" data-aw-em="${em}" style="padding:4px 8px;font-size:15px;">${em}</button>`).join('')}
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:7px;">
            <input id="aw-ru" type="text" class="text-input" placeholder="Перевод на русский..." value="${escHtml(draft.ru)}" style="padding:9px 12px;font-size:14px;" />
            <input id="aw-ex" type="text" class="text-input" placeholder="Пример предложения (необязательно)" value="${escHtml(draft.example)}" style="padding:9px 12px;font-size:13px;" />
          </div>

          <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px;">
            <button id="aw-save" class="btn btn-mint btn-sm">✅ Добавить в словарь и игры</button>
            <button id="aw-cancel" class="btn btn-outline btn-sm">Отмена</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function bindAddWordBoxEvents() {
  const card = $main.querySelector('#add-word-card');
  if (!card) return;
  const inputEl = card.querySelector('#aw-input');
  const searchBtn = card.querySelector('#aw-search');

  const doSearch = async () => {
    const raw = (inputEl?.value || '').trim();
    if (!raw) {
      addWordError = 'Впиши слово на английском или русском';
      render();
      return;
    }
    if (!/[a-zA-Zа-яА-ЯёЁ]/.test(raw)) {
      addWordError = 'Введи слово буквами (например, corn или кукуруза)';
      render();
      return;
    }
    const clean = raw.replace(/\s+/g, ' ');
    if (allWords.some((w) => w.en.toLowerCase() === clean.toLowerCase())) {
      addWordError = `Слово «${clean}» уже есть в словаре!`;
      addWordDraft = null;
      render();
      return;
    }

    sfx.click();
    addWordError = '';
    addWordLoading = true;
    render();
    try {
      const result = await lookupEnglishWord(clean);
      if (allWords.some((w) => w.en.toLowerCase() === result.en.toLowerCase())) {
        addWordError = `Слово «${result.en}» уже есть в словаре!`;
        addWordDraft = null;
      } else {
        addWordDraft = result;
        if (!result.ru) {
          addWordError = 'Перевод не подтянулся сам — впиши его ниже вручную и сохрани!';
        }
      }
    } catch (_) {
      addWordDraft = /[a-zA-Z]/.test(clean)
        ? {
            en: clean,
            ru: '',
            phonetic: '',
            example: '',
            audio: null,
            image: null,
            images: [],
            imgIdx: 0,
            imgPage: 1,
            imgMaxPage: 1,
            imgLoadingMore: false,
            usePhoto: false,
            emoji: '✨'
          }
        : null;
      addWordError = /[a-zA-Z]/.test(clean)
        ? 'Не удалось достучаться до словаря — впиши перевод вручную ниже'
        : 'Не удалось перевести слово — попробуй вписать его на английском';
    }
    addWordLoading = false;
    render();
  };

  searchBtn?.addEventListener('click', doSearch);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
  });

  if (!addWordDraft) return;

  const preserveDraftFields = () => {
    addWordDraft.ru = (card.querySelector('#aw-ru')?.value || '').trim();
    addWordDraft.example = (card.querySelector('#aw-ex')?.value || '').trim();
  };

  card.querySelector('#aw-say')?.addEventListener('click', () => {
    speakWord(addWordDraft, 0.95, true);
  });

  card.querySelector('#aw-next-pic')?.addEventListener('click', async () => {
    sfx.click();
    preserveDraftFields();
    addWordDraft.usePhoto = true;

    const nextIdx = (addWordDraft.imgIdx || 0) + 1;
    if (nextIdx < (addWordDraft.images?.length || 0)) {
      addWordDraft.imgIdx = nextIdx;
      addWordDraft.image = addWordDraft.images[nextIdx];
      preloadNextImage(addWordDraft);
      render();
      return;
    }

    // Reached end of current pool: fetch next page of fresh random photos!
    if ((addWordDraft.imgPage || 1) < (addWordDraft.imgMaxPage || 1)) {
      addWordDraft.imgLoadingMore = true;
      render();
      try {
        const nextPage = (addWordDraft.imgPage || 1) + 1;
        const more = await fetchImagePool(addWordDraft.en, nextPage);
        addWordDraft.imgPage = nextPage;
        const existing = new Set(addWordDraft.images || []);
        const fresh = (more.urls || []).filter((u) => !existing.has(u));
        if (fresh.length) {
          addWordDraft.images.push(...fresh);
          addWordDraft.imgIdx = nextIdx;
          addWordDraft.image = addWordDraft.images[nextIdx];
          preloadNextImage(addWordDraft);
        } else {
          addWordDraft.imgIdx = 0;
          addWordDraft.image = addWordDraft.images[0] || null;
        }
      } catch (_) {
        addWordDraft.imgIdx = 0;
        addWordDraft.image = addWordDraft.images[0] || null;
      }
      addWordDraft.imgLoadingMore = false;
      render();
      return;
    }

    // Wrap around if all pages explored
    addWordDraft.imgIdx = 0;
    addWordDraft.image = addWordDraft.images[0] || null;
    preloadNextImage(addWordDraft);
    render();
  });

  card.querySelector('#aw-toggle-pic')?.addEventListener('click', () => {
    sfx.click();
    preserveDraftFields();
    addWordDraft.usePhoto = !addWordDraft.usePhoto;
    render();
  });

  card.querySelectorAll('[data-aw-em]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      preserveDraftFields();
      addWordDraft.emoji = b.dataset.awEm;
      render();
    });
  });

  card.querySelector('#aw-cancel')?.addEventListener('click', () => {
    sfx.click();
    addWordDraft = null;
    addWordError = '';
    render();
  });

  card.querySelector('#aw-save')?.addEventListener('click', () => {
    const ru = (card.querySelector('#aw-ru')?.value || '').trim();
    const example = (card.querySelector('#aw-ex')?.value || '').trim();
    if (!ru) {
      toast('Впиши перевод на русский ✍️');
      card.querySelector('#aw-ru')?.focus();
      return;
    }
    const chosenImg = addWordDraft.usePhoto
      ? (addWordDraft.images?.[addWordDraft.imgIdx] || addWordDraft.image || null)
      : null;
    const newWord = {
      id: 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      en: addWordDraft.en,
      ru,
      phonetic: addWordDraft.phonetic || '',
      example,
      audio: addWordDraft.audio || null,
      image: chosenImg,
      emoji: addWordDraft.emoji || '✨',
      custom: true,
      week: 'my'
    };
    if (!Array.isArray(state.customWords)) state.customWords = [];
    state.customWords.push(newWord);
    awardPetCoins(state, 5);
    rebuildAllWords();
    saveState(state);
    sfx.win();
    addWordDraft = null;
    addWordError = '';
    toast(`«${newWord.en}» добавлено (+5 ⭐ для питомца)! ✨`);
    render();
  });
}

// ==================== WISHBOX COMPONENT (Sister feedback box at bottom!) ====================
function renderWishboxHTML() {
  const tags = ['🎮 Идея игры', '📚 Новые слова', '🎨 Цвета / стиль', '🛠️ Починить баг'];
  const recent = (state.wishes || []).slice(-3).reverse();
  return `
    <div class="card wishbox-card" id="wishbox-card">
      <div class="card-title" style="font-size:15px;">
        <span>💌 Написать сестре (идеи / слова / баги)</span>
      </div>
      <div class="muted">Хочешь новую игру, поменять слова или что-то подправить? Напиши сюда:</div>
      <div class="wish-tags">
        ${tags.map((t) => `<button class="wish-tag ${t === wishCategory ? 'active' : ''}" data-wtag="${t}">${t}</button>`).join('')}
      </div>
      <textarea id="wish-input" class="wish-textarea" placeholder="Напиши, что добавить или починить..."></textarea>
      <div class="wish-actions">
        <button id="wish-wa" class="btn btn-mint btn-sm">💬 В WhatsApp</button>
        <button id="wish-copy" class="btn btn-soft btn-sm">📋 Скопировать</button>
      </div>
      ${recent.length ? `
        <div class="wish-history">
          <div style="font-weight:800;margin-bottom:4px;">Последние сообщения:</div>
          ${recent.map((w) => `<div class="wish-item"><span>${w.tag}: ${w.text}</span><span style="opacity:0.65;">${w.date}</span></div>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function bindWishboxEvents() {
  const card = $main.querySelector('#wishbox-card');
  if (!card) return;
  card.querySelectorAll('[data-wtag]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      wishCategory = b.dataset.wtag;
      card.querySelectorAll('[data-wtag]').forEach((x) => x.classList.toggle('active', x.dataset.wtag === wishCategory));
    });
  });

  const buildMessage = () => {
    const txt = (card.querySelector('#wish-input').value || '').trim();
    if (!txt) {
      toast('Сначала напиши пару слов 💌');
      return null;
    }
    const d = new Date();
    const dateStr = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    state.wishes.push({ tag: wishCategory, text: txt, date: dateStr });
    if (state.wishes.length > 20) state.wishes = state.wishes.slice(-20);
    saveState(state);
    return `[WordGames · ${wishCategory}] ${txt}`;
  };

  card.querySelector('#wish-wa').addEventListener('click', () => {
    const msg = buildMessage();
    if (!msg) return;
    sfx.coin();
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
    render();
    toast('Открыт WhatsApp — выбери чат с сестрой 💬');
  });

  card.querySelector('#wish-copy').addEventListener('click', async () => {
    const msg = buildMessage();
    if (!msg) return;
    sfx.coin();
    try {
      await navigator.clipboard.writeText(msg);
      toast('Скопировано! Отправь сестре в чат 📋');
    } catch (_) {
      toast('Сохранено в историю ниже 💌');
    }
    render();
  });
}

// ==================== TAB 1: 19 MINI-GAMES CATALOG ====================
function renderGamesTab() {
  const dueCount = allWords.filter((w) => isWordDue(state.wordProgress[w.id])).length;
  const learnedCount = allWords.filter((w) => getMasteryLevel(state.wordProgress[w.id]).key === 'good').length;
  const favIds = Array.isArray(state.favoriteGames) ? state.favoriteGames : [];
  const favSet = new Set(favIds);

  if (gameFilter === 'fav' && favIds.length === 0) gameFilter = 'all';

  let list =
    gameFilter === 'all'
      ? [...GAMES_CATALOG]
      : gameFilter === 'fav'
        ? GAMES_CATALOG.filter((g) => favSet.has(g.id))
        : GAMES_CATALOG.filter((g) => g.cat === gameFilter);

  // Always sort pinned favorite games to the top (in pin order)
  list.sort((a, b) => {
    const ai = favIds.indexOf(a.id);
    const bi = favIds.indexOf(b.id);
    if (ai >= 0 && bi >= 0) return ai - bi;
    if (ai >= 0) return -1;
    if (bi >= 0) return 1;
    return 0;
  });

  const dc = getOrCreateDailyChallenge(false);
  const dcGamesMeta = dc.games.map((id) => GAMES_CATALOG.find((g) => g.id === id)).filter(Boolean);
  const puzzlesCount = GAMES_CATALOG.filter((g) => g.cat === 'puzzles').length;
  const fastCount = GAMES_CATALOG.filter((g) => g.cat === 'fast').length;
  const buildCount = GAMES_CATALOG.filter((g) => g.cat === 'build').length;

  $main.innerHTML = `
    <div class="hero-banner">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-weight:900;font-size:17px;">📚 На сегодня: ${dueCount} слов</div>
          <div class="muted">Выучено: ${learnedCount} из ${allWords.length} · интервальное повторение</div>
        </div>
        <button id="gm-surprise" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.75);">🎲 Случайная</button>
      </div>

      <div class="dc-strip">
        <div class="dc-top">
          <div style="font-weight:900;font-size:13.5px;">${dc.completed ? '🏆 Челлендж дня пройден!' : '⚡ Челлендж дня · 3 мини-игры'}</div>
          <div class="dc-steps">
            ${dcGamesMeta.map((gm, idx) => {
              const isDone = dc.completed || idx < (dc.step || 0);
              const isCur = !dc.completed && idx === (dc.step || 0);
              return `<span class="dc-step-pill ${isDone ? 'done' : (isCur ? 'active' : '')}" title="${gm.title}">${isDone ? '✓' : gm.icon}</span>`;
            }).join('')}
          </div>
        </div>
        <button id="gm-daily-start" class="btn ${dc.completed ? 'btn-mint' : 'btn-primary'} btn-full btn-sm" style="padding:10px 14px;font-size:14px;">
          ${dc.completed
            ? `✅ Готово (${dc.totalScore || 0} ⭐) · Сыграть ещё микс`
            : ((dc.step || 0) > 0
              ? `⚡ Продолжить день (${dc.step + 1}/3: ${dcGamesMeta[dc.step]?.title || ''})`
              : '⚡ Старт дня (3 мин)')}
        </button>
      </div>
    </div>

    ${!getCloudUser() ? `
      <button id="gm-cloud-nudge" class="card" style="width:100%;text-align:left;cursor:pointer;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--surface-lav);border-style:dashed;">
        <span style="font-size:13px;font-weight:800;">☁️ Привяжи почту, чтобы прогресс не пропал при смене телефона</span>
        <span class="mastery-badge m-new">Войти</span>
      </button>
    ` : ''}

    <div class="filter-row">
      <button class="filter-pill ${gameFilter === 'all' ? 'active' : ''}" data-gf="all">Все (${GAMES_CATALOG.length})</button>
      ${favIds.length ? `<button class="filter-pill ${gameFilter === 'fav' ? 'active' : ''}" data-gf="fav">⭐ Любимые (${favIds.length})</button>` : ''}
      <button class="filter-pill ${gameFilter === 'puzzles' ? 'active' : ''}" data-gf="puzzles">🧩 Головоломки (${puzzlesCount})</button>
      <button class="filter-pill ${gameFilter === 'fast' ? 'active' : ''}" data-gf="fast">⚡ Быстрые (${fastCount})</button>
      <button class="filter-pill ${gameFilter === 'build' ? 'active' : ''}" data-gf="build">🔤 Слух и контекст (${buildCount})</button>
    </div>

    <div class="games-grid">
      ${list.map((g) => {
        const st = state.gameStats[g.id];
        const isFav = favSet.has(g.id);
        let meta = 'Новая игра';
        if (st) {
          meta = `Игр: ${st.plays}` + (st.best !== null ? ` · Рекорд: ${st.best}${g.id === 'match' ? 'с' : ''}` : '');
        }
        return `
          <div class="game-card ${isFav ? 'is-fav' : ''}" role="button" tabindex="0" data-play="${g.id}">
            <div class="game-card-top">
              <span class="game-card-icon">${g.icon}</span>
              <button type="button" class="fav-star-btn ${isFav ? 'active' : ''}" data-fav="${g.id}" title="${isFav ? 'Убрать из любимых' : 'Закрепить наверху'}" aria-label="Любимая игра">${isFav ? '★' : '☆'}</button>
            </div>
            <div class="game-card-title">${g.title}</div>
            <div class="game-card-desc">${g.desc}</div>
            <div class="game-card-meta">${meta}</div>
          </div>
        `;
      }).join('')}
    </div>

    <div style="margin-top:14px;">${renderAddWordBoxHTML()}</div>
    <div style="margin-top:12px;">${renderWishboxHTML()}</div>
  `;

  $main.querySelectorAll('[data-gf]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      gameFilter = b.dataset.gf;
      renderGamesTab();
    });
  });

  $main.querySelectorAll('[data-fav]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const added = toggleFavoriteGame(state, b.dataset.fav);
      if (added) sfx.coin();
      else sfx.click();
      toast(added ? '⭐ Закреплено в топе!' : 'Убрано из любимых');
      renderGamesTab();
    });
  });

  $main.querySelectorAll('[data-play]').forEach((card) => {
    card.addEventListener('click', () => launchGame(card.dataset.play));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launchGame(card.dataset.play); }
    });
  });

  $main.querySelector('#gm-cloud-nudge')?.addEventListener('click', () => { sfx.click(); openCloudModal(); });
  $main.querySelector('#gm-daily-start')?.addEventListener('click', () => startDailyChallenge(false));
  $main.querySelector('#gm-surprise').addEventListener('click', () => {
    const pick = list[Math.floor(Math.random() * list.length)];
    if (pick) launchGame(pick.id);
  });

  bindAddWordBoxEvents();
  bindWishboxEvents();
}

// ==================== TAB 2: DICTIONARY & FLASHCARDS ====================
function renderWordsTab() {
  const weeks = vocabData.weeks || [];
  const myCount = allWords.filter((w) => w.custom).length;
  const filtered =
    wordWeekFilter === 'all'
      ? allWords
      : wordWeekFilter === 'my'
        ? allWords.filter((w) => w.custom)
        : allWords.filter((w) => String(w.week) === String(wordWeekFilter));
  const learnedCount = allWords.filter((w) => getMasteryLevel(state.wordProgress[w.id]).key === 'good').length;
  preloadWordsAudio(filtered);

  $main.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <h2 style="margin:0;font-size:20px;font-weight:900;">📚 Словарь (${allWords.length})</h2>
      <button id="wd-flashcards" class="btn btn-primary btn-sm">🃏 Карточки</button>
    </div>

    <div class="card" style="padding:12px 14px;">
      <div style="font-weight:900;font-size:14px;">Выучено слов: ${learnedCount} / ${allWords.length}</div>
      <div class="muted">Интервальное повторение (SM-2) само возвращает старые недели в нужный день</div>
    </div>

    ${!getCloudUser() ? `
      <button id="gm-cloud-nudge" class="card" style="width:100%;text-align:left;cursor:pointer;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--surface-lav);border-style:dashed;">
        <span style="font-size:13px;font-weight:800;">☁️ Привяжи почту, чтобы прогресс не пропал при смене телефона</span>
        <span class="mastery-badge m-new">Войти</span>
      </button>
    ` : ''}

    <div class="filter-row">
      <button class="filter-pill ${wordWeekFilter === 'all' ? 'active' : ''}" data-wf="all">Все недели</button>
      <button class="filter-pill ${wordWeekFilter === 'my' ? 'active' : ''}" data-wf="my">✨ Мои слова${myCount ? ` (${myCount})` : ''}</button>
      ${weeks.map((wk) => `<button class="filter-pill ${String(wordWeekFilter) === String(wk.week) ? 'active' : ''}" data-wf="${wk.week}">Неделя ${wk.week}</button>`).join('')}
    </div>

    <div>
      ${filtered.length ? filtered.map((w) => {
        const prog = state.wordProgress[w.id];
        const m = getMasteryLevel(prog);
        return `
          <div class="word-row">
            <div style="width:58px;height:46px;border-radius:10px;overflow:hidden;flex:0 0 auto;border:1px solid var(--border);">
              ${renderWordCardVisual(w, true)}
            </div>
            <div style="flex:1;min-width:0;">
              <div class="word-en">${escHtml(w.en)} ${w.custom ? `<span title="Твоё слово" style="font-size:11px;">✨</span>` : ''} ${w.phonetic ? `<span style="font-weight:600;font-size:12px;color:var(--text-muted);">${escHtml(w.phonetic)}</span>` : ''}</div>
              <div class="word-ru">${escHtml(w.ru)}</div>
              ${w.example ? `<div class="word-ex">${buildContextSentenceHTML(w, true, true)} <button type="button" data-say-ex="${w.id}" title="Послушать фразу" style="border:none;background:none;cursor:pointer;padding:0 2px;font-size:12px;">💬</button></div>` : ''}
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
              <div style="display:flex;gap:4px;">
                ${w.custom ? `<button class="icon-btn" data-del-word="${w.id}" title="Удалить слово" style="opacity:0.75;">🗑️</button>` : ''}
                <button class="icon-btn" data-say="${w.id}" title="Озвучить">🔊</button>
              </div>
              <span class="mastery-badge ${m.cls}">${m.label}</span>
              <span style="font-size:10px;color:var(--text-muted);">${formatNextReview(prog)}</span>
            </div>
          </div>
        `;
      }).join('') : `
        <div class="card" style="text-align:center;padding:18px;">
          <div style="font-weight:900;font-size:14px;">Пока нет своих слов ✨</div>
          <div class="muted" style="margin-top:4px;">Впиши любое новое слово из книги или видео в поле ниже — оно сразу появится здесь и во всех играх!</div>
        </div>
      `}
    </div>

    <div style="margin-top:12px;">${renderAddWordBoxHTML()}</div>
    ${renderWishboxHTML()}
  `;

  $main.querySelectorAll('[data-wf]').forEach((b) => {
    b.addEventListener('click', () => { wordWeekFilter = b.dataset.wf; renderWordsTab(); });
  });

  $main.querySelectorAll('[data-say]').forEach((b) => {
    b.addEventListener('click', () => {
      const w = allWords.find((x) => x.id === b.dataset.say);
      if (w) speakWord(w, 0.95, true);
    });
  });

  $main.querySelectorAll('[data-say-ex]').forEach((b) => {
    b.addEventListener('click', () => {
      const w = allWords.find((x) => x.id === b.dataset.sayEx);
      if (w && w.example) speakSentence(w.example, 0.92, true);
    });
  });

  $main.querySelectorAll('[data-del-word]').forEach((b) => {
    b.addEventListener('click', () => {
      const wid = b.dataset.delWord;
      const target = (state.customWords || []).find((x) => x.id === wid);
      if (!target) return;
      sfx.click();
      state.customWords = (state.customWords || []).filter((x) => x.id !== wid);
      delete state.wordProgress[wid];
      rebuildAllWords();
      saveState(state);
      toast(`Слово «${target.en}» удалено`);
      renderWordsTab();
    });
  });

  $main.querySelector('#gm-cloud-nudge')?.addEventListener('click', () => { sfx.click(); openCloudModal(); });
  $main.querySelector('#wd-flashcards').addEventListener('click', () => openFlashcardWarmup(filtered));

  bindAddWordBoxEvents();
  bindWishboxEvents();
}

// Flashcard warm-up modal with association picture & native MP3 audio
function openFlashcardWarmup(list) {
  if (!list.length) return;
  preloadWordsAudio(list);
  let i = 0;
  let flipped = false;

  function draw() {
    const w = list[i];
    $modal.classList.remove('hidden');
    $modal.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="muted" style="font-weight:800;">Карточка ${i + 1} / ${list.length}</span>
          <button id="fc-close" class="icon-btn">✕</button>
        </div>
        <div id="fc-card" style="background:var(--surface-soft);border:2px solid var(--border);border-radius:18px;padding:18px;cursor:pointer;">
          <div style="width:160px;height:120px;border-radius:14px;overflow:hidden;margin:0 auto 10px;box-shadow:var(--shadow-sm);">
            ${renderWordCardVisual(w)}
          </div>
          <div style="font-size:26px;font-weight:900;">${w.en}</div>
          ${w.phonetic ? `<div class="muted">${w.phonetic}</div>` : ''}
          <button id="fc-say" class="btn btn-outline btn-sm" style="margin-top:8px;">🔊 Послушать</button>
          ${flipped ? `
            <div style="margin-top:12px;padding-top:10px;border-top:1.5px dashed var(--border);">
              <div style="font-size:21px;font-weight:900;color:var(--accent-dark);">${escHtml(w.ru)}</div>
              ${w.example ? `
                <div class="word-ex" style="margin-top:6px;font-size:13px;color:var(--text);font-style:normal;">${buildContextSentenceHTML(w, true, true)}</div>
                <button id="fc-say-ex" class="wish-tag" style="margin-top:6px;padding:4px 10px;font-size:11.5px;">🔊 Послушать фразу</button>
              ` : ''}
            </div>
          ` : `<div class="muted" style="margin-top:12px;">Нажми на карточку, чтобы увидеть перевод</div>`}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;">
          <button id="fc-prev" class="btn btn-outline" style="flex:1;" ${i === 0 ? 'disabled' : ''}>← Назад</button>
          <button id="fc-next" class="btn btn-primary" style="flex:1;">${i < list.length - 1 ? 'Дальше →' : 'Готово ✓'}</button>
        </div>
      </div>
    `;

    $modal.querySelector('#fc-close').addEventListener('click', () => $modal.classList.add('hidden'));
    $modal.querySelector('#fc-say').addEventListener('click', (e) => { e.stopPropagation(); speakWord(w, 0.95, true); });
    $modal.querySelector('#fc-say-ex')?.addEventListener('click', (e) => { e.stopPropagation(); speakSentence(w.example, 0.92, true); });
    $modal.querySelector('#fc-card').addEventListener('click', () => { sfx.click(); flipped = !flipped; draw(); });
    $modal.querySelector('#fc-prev').addEventListener('click', () => { if (i > 0) { i--; flipped = false; draw(); } });
    $modal.querySelector('#fc-next').addEventListener('click', () => {
      if (i < list.length - 1) { i++; flipped = false; draw(); }
      else $modal.classList.add('hidden');
    });
  }

  draw();
}

// ==================== GAME RUNNER OVERLAY ====================
function cleanupActiveGame() {
  while (activeGameCleanups.length) {
    try { activeGameCleanups.pop()(); } catch (_) {}
  }
}

function launchGame(gameId, { isDailyChallenge = false } = {}) {
  const runner = GAME_RUNNERS[gameId];
  const meta = GAMES_CATALOG.find((g) => g.id === gameId);
  if (!runner || !meta) return;

  cleanupActiveGame();
  sfx.click();

  const practiceWords = selectPracticeWords(
    allWords,
    state.wordProgress,
    12,
    null,
    Date.now(),
    new Set(recentShownWordIds)
  );
  // Remember shown words so consecutive rounds rotate through the whole deck without repeating
  const maxRecent = Math.max(0, Math.min(allWords.length - 12, Math.floor(allWords.length * 0.72)));
  if (maxRecent > 0) {
    for (const w of practiceWords) {
      recentShownWordIds = recentShownWordIds.filter((id) => id !== w.id);
      recentShownWordIds.push(w.id);
    }
    if (recentShownWordIds.length > maxRecent) {
      recentShownWordIds = recentShownWordIds.slice(-maxRecent);
    }
  }
  preloadWordsAudio(practiceWords);
  let liveScore = 0;

  const dc = isDailyChallenge ? getOrCreateDailyChallenge(false) : null;
  const dcStepNum = dc ? Math.min((dc.step || 0) + 1, dc.games.length) : 0;

  document.getElementById('game-header-title').textContent = isDailyChallenge
    ? `⚡ День ${dcStepNum}/3 · ${meta.icon} ${meta.title}`
    : `${meta.icon} ${meta.title}`;
  document.getElementById('game-header-sub').textContent = 'Поехали!';
  document.getElementById('game-live-coins-val').textContent = '0';
  $overlay.classList.remove('hidden');

  const ctx = {
    stage: $gameStage,
    words: practiceWords,
    allWords,
    state,
    setSub(text) {
      document.getElementById('game-header-sub').textContent = text;
    },
    addCoins(n) {
      liveScore += n;
      document.getElementById('game-live-coins-val').textContent = `${liveScore}`;
      sfx.coin();
    },
    record(wordId, isCorrect, quality = null) {
      const res = recordWordOutcome(state, wordId, isCorrect, quality);
      if (res?.freezeSaved) toast('❄️ Заморозка спасла твой стрик!');
    },
    onCleanup(fn) {
      activeGameCleanups.push(fn);
    },
    finish({ coins, summary = 'Отлично сыграно!', mistakes = [], bestMetric = null, lowerIsBetter = false, rewardImage = null }) {
      cleanupActiveGame();
      const score = typeof coins === 'number' ? coins : liveScore;
      const streakRes = finishGameSession(state, { gameId, score, bestMetric, lowerIsBetter });
      if (streakRes?.freezeSaved) toast('❄️ Заморозка спасла твой стрик!');

      let dcDoneAll = false;
      let dcNextGame = null;
      let dcNextStepNum = 0;
      if (isDailyChallenge && dc) {
        dc.totalScore = (dc.totalScore || 0) + score;
        dc.step = (dc.step || 0) + 1;
        if (dc.step >= dc.games.length) {
          dc.completed = true;
          dcDoneAll = true;
          awardPetCoins(state, 50, { grantFreeChest: true });
        } else {
          dcNextGame = GAMES_CATALOG.find((g) => g.id === dc.games[dc.step]) || null;
          dcNextStepNum = dc.step + 1;
        }
        saveState(state);
      }

      const newlyUnlockedPets = syncMilestoneUnlocks(state);
      if (newlyUnlockedPets.length) saveState(state);

      updateHUD();
      sfx.win();

      const uniqueMistakes = [];
      const seen = new Set();
      for (const m of mistakes) {
        if (m && !seen.has(m.id)) { seen.add(m.id); uniqueMistakes.push(m); }
      }

      const headline = dcDoneAll
        ? '🏆 Челлендж дня пройден!'
        : (isDailyChallenge ? `⚡ Этап ${dcStepNum}/3 готов!` : 'Отличная игра!');

      $gameStage.innerHTML = `
        <div class="victory-box">
          ${rewardImage ? `<div class="reveal-frame" style="width:200px;height:230px;margin-bottom:10px;"><img class="reveal-photo" src="${rewardImage}" alt="Открытая картинка" /></div>` : `<div class="victory-emoji">${dcDoneAll ? '🏆' : '🎉'}</div>`}
          <h2 style="margin:0 0 6px;font-weight:900;">${headline}</h2>
          <div class="muted" style="font-size:14px;">${summary}</div>
          <div class="victory-coins">⭐ +${streakRes.coinsEarned || score} баллов питомцу${dcDoneAll ? ' · +50 ⭐ и 🎁 сундук!' : ''}</div>
          ${newlyUnlockedPets.length ? `
            <div class="card" style="background:var(--wish-bg);margin:10px 0;padding:10px 12px;text-align:center;">
              <div style="font-weight:900;font-size:14px;">🎉 Новый питомец открыт: ${newlyUnlockedPets[0].emoji} ${newlyUnlockedPets[0].name}!</div>
              <div class="muted" style="font-size:12px;">Загляни во вкладку 🐾 Питомец!</div>
            </div>
          ` : ''}
          ${dcDoneAll ? `<div style="margin-bottom:8px;font-weight:900;font-size:14px;color:var(--accent-dark);">🔥 Серия: ${state.streak || 1} дн. подряд!</div>` : ''}

          ${uniqueMistakes.length ? `
            <div class="card" style="text-align:left;margin-top:12px;">
              <div style="font-weight:900;font-size:13.5px;margin-bottom:6px;">Повторим слова, где были промахи (ушли в приоритет):</div>
              ${uniqueMistakes.map((w) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--border);">
                  <span><strong>${escHtml(w.en)}</strong> — ${escHtml(w.ru)}</span>
                  <button class="icon-btn" data-vsay="${w.id}">🔊</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${dcNextGame ? `
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
              <button id="vc-dc-next" class="btn btn-primary btn-full">➡️ Игра ${dcNextStepNum}/3: ${dcNextGame.icon} ${dcNextGame.title}</button>
              <button id="vc-catalog" class="btn btn-outline btn-full btn-sm">Пауза (вернуться позже)</button>
            </div>
          ` : `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">
              <button id="vc-again" class="btn btn-primary">${dcDoneAll ? '⚡ Ещё микс' : '🔄 Ещё раз'}</button>
              <button id="vc-pet" class="btn btn-mint">🐾 К питомцу</button>
            </div>
            <button id="vc-catalog" class="btn btn-outline btn-full btn-sm" style="margin-top:8px;">🎮 Все игры</button>
          `}
        </div>
      `;

      $gameStage.querySelectorAll('[data-vsay]').forEach((b) => {
        b.addEventListener('click', () => {
          const w = allWords.find((x) => x.id === b.dataset.vsay);
          if (w) speakWord(w, 0.95, true);
        });
      });
      $gameStage.querySelector('#vc-dc-next')?.addEventListener('click', () => launchGame(dcNextGame.id, { isDailyChallenge: true }));
      $gameStage.querySelector('#vc-again')?.addEventListener('click', () => {
        if (dcDoneAll) startDailyChallenge(true);
        else launchGame(gameId);
      });
      $gameStage.querySelector('#vc-pet')?.addEventListener('click', () => { closeGameOverlay(); switchTab('pet'); });
      $gameStage.querySelector('#vc-catalog')?.addEventListener('click', () => { closeGameOverlay(); switchTab('games'); });
    }
  };

  runner(ctx);
}

function closeGameOverlay() {
  cleanupActiveGame();
  $overlay.classList.add('hidden');
  $gameStage.innerHTML = '';
  saveState(state);
  updateHUD();
}

// ==================== NAVIGATION & INIT ====================
function addWordFromVideo({ en, ru, phonetic = '', example = '', audio = null, image = null, emoji = '🎬', sourceVideo = '' }) {
  const cleanEn = String(en || '').trim();
  const cleanRu = String(ru || '').trim();
  if (!cleanEn || !cleanRu) return false;
  const bareNew = cleanEn.toLowerCase().replace(/^to\s+/, '');
  if (allWords.some((w) => w.en && (w.en.toLowerCase() === cleanEn.toLowerCase() || w.en.toLowerCase().replace(/^to\s+/, '') === bareNew))) {
    toast(`Слово «${cleanEn}» уже есть в словаре!`);
    return false;
  }
  const newWord = {
    id: 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
    en: cleanEn,
    ru: cleanRu,
    phonetic,
    example,
    audio,
    image,
    emoji,
    custom: true,
    week: 'my',
    sourceVideo
  };
  if (!Array.isArray(state.customWords)) state.customWords = [];
  state.customWords.push(newWord);
  awardPetCoins(state, 5);
  touchStudyStreak(state);
  rebuildAllWords();
  saveState(state);
  updateHUD();
  sfx.win();
  toast(`«${newWord.en}» добавлено (+5 ⭐ для питомца)! ✨`);
  return true;
}

function getVideosDeps() {
  return {
    state,
    getAllWords: () => allWords,
    saveState,
    toast,
    lookupEnglishWord,
    translateText,
    addWordFromVideo,
    touchStreak: () => {
      const res = touchStudyStreak(state);
      if (res?.freezeSaved) toast('❄️ Заморозка спасла твой стрик!');
      updateHUD();
    },
    onClose: () => render()
  };
}

function switchTab(tab) {
  closeVideoPlayer();
  clearPetTimers();
  currentTab = tab;
  document.querySelectorAll('.nav-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  render();
}

function render() {
  updateHUD();
  if (currentTab === 'pet') {
    renderPetTab($main, {
      state,
      saveState,
      toast,
      updateHUD,
      $modal,
      grammarStatus,
      isPetTabActive: () => currentTab === 'pet',
      onGoGames: () => switchTab('games')
    });
  } else if (currentTab === 'words') renderWordsTab();
  else if (currentTab === 'videos') renderVideosTab($main, getVideosDeps());
  else renderGamesTab();
}

async function init() {
  setMuted(state.muted);
  applyTheme();

  if ('serviceWorker' in navigator) {
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swReloading) return;
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
            refreshGrammarStatus();
          }
        });
      })
      .catch(() => {});
  } else {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshGrammarStatus();
    });
  }

  async function refreshGrammarStatus() {
    const next = await fetchGrammarMood();
    if (!next) return;
    const changed =
      !grammarStatus ||
      grammarStatus.isSad !== next.isSad ||
      grammarStatus.message !== next.message ||
      grammarStatus.updatedAt !== next.updatedAt;
    grammarStatus = next;
    if (changed && currentTab === 'pet') render();
  }

  refreshGrammarStatus();

  try {
    const res = await fetch('./words.json', { cache: 'no-store' });
    vocabData = await res.json();
    baseWords = [];
    for (const wk of (vocabData.weeks || [])) {
      for (const w of (wk.words || [])) {
        baseWords.push({ ...w, week: wk.week });
      }
    }
    rebuildAllWords();
  } catch (err) {
    $main.innerHTML = `<div class="card"><h3>Не удалось загрузить words.json</h3><p class="muted">Открой приложение через локальный сервер или GitHub Pages.</p></div>`;
    return;
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => { sfx.click(); switchTab(btn.dataset.tab); });
  });

  document.getElementById('hud-coins-btn')?.addEventListener('click', () => {
    sfx.click();
    setPetSubTab('chests');
    switchTab('pet');
  });
  document.getElementById('hud-streak-btn').addEventListener('click', () => { sfx.click(); openStreakModal(); });
  document.getElementById('hud-cloud-btn').addEventListener('click', () => { sfx.click(); openCloudModal(); });
  document.getElementById('hud-theme-btn').addEventListener('click', () => { sfx.click(); openThemeModal(); });
  document.getElementById('hud-sound-btn').addEventListener('click', () => {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveState(state);
    updateHUD();
    toast(state.muted ? 'Звук выключен 🔇' : 'Звук включён 🔊');
  });

  document.getElementById('game-close-btn').addEventListener('click', () => {
    closeGameOverlay();
    render();
  });

  // Preload cartoon catalog in background
  loadVideosCatalog().catch(() => {});

  render();

  // Initialize Supabase Email Auth & sync if already signed in (or just returned from Magic Link)
  const user = await initCloudAuth(async (u) => {
    if (u) {
      await syncAfterSignIn();
      toast(`Облако подключено: ${u.email} ☁️`);
    } else {
      updateHUD();
      render();
    }
  });
  if (user) {
    await syncAfterSignIn();
  }
}

init();
