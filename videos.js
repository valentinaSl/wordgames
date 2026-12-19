// Interactive Cartoon Cinema with synced clickable English subtitles, auto-pause translation, and 1-tap WordGames dictionary saving

import { sfx, speakWord, speakSentence } from './audio.js';

const SHOW_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'fixies', label: '🔧 Фиксики' },
  { id: 'kikoriki', label: '🔵 Смешарики' },
  { id: 'barkers', label: '🐶 Барбоскины' },
  { id: 'bluey', label: '🐾 Bluey' },
  { id: 'bears', label: '🐻 Медведи' }
];

let videosCatalog = [];
let videosLoaded = false;
let activeShowFilter = 'all';
let ytApiPromise = null;

// Active player session state
let activePlayer = null;
let syncInterval = null;
let currentVideo = null;
let currentCues = [];
let currentCueIdx = -1;
let currentSpeed = 1;
let wasPlayingBeforePopup = false;
let lineTranslationCache = new Map();
let wordLookupCache = new Map();
let lemmaCache = new Map();
let activeWordState = null; // { word, surfaceWord, lemmaForm, useBaseForm, words, startIdx, endIdx, origIdx, detectedPhrase, sentence, sentenceRu, sentenceRuLoading, loading, draft, ru, saved }
let showTranscript = true;
let showLineTranslation = false;
let activeTranscriptTrIdx = -1; // Strictly ONLY 1 transcript sentence can show Russian at a time
let isPseudoFullscreen = false;
let fsChangeHandler = null;

// Curated idioms, phrasal verbs & compound expressions (supports inflected verb stems too!)
const COMPOUND_PHRASES = [
  'all of a sudden', 'as soon as', 'believe it or not', 'break a leg', 'by the way',
  'first of all', 'for a while', 'from now on', 'get rid of', 'hang in there',
  'in a hurry', 'in front of', 'in the middle', 'just in case', 'long story short',
  'look forward to', 'make up my mind', 'make up your mind', 'more or less',
  'once in a while', 'out of nowhere', 'out of order', 'piece of cake',
  'sooner or later', 'under the weather', 'wait a second', 'wait a minute',
  'a lot of', 'after all', 'all right', 'as well', 'at all', 'at first', 'at last',
  'at least', 'at once', 'brand new', 'by accident', 'by myself', 'by yourself',
  'by himself', 'by herself', 'each other', 'even though', 'every single',
  'excuse me', 'fair enough', 'for real', 'for sure', 'good luck', 'have fun',
  'have to', 'how about', 'how come', 'in charge', 'in fact', 'in time',
  'in trouble', 'inside out', 'just kidding', 'kind of', 'let go', 'make sense',
  'make sure', 'my bad', 'never ever', 'never mind', 'no matter', 'no problem',
  'no way', 'not really', 'of course', 'on purpose', 'on time', 'one another',
  'over there', 'pay attention', 'pretty much', 'right now', 'so far', 'sort of',
  'take a look', 'take care', 'upside down', 'up to you', 'used to', 'what about',
  'what if', 'going to', 'want to', 'need to', 'supposed to', 'able to',
  'blow up', 'break down', 'break up', 'bring up', 'calm down', 'carry on',
  'catch up', 'check in', 'check out', 'cheer up', 'clean up', 'come across',
  'come back', 'come in', 'come on', 'come out', 'come over', 'come up',
  'count on', 'cut off', 'deal with', 'dress up', 'drop off', 'end up',
  'fall apart', 'fall asleep', 'fall down', 'fall off', 'feel like', 'figure out',
  'fill out', 'find out', 'get along', 'get away', 'get back', 'get in',
  'get off', 'get on', 'get out', 'get over', 'get up', 'give in', 'give up',
  'go ahead', 'go away', 'go back', 'go on', 'go out', 'go through', 'grow up',
  'hang on', 'hang out', 'hang up', 'hold on', 'hold up', 'hurry up', 'keep on',
  'keep up', 'knock out', 'let down', 'let in', 'lie down', 'look after',
  'look around', 'look at', 'look for', 'look out', 'look up', 'make up',
  'mess up', 'move on', 'pass out', 'pay off', 'pick up', 'point out',
  'pull over', 'put away', 'put down', 'put off', 'put on', 'put out',
  'run away', 'run into', 'run out', 'set up', 'show off', 'show up', 'shut down',
  'shut up', 'sit down', 'slow down', 'speak up', 'stand up', 'stay up',
  'take off', 'take out', 'take over', 'think about', 'throw away', 'try on',
  'try out', 'turn around', 'turn down', 'turn into', 'turn off', 'turn on',
  'turn out', 'turn up', 'wake up', 'watch out', 'work out', 'write down'
];

const IRREGULAR_STEM = {
  blew: 'blow', blown: 'blow', blowing: 'blow', blows: 'blow',
  broke: 'break', broken: 'break', breaking: 'break', breaks: 'break',
  brought: 'bring', bringing: 'bring', brings: 'bring',
  calmed: 'calm', calming: 'calm', calms: 'calm',
  carried: 'carry', carrying: 'carry', carries: 'carry',
  caught: 'catch', catching: 'catch', catches: 'catch',
  checked: 'check', checking: 'check', checks: 'check',
  cheered: 'cheer', cheering: 'cheer', cheers: 'cheer',
  cleaned: 'clean', cleaning: 'clean', cleans: 'clean',
  came: 'come', coming: 'come', comes: 'come',
  counted: 'count', counting: 'count', counts: 'count',
  cutting: 'cut', cuts: 'cut',
  dealt: 'deal', dealing: 'deal', deals: 'deal',
  dressed: 'dress', dressing: 'dress', dresses: 'dress',
  dropped: 'drop', dropping: 'drop', drops: 'drop',
  ended: 'end', ending: 'end', ends: 'end',
  fell: 'fall', fallen: 'fall', falling: 'fall', falls: 'fall',
  felt: 'feel', feeling: 'feel', feels: 'feel',
  figured: 'figure', figuring: 'figure', figures: 'figure',
  filled: 'fill', filling: 'fill', fills: 'fill',
  found: 'find', finding: 'find', finds: 'find',
  got: 'get', gotten: 'get', getting: 'get', gets: 'get',
  gave: 'give', given: 'give', giving: 'give', gives: 'give',
  went: 'go', gone: 'go', going: 'go', goes: 'go',
  grew: 'grow', grown: 'grow', growing: 'grow', grows: 'grow',
  hung: 'hang', hanging: 'hang', hangs: 'hang',
  held: 'hold', holding: 'hold', holds: 'hold',
  hurried: 'hurry', hurrying: 'hurry', hurries: 'hurry',
  kept: 'keep', keeping: 'keep', keeps: 'keep',
  knocked: 'knock', knocking: 'knock', knocks: 'knock',
  letting: 'let', lets: 'let',
  lay: 'lie', lying: 'lie', lies: 'lie',
  looked: 'look', looking: 'look', looks: 'look',
  made: 'make', making: 'make', makes: 'make',
  messed: 'mess', messing: 'mess', messes: 'mess',
  moved: 'move', moving: 'move', moves: 'move',
  passed: 'pass', passing: 'pass', passes: 'pass',
  paid: 'pay', paying: 'pay', pays: 'pay',
  picked: 'pick', picking: 'pick', picks: 'pick',
  pointed: 'point', pointing: 'point', points: 'point',
  pulled: 'pull', pulling: 'pull', pulls: 'pull',
  putting: 'put', puts: 'put',
  ran: 'run', running: 'run', runs: 'run',
  setting: 'set', sets: 'set',
  showed: 'show', shown: 'show', showing: 'show', shows: 'show',
  shutting: 'shut', shuts: 'shut',
  sat: 'sit', sitting: 'sit', sits: 'sit',
  slowed: 'slow', slowing: 'slow', slows: 'slow',
  spoke: 'speak', spoken: 'speak', speaking: 'speak', speaks: 'speak',
  stood: 'stand', standing: 'stand', stands: 'stand',
  stayed: 'stay', staying: 'stay', stays: 'stay',
  took: 'take', taken: 'take', taking: 'take', takes: 'take',
  thought: 'think', thinking: 'think', thinks: 'think',
  threw: 'throw', thrown: 'throw', throwing: 'throw', throws: 'throw',
  tried: 'try', trying: 'try', tries: 'try',
  turned: 'turn', turning: 'turn', turns: 'turn',
  woke: 'wake', woken: 'wake', waking: 'wake', wakes: 'wake',
  watched: 'watch', watching: 'watch', watches: 'watch',
  worked: 'work', working: 'work', works: 'work',
  wrote: 'write', written: 'write', writing: 'write', writes: 'write',
  had: 'have', has: 'have', having: 'have'
};

const COMPOUND_SET = new Set(COMPOUND_PHRASES);

// Irregular verb forms -> base infinitive
const IRREGULAR_VERBS = {
  am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  arose: 'arise', arisen: 'arise', awoke: 'awake', awoken: 'awake',
  bore: 'bear', born: 'bear', borne: 'bear', beat: 'beat', beaten: 'beat',
  became: 'become', began: 'begin', begun: 'begin', bent: 'bend',
  bit: 'bite', bitten: 'bite', bled: 'bleed', blew: 'blow', blown: 'blow',
  broke: 'break', broken: 'break', brought: 'bring', built: 'build',
  burnt: 'burn', bought: 'buy', caught: 'catch', chose: 'choose', chosen: 'choose',
  came: 'come', crept: 'creep', dealt: 'deal', dug: 'dig', did: 'do', done: 'do', does: 'do',
  drew: 'draw', drawn: 'draw', dreamt: 'dream', drank: 'drink', drunk: 'drink',
  drove: 'drive', driven: 'drive', ate: 'eat', eaten: 'eat',
  fell: 'fall', fallen: 'fall', fed: 'feed', felt: 'feel', fought: 'fight',
  found: 'find', fled: 'flee', flew: 'fly', flown: 'fly',
  forbade: 'forbid', forbidden: 'forbid', forgot: 'forget', forgotten: 'forget',
  forgave: 'forgive', forgiven: 'forgive', froze: 'freeze', frozen: 'freeze',
  got: 'get', gotten: 'get', gave: 'give', given: 'give', went: 'go', gone: 'go', goes: 'go',
  grew: 'grow', grown: 'grow', hung: 'hang', had: 'have', has: 'have', having: 'have',
  heard: 'hear', hid: 'hide', hidden: 'hide', held: 'hold',
  kept: 'keep', knelt: 'kneel', knew: 'know', known: 'know',
  laid: 'lay', led: 'lead', leant: 'lean', leapt: 'leap', learnt: 'learn',
  left: 'leave', lent: 'lend', lay: 'lie', lain: 'lie', lying: 'lie',
  lit: 'light', lost: 'lose', made: 'make', meant: 'mean', met: 'meet',
  paid: 'pay', rode: 'ride', ridden: 'ride', rang: 'ring', rung: 'ring',
  rose: 'rise', risen: 'rise', ran: 'run', running: 'run',
  said: 'say', saw: 'see', seen: 'see', sought: 'seek', sold: 'sell', sent: 'send',
  shook: 'shake', shaken: 'shake', shone: 'shine', shot: 'shoot',
  showed: 'show', shown: 'show', shrank: 'shrink', shrunk: 'shrink',
  sang: 'sing', sung: 'sing', sank: 'sink', sunk: 'sink',
  sat: 'sit', sitting: 'sit', slept: 'sleep', slid: 'slide',
  spoke: 'speak', spoken: 'speak', spent: 'spend', spun: 'spin',
  spat: 'spit', spoilt: 'spoil', sprang: 'spring', sprung: 'spring',
  stood: 'stand', stole: 'steal', stolen: 'steal', stuck: 'stick', stung: 'sting',
  stank: 'stink', stunk: 'stink', struck: 'strike', swore: 'swear', sworn: 'swear',
  swept: 'sweep', swam: 'swim', swum: 'swim', swung: 'swing',
  took: 'take', taken: 'take', taught: 'teach', tore: 'tear', torn: 'tear',
  told: 'tell', thought: 'think', threw: 'throw', thrown: 'throw',
  understood: 'understand', woke: 'wake', woken: 'wake',
  wore: 'wear', worn: 'wear', wept: 'weep', won: 'win', winning: 'win',
  wound: 'wind', wrote: 'write', written: 'write'
};

// Irregular nouns & comparative/superlative adjectives -> dictionary base form
const IRREGULAR_NON_VERBS = {
  children: 'child', men: 'man', women: 'woman', people: 'person',
  feet: 'foot', teeth: 'tooth', geese: 'goose', mice: 'mouse',
  oxen: 'ox', dice: 'die', leaves: 'leaf', knives: 'knife',
  wives: 'wife', lives: 'life', wolves: 'wolf', thieves: 'thief',
  shelves: 'shelf', halves: 'half', loaves: 'loaf', calves: 'calf',
  scarves: 'scarf', elves: 'elf', selves: 'self',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad',
  farther: 'far', farthest: 'far', further: 'far', furthest: 'far',
  elder: 'old', eldest: 'old'
};

// Common standalone -ed/-ing adjectives & nouns that should NOT be stripped into a verb
const KEEP_AS_IS_WORDS = new Set([
  'amazing', 'annoying', 'anything', 'boring', 'bored', 'building', 'clothing',
  'confused', 'crowded', 'depressed', 'disappointed', 'during', 'embarrassed',
  'evening', 'everything', 'excited', 'exciting', 'exhausted', 'fascinating',
  'feeling', 'frightened', 'interesting', 'interested', 'lightning', 'married',
  'meaning', 'morning', 'nothing', 'painting', 'relaxed', 'relaxing', 'scared',
  'shocked', 'shopping', 'something', 'stressed', 'surprised', 'surprising',
  'terrified', 'tired', 'tiring', 'wedding', 'worried', 'wicked', 'naked', 'sacred'
]);

const PHRASAL_VERBS_HEAD = new Set([
  'blow', 'break', 'bring', 'calm', 'carry', 'catch', 'check', 'cheer', 'clean',
  'come', 'count', 'cut', 'deal', 'dress', 'drop', 'end', 'fall', 'feel', 'figure',
  'fill', 'find', 'get', 'give', 'go', 'grow', 'hang', 'hold', 'hurry', 'keep',
  'knock', 'let', 'lie', 'look', 'make', 'mess', 'move', 'pass', 'pay', 'pick',
  'point', 'pull', 'put', 'run', 'set', 'show', 'shut', 'sit', 'slow', 'speak',
  'stand', 'stay', 'take', 'think', 'throw', 'try', 'turn', 'wake', 'watch', 'work', 'write'
]);

function normalizeStem(w) {
  const low = String(w || '').toLowerCase();
  return IRREGULAR_VERBS[low] || IRREGULAR_STEM[low] || low;
}

// Parse Wiktionary REST API to get exact dictionary lemma (e.g. befriended -> to befriend, creatures -> creature)
async function resolveSingleWordLemma(rawWord) {
  const low = String(rawWord || '').trim().toLowerCase();
  if (!low || low.length < 2) return { display: low, lookup: low, changed: false, isVerb: false };
  if (lemmaCache.has(low)) return lemmaCache.get(low);

  if (KEEP_AS_IS_WORDS.has(low)) {
    const res = { display: low, lookup: low, changed: false, isVerb: false };
    lemmaCache.set(low, res);
    return res;
  }

  if (IRREGULAR_VERBS[low]) {
    const base = IRREGULAR_VERBS[low];
    const res = { display: `to ${base}`, lookup: base, changed: base !== low, isVerb: true };
    lemmaCache.set(low, res);
    return res;
  }

  if (IRREGULAR_NON_VERBS[low]) {
    const base = IRREGULAR_NON_VERBS[low];
    const res = { display: base, lookup: base, changed: base !== low, isVerb: false };
    lemmaCache.set(low, res);
    return res;
  }

  // Only query Wiktionary for words that could be inflected or base verbs
  const mightBeInflected = /(?:ed|ing|ies|es|s|er|est)$/.test(low) && low.length >= 3;
  if (mightBeInflected) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3200);
      const r = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(low)}`, {
        signal: ctrl.signal,
        headers: { Accept: 'application/json' }
      }).finally(() => clearTimeout(timer));

      if (r.ok) {
        const data = await r.json();
        const enSections = Array.isArray(data?.en) ? data.en : [];
        let verbBase = null;
        let nonVerbBase = null;
        let firstIsVerb = false;

        for (let si = 0; si < enSections.length; si++) {
          const sec = enSections[si];
          const pos = (sec.partOfSpeech || '').toLowerCase();
          const defs = Array.isArray(sec.definitions) ? sec.definitions : [];
          for (const d of defs.slice(0, 3)) {
            const plain = String(d.definition || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            if (pos === 'verb') {
              const vm = plain.match(/\b(?:simple past|past participle|present participle|gerund|third-person singular|past tense|inflection)[^.;]*?\bof\s+([a-z][a-z'-]*)/i);
              if (vm && vm[1] && vm[1].toLowerCase() !== low) {
                verbBase = vm[1].toLowerCase();
                if (si === 0) firstIsVerb = true;
                break;
              }
            } else if (pos === 'noun') {
              const nm = plain.match(/\bplural of\s+([a-z][a-z'-]*)/i);
              if (nm && nm[1] && nm[1].toLowerCase() !== low) {
                if (!nonVerbBase) nonVerbBase = nm[1].toLowerCase();
                break;
              }
            } else if (pos === 'adjective' || pos === 'adverb') {
              const am = plain.match(/\b(?:comparative|superlative)\s+(?:form\s+)?of\s+([a-z][a-z'-]*)/i);
              if (am && am[1] && am[1].toLowerCase() !== low) {
                if (!nonVerbBase) nonVerbBase = am[1].toLowerCase();
                break;
              }
            }
          }
        }

        if (verbBase && (firstIsVerb || !nonVerbBase || /(?:ed|ing)$/.test(low))) {
          const res = { display: `to ${verbBase}`, lookup: verbBase, changed: true, isVerb: true };
          lemmaCache.set(low, res);
          return res;
        }
        if (nonVerbBase) {
          const res = { display: nonVerbBase, lookup: nonVerbBase, changed: true, isVerb: false };
          lemmaCache.set(low, res);
          return res;
        }
      }
    } catch (_) {}
  }

  const res = { display: low, lookup: low, changed: false, isVerb: false };
  lemmaCache.set(low, res);
  return res;
}

// Lemmatize either a single word ("befriended" -> "to befriend") or a phrasal verb ("figured out" -> "to figure out")
async function resolveWordOrPhraseLemma(phrase) {
  const clean = String(phrase || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return { display: '', lookup: '', changed: false, isVerb: false };
  const parts = clean.split(' ');
  if (parts.length === 1) {
    return resolveSingleWordLemma(parts[0]);
  }
  // Multi-word phrase: check if first word is an inflected verb of a phrasal verb/idiom
  const head = parts[0];
  const rest = parts.slice(1).join(' ');
  const stem = normalizeStem(head);
  const fullStemPhrase = `${stem} ${rest}`;
  if (COMPOUND_SET.has(fullStemPhrase) && PHRASAL_VERBS_HEAD.has(stem)) {
    return {
      display: `to ${fullStemPhrase}`,
      lookup: fullStemPhrase,
      changed: true,
      isVerb: true
    };
  }
  const headInfo = await resolveSingleWordLemma(head);
  if (headInfo.isVerb && headInfo.changed) {
    const basePhrase = `${headInfo.lookup} ${rest}`;
    return {
      display: `to ${basePhrase}`,
      lookup: basePhrase,
      changed: true,
      isVerb: true
    };
  }
  return { display: clean, lookup: clean, changed: false, isVerb: false };
}

function detectCompoundPhrase(words, tapIdx) {
  if (!Array.isArray(words) || tapIdx < 0 || tapIdx >= words.length) return null;
  // Prefer longest matching phrase (up to 4 words) containing tapIdx
  for (let len = 4; len >= 2; len--) {
    const minStart = Math.max(0, tapIdx - len + 1);
    const maxStart = Math.min(tapIdx, words.length - len);
    for (let s = minStart; s <= maxStart; s++) {
      const slice = words.slice(s, s + len);
      const rawJoined = slice.map((w) => w.toLowerCase()).join(' ');
      if (COMPOUND_SET.has(rawJoined)) {
        return { startIdx: s, endIdx: s + len - 1, text: slice.join(' ') };
      }
      // Also match inflected verb stem + remaining words (e.g. "figured out" -> "figure out")
      const stemJoined = [normalizeStem(slice[0]), ...slice.slice(1).map((w) => w.toLowerCase())].join(' ');
      if (COMPOUND_SET.has(stemJoined)) {
        return { startIdx: s, endIdx: s + len - 1, text: slice.join(' ') };
      }
    }
  }
  return null;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

// Token regex supports contractions (don't) and hyphenated compounds (itty-bitty, grown-up)
const WORD_TOKEN_RE = /([A-Za-z]+(?:[-'’][A-Za-z]+)*)/g;
const IS_WORD_RE = /^[A-Za-z]+(?:[-'’][A-Za-z]+)*$/;

function cleanWordToken(tok) {
  return String(tok || '')
    .replace(/’/g, "'")
    .replace(/^[^a-zA-Z]+/, '')
    .replace(/[^a-zA-Z]+$/, '');
}

function extractSentenceWords(text) {
  const words = [];
  const parts = String(text || '').split(WORD_TOKEN_RE);
  for (const part of parts) {
    if (part && IS_WORD_RE.test(part)) {
      words.push(part.replace(/’/g, "'"));
    }
  }
  return words;
}

// Split subtitle line into clickable word chunks with exact word index for idiom/phrase expansion
function tokenizeLine(text, knownWordSet) {
  const parts = String(text || '').split(WORD_TOKEN_RE);
  let wIdx = 0;
  return parts
    .map((part) => {
      if (!part) return '';
      if (IS_WORD_RE.test(part)) {
        const clean = part.replace(/’/g, "'");
        const norm = clean.toLowerCase();
        const isKnown = knownWordSet.has(norm);
        const idx = wIdx++;
        return `<button type="button" class="sub-word ${isKnown ? 'sub-word-known' : ''}" data-sub-word="${esc(clean)}" data-word-idx="${idx}">${esc(part)}</button>`;
      }
      return `<span class="sub-punct">${esc(part)}</span>`;
    })
    .join('');
}

function findCueIndex(cues, timeSec) {
  if (!cues || !cues.length) return -1;
  let lo = 0;
  let hi = cues.length - 1;
  let candidate = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].s <= timeSec) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (candidate < 0) return -1;
  const c = cues[candidate];
  // Keep showing the cue slightly past its end (up to 1.2s) if next hasn't started yet
  if (timeSec <= c.e + 1.2) return candidate;
  return -1;
}

function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') {
        try { prev(); } catch (_) {}
      }
      resolve(window.YT);
    };
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => reject(new Error('YouTube API failed to load'));
      document.head.appendChild(s);
    }
    setTimeout(() => {
      if (window.YT && window.YT.Player) resolve(window.YT);
    }, 5000);
  });
  return ytApiPromise;
}

export async function loadVideosCatalog() {
  if (videosLoaded && videosCatalog.length) return videosCatalog;
  try {
    const res = await fetch('./videos.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    videosCatalog = Array.isArray(data.videos) ? data.videos : [];
    videosLoaded = true;
  } catch (_) {
    videosCatalog = [];
  }
  return videosCatalog;
}

export function getVideosCount() {
  return videosCatalog.length;
}

export function renderVideosTab($main, deps) {
  const { state, allWords, saveState, toast } = deps;
  const watchedSet = new Set(Array.isArray(state.watchedVideos) ? state.watchedVideos : []);

  if (!videosLoaded) {
    $main.innerHTML = `
      <div class="card" style="text-align:center;padding:24px;">
        <div style="font-size:28px;margin-bottom:6px;">🎬</div>
        <div style="font-weight:900;">Загружаем мультики...</div>
      </div>
    `;
    loadVideosCatalog().then(() => renderVideosTab($main, deps));
    return;
  }

  const list = activeShowFilter === 'all'
    ? videosCatalog
    : videosCatalog.filter((v) => v.show === activeShowFilter);

  const watchedCount = videosCatalog.filter((v) => watchedSet.has(v.id)).length;
  const countByShow = (id) => (id === 'all' ? videosCatalog.length : videosCatalog.filter((v) => v.show === id).length);

  $main.innerHTML = `
    <div class="hero-banner">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <div style="font-weight:900;font-size:17px;">🎬 Мультики с субтитрами</div>
          <div class="muted" style="margin-top:2px;">Нажми на любое слово в субтитрах → видео встанет на паузу, покажет перевод и даст добавить слово в словарь!</div>
        </div>
        <span class="mastery-badge m-good" style="flex:0 0 auto;">✓ ${watchedCount}/${videosCatalog.length}</span>
      </div>
    </div>

    <div class="filter-row">
      ${SHOW_FILTERS.map((f) => {
        const cnt = countByShow(f.id);
        if (f.id !== 'all' && cnt === 0) return '';
        return `<button class="filter-pill ${activeShowFilter === f.id ? 'active' : ''}" data-vf="${f.id}">${f.label} (${cnt})</button>`;
      }).join('')}
    </div>

    <div class="videos-grid">
      ${list.map((v) => {
        const isWatched = watchedSet.has(v.id);
        return `
          <div class="video-card ${isWatched ? 'is-watched' : ''}" role="button" tabindex="0" data-open-video="${esc(v.id)}">
            <div class="video-thumb-wrap">
              <img class="video-thumb" src="${esc(v.thumb)}" alt="${esc(v.title)}" loading="lazy" />
              <span class="video-dur-badge">${esc(v.duration)}</span>
              <span class="video-level-badge">${esc(v.level)}</span>
              ${isWatched ? `<span class="video-watched-badge">✓ Просмотрено</span>` : ''}
              <div class="video-play-circle">▶</div>
            </div>
            <div class="video-card-body">
              <div class="video-show-row">
                <span class="video-show-pill">${esc(v.showEmoji)} ${esc(v.showName)}</span>
                <span class="video-cc-pill" title="${v.captionKind === 'manual' ? 'Ручные английские субтитры' : 'Английские субтитры'}">${v.captionKind === 'manual' ? 'CC ✓' : 'CC'}</span>
              </div>
              <div class="video-card-title">${esc(v.title)}</div>
              <div class="video-card-sub">${esc(v.titleRu)}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="card" style="margin-top:12px;padding:11px 13px;background:var(--surface-soft);">
      <div style="font-weight:900;font-size:13px;">💡 Лайфхак для просмотра</div>
      <div class="muted" style="font-size:12px;margin-top:3px;">
        Если говорят быстро — включи скорость <b>0.85x</b> прямо под видео. Не переводи вообще каждое слово: тыкай только на те, что мешают понять смысл, и жми <b>＋ В словарь</b>!
      </div>
    </div>
  `;

  $main.querySelectorAll('[data-vf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      activeShowFilter = btn.dataset.vf;
      renderVideosTab($main, deps);
    });
  });

  $main.querySelectorAll('[data-open-video]').forEach((card) => {
    const open = () => {
      const vid = videosCatalog.find((x) => x.id === card.dataset.openVideo);
      if (vid) openVideoPlayer(vid, deps);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

function getKnownWordSet(allWords) {
  const s = new Set();
  for (const w of (allWords || [])) {
    if (w && w.en) {
      const low = w.en.trim().toLowerCase();
      s.add(low);
      if (low.startsWith('to ')) s.add(low.slice(3));
    }
  }
  return s;
}

function cleanupPlayer() {
  if (fsChangeHandler) {
    document.removeEventListener('fullscreenchange', fsChangeHandler);
    document.removeEventListener('webkitfullscreenchange', fsChangeHandler);
    fsChangeHandler = null;
  }
  if (document.fullscreenElement) {
    try { document.exitFullscreen(); } catch (_) {}
  }
  if (screen.orientation && typeof screen.orientation.unlock === 'function') {
    try { screen.orientation.unlock(); } catch (_) {}
  }
  isPseudoFullscreen = false;
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
  if (activePlayer) {
    try { activePlayer.destroy(); } catch (_) {}
    activePlayer = null;
  }
  currentVideo = null;
  currentCues = [];
  currentCueIdx = -1;
  activeWordState = null;
  showLineTranslation = false;
  activeTranscriptTrIdx = -1;
  wasPlayingBeforePopup = false;
}

export function closeVideoPlayer() {
  cleanupPlayer();
  const overlay = document.getElementById('video-overlay');
  if (overlay) {
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }
}

async function openVideoPlayer(video, deps) {
  cleanupPlayer();
  sfx.click();
  currentVideo = video;
  currentSpeed = 1;
  currentCueIdx = -1;
  showTranscript = true;
  showLineTranslation = false;
  activeWordState = null;

  let overlay = document.getElementById('video-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'video-overlay';
    overlay.className = 'video-overlay hidden';
    document.getElementById('app').appendChild(overlay);
  }

  const isWatched = () => Array.isArray(deps.state.watchedVideos) && deps.state.watchedVideos.includes(video.id);

  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="video-header">
      <button id="vp-close" class="icon-btn" aria-label="Назад">←</button>
      <div class="game-title-wrap">
        <div class="game-header-title">${esc(video.showEmoji)} ${esc(video.title)}</div>
        <div class="game-header-sub">${esc(video.showName)} · ${esc(video.titleRu)} · ${esc(video.level)}</div>
      </div>
      <button id="vp-watched" class="vp-watched-btn ${isWatched() ? 'done' : ''}" title="Отметить просмотренным">
        ${isWatched() ? '✓ Просмотрено' : '○ Не смотрела'}
      </button>
    </div>

    <div class="vp-scroll">
      <!-- Stage Root: goes FULLSCREEN as a single unit (video + clickable overlay subtitles + word popup!) -->
      <div class="vp-stage-root" id="vp-stage-root">
        <div class="vp-video-box" id="vp-video-box">
          <div id="vp-yt-mount" class="vp-yt-mount"></div>

          <!-- Top-right floating buttons over video (Fullscreen + mini tools visible in fullscreen) -->
          <div class="vp-fs-hud">
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-repeat" title="Повторить фразу">🔁</button>
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-tr" title="Перевести фразу">🇷🇺</button>
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-speed" title="Скорость">1x</button>
            <button type="button" class="vp-hud-chip vp-hud-fs-btn" id="vp-fs-btn" title="Полный экран с субтитрами">⛶</button>
          </div>

          <!-- Clickable English Subtitles DIRECTLY OVER THE VIDEO (draggable!) -->
          <div class="vp-overlay-subs" id="vp-overlay-subs">
            <div class="vp-sub-pill hidden" id="vp-sub-pill">
              <div class="vp-sub-top-row">
                <span class="vp-drag-handle" id="vp-drag-handle" title="Потяни, чтобы передвинуть субтитры (двойной клик — сбросить)">⋮⋮</span>
                <div class="vp-sub-line" id="vp-sub-line"></div>
                <button type="button" class="vp-pill-tr-btn" id="vp-pill-tr" title="Перевести эту фразу (только 1 предложение)">🇷🇺</button>
              </div>
              <div class="vp-sub-ru hidden" id="vp-sub-ru"></div>
            </div>
          </div>
        </div>

        <!-- Word Translation & Add-to-WordGames Popup Card (floats over video in fullscreen, sits neatly below in portrait) -->
        <div class="vp-word-card hidden" id="vp-word-card"></div>
      </div>

      <!-- Playback & Subtitle Controls -->
      <div class="vp-controls-bar">
        <div class="vp-ctrl-group">
          <button type="button" class="vp-ctrl-btn" id="vp-prev-cue" title="Предыдущая фраза">⏮</button>
          <button type="button" class="vp-ctrl-btn" id="vp-repeat-cue" title="Повторить фразу">🔁</button>
          <button type="button" class="vp-ctrl-btn vp-ctrl-play" id="vp-play-pause" title="Пауза / Плей">⏯</button>
          <button type="button" class="vp-ctrl-btn" id="vp-next-cue" title="Следующая фраза">⏭</button>
        </div>
        <div class="vp-ctrl-group">
          <button type="button" class="vp-speed-btn" data-spd="0.75">0.75x</button>
          <button type="button" class="vp-speed-btn" data-spd="0.85">0.85x</button>
          <button type="button" class="vp-speed-btn active" data-spd="1">1x</button>
        </div>
      </div>

      <div class="vp-actions-row">
        <button type="button" class="btn btn-primary btn-sm" id="vp-fs-wide" style="flex:1;">⛶ На весь экран</button>
        <button type="button" class="btn btn-soft btn-sm" id="vp-tr-line" style="flex:1;">🇷🇺 Перевести эту фразу</button>
        <button type="button" class="btn btn-outline btn-sm" id="vp-toggle-script">📜 Текст</button>
      </div>

      <!-- Full Interactive Clickable Transcript -->
      <div class="vp-transcript-wrap" id="vp-transcript-wrap">
        <div class="vp-transcript-head">
          <span>📜 Субтитры серии (<span id="vp-cue-count">...</span>)</span>
          <span class="muted" style="font-size:11px;">Нажми слово прямо на видео или здесь → пауза + перевод</span>
        </div>
        <div class="vp-transcript-list" id="vp-transcript-list">
          <div class="muted" style="padding:14px;text-align:center;">Загружаем субтитры...</div>
        </div>
      </div>
    </div>
  `;

  const $stageRoot = overlay.querySelector('#vp-stage-root');
  const $videoBox = overlay.querySelector('#vp-video-box');
  const $overlaySubs = overlay.querySelector('#vp-overlay-subs');
  const $dragHandle = overlay.querySelector('#vp-drag-handle');
  const $subPill = overlay.querySelector('#vp-sub-pill');
  const $subLine = overlay.querySelector('#vp-sub-line');

  // Draggable subtitle position (saved as % from bottom so it adapts to portrait & fullscreen)
  const SUB_POS_KEY = 'wordgames_sub_bottom_pct';
  let subBottomPct = null;
  try {
    const saved = Number(localStorage.getItem(SUB_POS_KEY));
    if (Number.isFinite(saved) && saved >= 6 && saved <= 78) subBottomPct = saved;
  } catch (_) {}

  function applySubPosition() {
    if (subBottomPct === null) {
      $overlaySubs.style.bottom = '';
    } else {
      $overlaySubs.style.bottom = `${subBottomPct}%`;
    }
  }
  applySubPosition();

  if ($dragHandle && $videoBox) {
    let dragging = false;
    let startY = 0;
    let startBottomPx = 0;

    $dragHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      $dragHandle.setPointerCapture?.(e.pointerId);
      $subPill.classList.add('is-dragging');
      startY = e.clientY;
      const boxRect = $videoBox.getBoundingClientRect();
      const subRect = $overlaySubs.getBoundingClientRect();
      startBottomPx = boxRect.bottom - subRect.bottom;
    });

    $dragHandle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      e.preventDefault();
      const boxRect = $videoBox.getBoundingClientRect();
      if (!boxRect.height) return;
      const dy = startY - e.clientY;
      const nextBottomPx = startBottomPx + dy;
      const pct = Math.max(6, Math.min(78, (nextBottomPx / boxRect.height) * 100));
      subBottomPct = Math.round(pct * 10) / 10;
      applySubPosition();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      $subPill.classList.remove('is-dragging');
      if (subBottomPct !== null) {
        try { localStorage.setItem(SUB_POS_KEY, String(subBottomPct)); } catch (_) {}
      }
    };
    $dragHandle.addEventListener('pointerup', endDrag);
    $dragHandle.addEventListener('pointercancel', endDrag);
    $dragHandle.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      subBottomPct = null;
      try { localStorage.removeItem(SUB_POS_KEY); } catch (_) {}
      applySubPosition();
      deps.toast('Положение субтитров сброшено');
    });
  }
  const $subRu = overlay.querySelector('#vp-sub-ru');
  const $wordCard = overlay.querySelector('#vp-word-card');
  const $transcriptWrap = overlay.querySelector('#vp-transcript-wrap');
  const $transcriptList = overlay.querySelector('#vp-transcript-list');
  const $cueCount = overlay.querySelector('#vp-cue-count');
  const $trLineBtn = overlay.querySelector('#vp-tr-line');
  const $fsBtn = overlay.querySelector('#vp-fs-btn');
  const $fsWideBtn = overlay.querySelector('#vp-fs-wide');
  const $fsSpeedBtn = overlay.querySelector('#vp-fs-speed');

  function isInFullscreen() {
    return isPseudoFullscreen || document.fullscreenElement === $stageRoot || document.webkitFullscreenElement === $stageRoot;
  }

  function syncFsButtons() {
    const active = isInFullscreen();
    $stageRoot.classList.toggle('is-fs-active', active);
    $fsBtn.textContent = active ? '✕' : '⛶';
    $fsBtn.title = active ? 'Выйти из полного экрана' : 'Полный экран с субтитрами';
    $fsWideBtn.textContent = active ? '✕ Свернуть экран' : '⛶ На весь экран';
  }

  async function toggleFullscreen() {
    sfx.click();
    if (isInFullscreen()) {
      isPseudoFullscreen = false;
      $stageRoot.classList.remove('is-pseudo-fs');
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (_) {}
      }
      if (screen.orientation && typeof screen.orientation.unlock === 'function') {
        try { screen.orientation.unlock(); } catch (_) {}
      }
      syncFsButtons();
      return;
    }

    // Try native Fullscreen API on the whole stageRoot (keeps clickable subtitles + popup on top!)
    const req = $stageRoot.requestFullscreen || $stageRoot.webkitRequestFullscreen;
    if (typeof req === 'function') {
      try {
        await req.call($stageRoot);
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
        syncFsButtons();
        return;
      } catch (_) {
        // Fall through to CSS pseudo-fullscreen (iPhone Safari!)
      }
    }
    isPseudoFullscreen = true;
    $stageRoot.classList.add('is-pseudo-fs');
    syncFsButtons();
  }

  fsChangeHandler = () => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      isPseudoFullscreen = false;
      $stageRoot.classList.remove('is-pseudo-fs');
    }
    syncFsButtons();
  };
  document.addEventListener('fullscreenchange', fsChangeHandler);
  document.addEventListener('webkitfullscreenchange', fsChangeHandler);

  $fsBtn.addEventListener('click', toggleFullscreen);
  $fsWideBtn.addEventListener('click', toggleFullscreen);

  overlay.querySelector('#vp-close').addEventListener('click', () => {
    sfx.click();
    closeVideoPlayer();
    deps.onClose?.();
  });

  const $watchedBtn = overlay.querySelector('#vp-watched');
  $watchedBtn.addEventListener('click', () => {
    sfx.click();
    if (!Array.isArray(deps.state.watchedVideos)) deps.state.watchedVideos = [];
    const idx = deps.state.watchedVideos.indexOf(video.id);
    if (idx >= 0) {
      deps.state.watchedVideos.splice(idx, 1);
      $watchedBtn.classList.remove('done');
      $watchedBtn.textContent = '○ Не смотрела';
      deps.toast('Отметка снята');
    } else {
      deps.state.watchedVideos.push(video.id);
      $watchedBtn.classList.add('done');
      $watchedBtn.textContent = '✓ Просмотрено';
      sfx.win();
      deps.touchStreak?.();
      deps.toast('Серия отмечена просмотренной! 🎉');
    }
    deps.saveState(deps.state);
  });

  function pauseVideoForWord() {
    if (!activePlayer || typeof activePlayer.getPlayerState !== 'function') return;
    try {
      const st = activePlayer.getPlayerState();
      // 1 = PLAYING, 3 = BUFFERING
      if (st === 1 || st === 3) {
        wasPlayingBeforePopup = true;
        activePlayer.pauseVideo();
      }
    } catch (_) {}
  }

  function resumeVideoIfPausedByPopup() {
    if (wasPlayingBeforePopup && activePlayer && typeof activePlayer.playVideo === 'function') {
      try { activePlayer.playVideo(); } catch (_) {}
    }
    wasPlayingBeforePopup = false;
  }

  function renderCurrentCue(idx, force = false) {
    if (!force && idx === currentCueIdx) return;
    currentCueIdx = idx;
    const known = getKnownWordSet(deps.getAllWords());

    if (idx >= 0 && currentCues[idx]) {
      const cue = currentCues[idx];
      $subPill.classList.remove('hidden');
      $subLine.innerHTML = tokenizeLine(cue.t, known);
      // Strictly auto-hide Russian on every new line (never persistent Russian subtitles!)
      showLineTranslation = false;
      $subRu.classList.add('hidden');
      $subRu.textContent = '';
      $trLineBtn.textContent = '🇷🇺 Перевести эту фразу';
      overlay.querySelector('#vp-pill-tr')?.classList.remove('active');
    } else {
      $subLine.innerHTML = '';
      $subPill.classList.add('hidden');
      $subRu.classList.add('hidden');
    }

    // Highlight active row in transcript and keep it gently visible
    $transcriptList.querySelectorAll('.vp-tr-row.active').forEach((el) => el.classList.remove('active'));
    if (idx >= 0) {
      const row = $transcriptList.querySelector(`.vp-tr-row[data-cue-idx="${idx}"]`);
      if (row) {
        row.classList.add('active');
        // Smooth scroll inside transcript container only (doesn't jump main page!)
        const top = row.offsetTop - $transcriptList.offsetTop;
        const target = top - $transcriptList.clientHeight / 3;
        if (Math.abs($transcriptList.scrollTop - target) > 40) {
          $transcriptList.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
        }
      }
    }
  }

  function renderTranscriptList() {
    const known = getKnownWordSet(deps.getAllWords());
    $cueCount.textContent = `${currentCues.length} фраз`;
    if (!currentCues.length) {
      $transcriptList.innerHTML = `<div class="muted" style="padding:14px;text-align:center;">Субтитры не найдены</div>`;
      return;
    }
    $transcriptList.innerHTML = currentCues
      .map((c, idx) => {
        const showThisRu = idx === activeTranscriptTrIdx;
        const cachedRu = showThisRu ? (lineTranslationCache.get(c.t) || '⏳ Переводим...') : '';
        return `
          <div class="vp-tr-row ${idx === currentCueIdx ? 'active' : ''}" data-cue-idx="${idx}">
            <button type="button" class="vp-tr-time" data-seek-idx="${idx}" title="Перемотать сюда">${formatTime(c.s)}</button>
            <div class="vp-tr-body">
              <div class="vp-tr-text">${tokenizeLine(c.t, known)}</div>
              ${showThisRu ? `<div class="vp-tr-ru" data-tr-ru-idx="${idx}">${esc(cachedRu)}</div>` : ''}
            </div>
            <button type="button" class="vp-tr-one-btn ${showThisRu ? 'active' : ''}" data-tr-cue="${idx}" title="Перевести только это предложение">🇷🇺</button>
          </div>
        `;
      })
      .join('');
  }

  function renderWordCard() {
    if (!activeWordState) {
      $wordCard.classList.add('hidden');
      $wordCard.innerHTML = '';
      return;
    }
    const ws = activeWordState;
    const known = getKnownWordSet(deps.getAllWords());
    const normSave = ws.word.toLowerCase();
    const normBare = normSave.replace(/^to\s+/, '');
    const alreadyInDict = ws.saved || known.has(normSave) || known.has(normBare);
    const draft = ws.draft;
    const imgUrl = draft?.image || null;
    const words = ws.words || [];
    const canExpandLeft = ws.startIdx > 0 && (ws.endIdx - ws.startIdx + 1) < 6;
    const canExpandRight = ws.endIdx >= 0 && ws.endIdx < words.length - 1 && (ws.endIdx - ws.startIdx + 1) < 6;
    const isExpanded = ws.endIdx > ws.startIdx;
    const showIdiomChip = ws.detectedPhrase && (ws.startIdx !== ws.detectedPhrase.startIdx || ws.endIdx !== ws.detectedPhrase.endIdx);
    const hasBaseConversion = ws.lemmaForm && ws.surfaceWord && ws.lemmaForm.toLowerCase() !== ws.surfaceWord.toLowerCase();

    $wordCard.classList.remove('hidden');
    $wordCard.innerHTML = `
      <div class="vp-wc-top">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;">
          <span class="vp-wc-en">${esc(ws.word)}</span>
          ${isExpanded ? `<span class="mastery-badge m-learn">фраза</span>` : ''}
          ${hasBaseConversion ? `
            <button type="button" class="vp-lemma-pill" id="vp-wc-toggle-form" title="Нажми, чтобы переключить между начальной формой и формой из видео">
              ${ws.useBaseForm ? `из «${esc(ws.surfaceWord)}»` : `→ «${esc(ws.lemmaForm)}»`}
            </button>
          ` : ''}
          ${draft?.phonetic ? `<span class="muted" style="font-size:12px;">${esc(draft.phonetic)}</span>` : ''}
          <button type="button" class="icon-btn" id="vp-wc-say" title="Озвучить">🔊</button>
        </div>
        <button type="button" class="icon-btn" id="vp-wc-close" title="Закрыть и продолжить видео">✕</button>
      </div>

      ${showIdiomChip ? `
        <button type="button" class="vp-idiom-chip" id="vp-wc-idiom">
          💡 Фраза целиком: <b>«${esc(ws.detectedPhrase.text)}»</b> → перевести вместе
        </button>
      ` : ''}

      ${words.length > 1 ? `
        <div class="vp-phrase-bar">
          <button type="button" class="vp-phrase-btn" id="vp-exp-left" ${canExpandLeft ? '' : 'disabled'} title="Захватить слово слева">← + слово</button>
          <button type="button" class="vp-phrase-btn" id="vp-exp-right" ${canExpandRight ? '' : 'disabled'} title="Захватить слово справа">+ слово →</button>
          ${isExpanded ? `<button type="button" class="vp-phrase-btn" id="vp-exp-reset" title="Вернуть 1 слово">↺ 1 слово</button>` : ''}
        </div>
      ` : ''}

      ${ws.loading ? `
        <div class="vp-wc-loading">⏳ Ищем перевод...</div>
      ` : `
        <div class="vp-wc-mid">
          ${imgUrl ? `<img class="vp-wc-img" src="${esc(imgUrl)}" alt="" />` : `<div class="vp-wc-emoji">${esc(draft?.emoji || (isExpanded ? '💬' : '✨'))}</div>`}
          <div style="flex:1;min-width:0;">
            <label style="font-size:11px;font-weight:800;color:var(--text-muted);display:block;margin-bottom:3px;">Перевод ${isExpanded ? 'фразы' : 'слова'} (можно поправить):</label>
            <input id="vp-wc-ru" type="text" class="text-input" value="${esc(ws.ru || '')}" placeholder="Впиши перевод..." style="padding:7px 10px;font-size:14px;font-weight:800;" />
            ${ws.sentence ? `
              <div class="vp-wc-ctx">«${esc(ws.sentence)}»</div>
              ${ws.sentenceRu ? `
                <div class="vp-wc-ctx-ru">🇷🇺 ${esc(ws.sentenceRu)}</div>
              ` : `
                <button type="button" class="vp-wc-tr-sent-btn" id="vp-wc-tr-sent" ${ws.sentenceRuLoading ? 'disabled' : ''}>
                  ${ws.sentenceRuLoading ? '⏳ Переводим предложение...' : '🇷🇺 Перевести всё предложение'}
                </button>
              `}
            ` : ''}
          </div>
        </div>

        <div class="vp-wc-actions">
          ${alreadyInDict ? `
            <button type="button" class="btn btn-soft btn-sm" disabled style="flex:1;">✓ Уже в твоём словаре</button>
          ` : `
            <button type="button" class="btn btn-mint btn-sm" id="vp-wc-add" style="flex:1;">＋ В словарь WordGames</button>
          `}
          <button type="button" class="btn btn-primary btn-sm" id="vp-wc-resume">▶ Дальше</button>
        </div>
      `}
    `;

    $wordCard.querySelector('#vp-wc-say')?.addEventListener('click', () => {
      const speakTarget = ws.word.replace(/^to\s+/i, '');
      if (speakTarget.includes(' ')) speakSentence(ws.word, 0.9, true);
      else speakWord(draft || speakTarget, 0.92, true);
    });

    $wordCard.querySelector('#vp-wc-toggle-form')?.addEventListener('click', () => {
      sfx.click();
      selectWordRange(ws.words, ws.startIdx, ws.endIdx, ws.origIdx, ws.sentence, ws.detectedPhrase, !ws.useBaseForm);
    });

    $wordCard.querySelector('#vp-wc-idiom')?.addEventListener('click', () => {
      if (!ws.detectedPhrase) return;
      sfx.click();
      selectWordRange(ws.words, ws.detectedPhrase.startIdx, ws.detectedPhrase.endIdx, ws.origIdx, ws.sentence, ws.detectedPhrase);
    });

    $wordCard.querySelector('#vp-exp-left')?.addEventListener('click', () => {
      if (!canExpandLeft) return;
      sfx.click();
      selectWordRange(ws.words, ws.startIdx - 1, ws.endIdx, ws.origIdx, ws.sentence, ws.detectedPhrase);
    });

    $wordCard.querySelector('#vp-exp-right')?.addEventListener('click', () => {
      if (!canExpandRight) return;
      sfx.click();
      selectWordRange(ws.words, ws.startIdx, ws.endIdx + 1, ws.origIdx, ws.sentence, ws.detectedPhrase);
    });

    $wordCard.querySelector('#vp-exp-reset')?.addEventListener('click', () => {
      sfx.click();
      selectWordRange(ws.words, ws.origIdx, ws.origIdx, ws.origIdx, ws.sentence, ws.detectedPhrase);
    });

    $wordCard.querySelector('#vp-wc-tr-sent')?.addEventListener('click', async () => {
      if (!ws.sentence) return;
      sfx.click();
      if (lineTranslationCache.has(ws.sentence)) {
        ws.sentenceRu = lineTranslationCache.get(ws.sentence);
        renderWordCard();
        return;
      }
      ws.sentenceRuLoading = true;
      renderWordCard();
      const ru = await deps.translateText(ws.sentence, 'en', 'ru');
      if (ru) lineTranslationCache.set(ws.sentence, ru);
      if (activeWordState === ws) {
        ws.sentenceRuLoading = false;
        ws.sentenceRu = ru || 'Не удалось перевести предложение';
        renderWordCard();
      }
    });

    const closeAndResume = () => {
      sfx.click();
      activeWordState = null;
      renderWordCard();
      resumeVideoIfPausedByPopup();
    };

    $wordCard.querySelector('#vp-wc-close')?.addEventListener('click', closeAndResume);
    $wordCard.querySelector('#vp-wc-resume')?.addEventListener('click', closeAndResume);

    const ruInput = $wordCard.querySelector('#vp-wc-ru');
    ruInput?.addEventListener('input', () => {
      if (activeWordState) activeWordState.ru = ruInput.value;
    });

    $wordCard.querySelector('#vp-wc-add')?.addEventListener('click', () => {
      const ruVal = (ruInput?.value || ws.ru || '').trim();
      if (!ruVal) {
        deps.toast('Впиши перевод на русский ✍️');
        ruInput?.focus();
        return;
      }
      const added = deps.addWordFromVideo({
        en: ws.word,
        ru: ruVal,
        phonetic: draft?.phonetic || '',
        example: ws.sentence || draft?.example || '',
        audio: draft?.audio || null,
        image: draft?.image || null,
        emoji: draft?.emoji || (isExpanded ? '💬' : '🎬'),
        sourceVideo: `${video.showName}: ${video.title}`
      });
      if (added) {
        ws.saved = true;
        renderWordCard();
        renderCurrentCue(currentCueIdx, true);
        renderTranscriptList();
      }
    });
  }

  async function selectWordRange(words, startIdx, endIdx, origIdx, sentenceText, detectedPhrase = null, useBaseForm = true) {
    const surface = words.slice(startIdx, endIdx + 1).join(' ').trim();
    if (!surface) return;
    const surfaceLow = surface.toLowerCase();
    const isMulti = endIdx > startIdx;
    const prevSentenceRu = activeWordState?.sentence === sentenceText ? (activeWordState.sentenceRu || '') : '';

    const reqState = {
      word: surfaceLow,
      surfaceWord: surfaceLow,
      lemmaForm: '',
      useBaseForm,
      words,
      startIdx,
      endIdx,
      origIdx,
      detectedPhrase,
      sentence: sentenceText || '',
      sentenceRu: prevSentenceRu,
      sentenceRuLoading: false,
      loading: true,
      draft: null,
      ru: '',
      saved: false
    };
    activeWordState = reqState;
    renderWordCard();

    // Step 1: Resolve exact dictionary base form (e.g. befriended -> to befriend, creatures -> creature)
    const lemma = await resolveWordOrPhraseLemma(surfaceLow);
    if (activeWordState !== reqState) return;

    reqState.lemmaForm = lemma.display || surfaceLow;
    const targetDisplay = useBaseForm ? (lemma.display || surfaceLow) : surfaceLow;
    const targetLookup = useBaseForm ? (lemma.lookup || surfaceLow) : surfaceLow;
    const targetKey = targetDisplay.toLowerCase();
    const targetBare = targetLookup.toLowerCase();
    reqState.word = targetDisplay;

    const existing = deps.getAllWords().find((w) => {
      const en = (w.en || '').toLowerCase();
      return en === targetKey || en === targetBare || en.replace(/^to\s+/, '') === targetBare;
    });

    if (existing) {
      reqState.word = existing.en;
      reqState.loading = false;
      reqState.draft = existing;
      reqState.ru = existing.ru;
      reqState.saved = true;
      renderWordCard();
      if (existing.en.replace(/^to\s+/, '').includes(' ')) speakSentence(existing.en, 0.9, true);
      else speakWord(existing, 0.92, true);
      return;
    }

    if (wordLookupCache.has(targetKey)) {
      const cached = wordLookupCache.get(targetKey);
      reqState.loading = false;
      reqState.draft = cached;
      reqState.ru = cached.ru || '';
      renderWordCard();
      if (targetBare.includes(' ')) speakSentence(targetDisplay, 0.9, true);
      else speakWord(cached, 0.92, true);
      return;
    }

    renderWordCard();
    if (targetBare.includes(' ')) speakSentence(targetDisplay, 0.9, true);
    else speakWord(targetBare, 0.92, true);

    try {
      let draft;
      if (isMulti || targetBare.includes(' ')) {
        // Translate the whole base phrase / phrasal verb idiomatically (e.g. "to figure out")
        const ruPhrase = await deps.translateText(targetDisplay, 'en', 'ru');
        draft = {
          en: targetDisplay,
          ru: ruPhrase ? ruPhrase.charAt(0).toLowerCase() + ruPhrase.slice(1) : '',
          phonetic: '',
          example: sentenceText || '',
          audio: null,
          image: null,
          emoji: '💬'
        };
      } else {
        draft = await deps.lookupEnglishWord(targetBare);
        if (lemma.isVerb && useBaseForm) {
          // Ensure Russian translation is also in infinitive form ("to befriend" -> "подружиться")
          const infRu = await deps.translateText(`to ${targetBare}`, 'en', 'ru');
          if (infRu) {
            draft = { ...draft, en: targetDisplay, ru: infRu.charAt(0).toLowerCase() + infRu.slice(1) };
          } else {
            draft = { ...draft, en: targetDisplay };
          }
        }
      }
      wordLookupCache.set(targetKey, draft);
      if (activeWordState === reqState) {
        reqState.loading = false;
        reqState.draft = draft;
        reqState.ru = draft.ru || '';
        renderWordCard();
      }
    } catch (_) {
      if (activeWordState === reqState) {
        reqState.loading = false;
        reqState.draft = { en: targetDisplay, ru: '', emoji: isMulti ? '💬' : '🎬' };
        reqState.ru = '';
        renderWordCard();
      }
    }
  }

  async function handleWordTap(rawWord, sentenceText, wordIdx = -1) {
    const clean = cleanWordToken(rawWord);
    if (!clean) return;
    sfx.click();
    pauseVideoForWord();

    const words = extractSentenceWords(sentenceText);
    let idx = Number.isInteger(wordIdx) && wordIdx >= 0 && wordIdx < words.length ? wordIdx : -1;
    if (idx < 0) {
      idx = words.findIndex((w) => w.toLowerCase() === clean.toLowerCase());
    }
    if (idx < 0) {
      words.splice(0, words.length, clean);
      idx = 0;
    }
    const detected = detectCompoundPhrase(words, idx);
    await selectWordRange(words, idx, idx, idx, sentenceText, detected);
  }

  // Click delegation on main live subtitle stage
  $subLine.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sub-word]');
    if (!btn) return;
    const cue = currentCues[currentCueIdx];
    const wIdx = btn.dataset.wordIdx !== undefined ? Number(btn.dataset.wordIdx) : -1;
    handleWordTap(btn.dataset.subWord, cue?.t || '', wIdx);
  });

  // Click delegation on full transcript (timestamp = seek, word = pause & translate, 🇷🇺 = translate ONLY this 1 sentence)
  $transcriptList.addEventListener('click', async (e) => {
    const trBtn = e.target.closest('[data-tr-cue]');
    if (trBtn) {
      const idx = Number(trBtn.dataset.trCue);
      const cue = currentCues[idx];
      if (!cue) return;
      sfx.click();
      if (activeTranscriptTrIdx === idx) {
        activeTranscriptTrIdx = -1;
        renderTranscriptList();
        return;
      }
      // Strictly ONLY 1 sentence translated at a time (closes any previous row!)
      activeTranscriptTrIdx = idx;
      renderTranscriptList();
      if (!lineTranslationCache.has(cue.t)) {
        const ru = await deps.translateText(cue.t, 'en', 'ru');
        if (ru) lineTranslationCache.set(cue.t, ru);
        if (activeTranscriptTrIdx === idx) {
          const el = $transcriptList.querySelector(`[data-tr-ru-idx="${idx}"]`);
          if (el) el.textContent = ru || 'Не удалось перевести предложение';
        }
      }
      return;
    }

    const wordBtn = e.target.closest('[data-sub-word]');
    if (wordBtn) {
      const row = wordBtn.closest('[data-cue-idx]');
      const idx = row ? Number(row.dataset.cueIdx) : -1;
      const cue = idx >= 0 ? currentCues[idx] : null;
      const wIdx = wordBtn.dataset.wordIdx !== undefined ? Number(wordBtn.dataset.wordIdx) : -1;
      handleWordTap(wordBtn.dataset.subWord, cue?.t || '', wIdx);
      return;
    }

    const seekBtn = e.target.closest('[data-seek-idx]');
    if (seekBtn) {
      const idx = Number(seekBtn.dataset.seekIdx);
      const cue = currentCues[idx];
      if (cue && activePlayer && typeof activePlayer.seekTo === 'function') {
        sfx.click();
        activeWordState = null;
        renderWordCard();
        activePlayer.seekTo(cue.s, true);
        activePlayer.playVideo();
        renderCurrentCue(idx, true);
      }
    }
  });

  // Playback controls
  overlay.querySelector('#vp-play-pause').addEventListener('click', () => {
    if (!activePlayer || typeof activePlayer.getPlayerState !== 'function') return;
    sfx.click();
    const st = activePlayer.getPlayerState();
    if (st === 1) activePlayer.pauseVideo();
    else activePlayer.playVideo();
  });

  const repeatCurrentCue = () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = currentCueIdx >= 0 ? currentCueIdx : 0;
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
  };

  overlay.querySelector('#vp-repeat-cue').addEventListener('click', repeatCurrentCue);
  overlay.querySelector('#vp-fs-repeat').addEventListener('click', repeatCurrentCue);

  overlay.querySelector('#vp-prev-cue').addEventListener('click', () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = Math.max(0, (currentCueIdx >= 0 ? currentCueIdx : 0) - 1);
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
    renderCurrentCue(idx, true);
  });

  overlay.querySelector('#vp-next-cue').addEventListener('click', () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = Math.min(currentCues.length - 1, Math.max(0, currentCueIdx + 1));
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
    renderCurrentCue(idx, true);
  });

  function applySpeed(spd) {
    currentSpeed = spd;
    overlay.querySelectorAll('[data-spd]').forEach((b) => b.classList.toggle('active', Number(b.dataset.spd) === spd));
    $fsSpeedBtn.textContent = `${spd}x`;
    if (activePlayer && typeof activePlayer.setPlaybackRate === 'function') {
      try { activePlayer.setPlaybackRate(currentSpeed); } catch (_) {}
    }
    deps.toast(`Скорость: ${currentSpeed}x`);
  }

  overlay.querySelectorAll('[data-spd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      applySpeed(Number(btn.dataset.spd));
    });
  });

  $fsSpeedBtn.addEventListener('click', () => {
    sfx.click();
    const order = [1, 0.85, 0.75];
    const next = order[(order.indexOf(currentSpeed) + 1) % order.length];
    applySpeed(next);
  });

  async function toggleLineTranslation() {
    const cue = currentCues[currentCueIdx];
    if (!cue) {
      deps.toast('Сначала запусти видео, чтобы появилась фраза');
      return;
    }
    sfx.click();
    const $pillTr = overlay.querySelector('#vp-pill-tr');
    if (showLineTranslation) {
      showLineTranslation = false;
      $subRu.classList.add('hidden');
      $trLineBtn.textContent = '🇷🇺 Перевести эту фразу';
      $pillTr?.classList.remove('active');
      return;
    }
    showLineTranslation = true;
    $trLineBtn.textContent = '🙈 Скрыть перевод';
    $pillTr?.classList.add('active');
    $subRu.classList.remove('hidden');
    if (lineTranslationCache.has(cue.t)) {
      $subRu.textContent = lineTranslationCache.get(cue.t);
      return;
    }
    $subRu.textContent = '⏳ Переводим...';
    const ru = await deps.translateText(cue.t, 'en', 'ru');
    const finalRu = ru || 'Не удалось перевести фразу';
    if (ru) lineTranslationCache.set(cue.t, ru);
    if (currentCues[currentCueIdx]?.t === cue.t && showLineTranslation) {
      $subRu.textContent = finalRu;
    }
  }

  $trLineBtn.addEventListener('click', toggleLineTranslation);
  overlay.querySelector('#vp-fs-tr').addEventListener('click', toggleLineTranslation);
  overlay.querySelector('#vp-pill-tr').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleLineTranslation();
  });

  overlay.querySelector('#vp-toggle-script').addEventListener('click', () => {
    sfx.click();
    showTranscript = !showTranscript;
    $transcriptWrap.classList.toggle('hidden', !showTranscript);
  });

  // Load subtitles JSON + YouTube Player in parallel
  const subsPromise = fetch(`./subs/${encodeURIComponent(video.id)}.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => []);

  const [cues, YT] = await Promise.all([subsPromise, loadYouTubeApi().catch(() => null)]);

  // Guard if user closed overlay while loading
  if (!currentVideo || currentVideo.id !== video.id) return;

  currentCues = Array.isArray(cues) ? cues : [];
  renderTranscriptList();

  if (YT && YT.Player) {
    activePlayer = new YT.Player('vp-yt-mount', {
      videoId: video.id,
      playerVars: {
        playsinline: 1,
        fs: 0,
        rel: 0,
        modestbranding: 1,
        cc_load_policy: 0,
        iv_load_policy: 3,
        hl: 'en'
      },
      events: {
        onReady(ev) {
          try { ev.target.setPlaybackRate(currentSpeed); } catch (_) {}
        },
        onStateChange(ev) {
          // 0 = ENDED -> auto-mark watched!
          if (ev.data === 0 && !isWatched()) {
            if (!Array.isArray(deps.state.watchedVideos)) deps.state.watchedVideos = [];
            deps.state.watchedVideos.push(video.id);
            $watchedBtn.classList.add('done');
            $watchedBtn.textContent = '✓ Просмотрено';
            deps.touchStreak?.();
            deps.saveState(deps.state);
            sfx.win();
            deps.toast('Серия досмотрена! Отмечено ✓ 🎉');
          }
        }
      }
    });

    syncInterval = setInterval(() => {
      if (!activePlayer || typeof activePlayer.getCurrentTime !== 'function') return;
      try {
        const t = activePlayer.getCurrentTime();
        if (typeof t === 'number' && !Number.isNaN(t)) {
          const idx = findCueIndex(currentCues, t);
          renderCurrentCue(idx);
        }
      } catch (_) {}
    }, 150);
  } else {
    // Fallback iframe if YouTube JS API is blocked
    const mount = overlay.querySelector('#vp-yt-mount');
    if (mount) {
      mount.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(video.id)}?playsinline=1&fs=0&rel=0" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" style="width:100%;height:100%;"></iframe>`;
    }
  }
}
