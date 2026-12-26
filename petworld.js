// Cozy Pet World for WordGames: Real Chihuahua + Care (Feed, Water, Walk, Play, Brush, Grooming) + Wardrobe + Toys + Rooms + Chests & Unlockable Pets

import { sfx } from './audio.js';
import { ensurePetWorld, tickPetStats } from './store.js';

export const PETS_CATALOG = [
  {
    id: 'chihuahua',
    name: 'Чихуахуа',
    species: 'Собака',
    emoji: '🐶',
    rarity: 'starter',
    rarityLabel: 'Любимчик',
    img: './pets/pet_chihuahua.png',
    unlockType: 'starter',
    milestone: 0,
    bio: 'Твой главный верный малыш! Обожает вкусняшки, наряды и гулять вместе.',
    hasFullOutfits: true
  },
  {
    id: 'cat_ginger',
    name: 'Рыжий котик',
    species: 'Кошка',
    emoji: '🐱',
    rarity: 'common',
    rarityLabel: 'Обычный',
    img: './pets/cat_ginger.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Тёплый полосатый мурлыка, который обожает дремать на солнышке.'
  },
  {
    id: 'budgie',
    name: 'Волнистый попугайчик',
    species: 'Попугай',
    emoji: '🦜',
    rarity: 'common',
    rarityLabel: 'Обычный',
    img: './pets/pet_budgie.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Болтливый небесно-голубой малыш — сам повторяет английские слова!'
  },
  {
    id: 'bunny',
    name: 'Пушистый кролик',
    species: 'Кролик',
    emoji: '🐰',
    rarity: 'common',
    rarityLabel: 'Обычный',
    img: './pets/bunny.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Нежный вислоухий зайка, который любит хрустеть и прыгать от радости.'
  },
  {
    id: 'corgi',
    name: 'Корги',
    species: 'Собака',
    emoji: '🐶',
    rarity: 'rare',
    rarityLabel: 'Редкий',
    img: './pets/corgi.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Улыбчивый корги с большими ушками и королевскими лапками.'
  },
  {
    id: 'cat_cream',
    name: 'Кремовый котик',
    species: 'Кошка',
    emoji: '🐱',
    rarity: 'rare',
    rarityLabel: 'Редкий',
    img: './pets/cat_cream.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Пушистое сливочное облачко с самыми мягкими лапками.'
  },
  {
    id: 'cockatiel',
    name: 'Попугай корелла',
    species: 'Попугай',
    emoji: '🦜',
    rarity: 'rare',
    rarityLabel: 'Редкий',
    img: './pets/pet_cockatiel.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Солнечный попугайчик с персиковыми щёчками и весёлым хохолком!'
  },
  {
    id: 'spitz',
    name: 'Пушистый шпиц',
    species: 'Собака',
    emoji: '🐶',
    rarity: 'rare',
    rarityLabel: 'Редкий',
    img: './pets/pet_spitz.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Маленькое облачко счастья с пушистым хвостиком-колечком.'
  },
  {
    id: 'cat_black',
    name: 'Чёрный котик',
    species: 'Кошка',
    emoji: '🐈‍⬛',
    rarity: 'epic',
    rarityLabel: 'Эпический',
    img: './pets/cat_black.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Загадочный бархатный котик, который приносит удачу в тестах.'
  },
  {
    id: 'fox',
    name: 'Рыжая лисичка',
    species: 'Лисичка',
    emoji: '🦊',
    rarity: 'epic',
    rarityLabel: 'Эпический',
    img: './pets/fox.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Хитрая и суперласковая лисичка с пышным белым кончиком хвоста.'
  },
  {
    id: 'redpanda',
    name: 'Красная панда',
    species: 'Легенда',
    emoji: '🦝',
    rarity: 'legendary',
    rarityLabel: 'Легендарный',
    img: './pets/redpanda.png',
    unlockType: 'chest',
    milestone: null,
    bio: 'Самый редкий пушистый гость! Мечта всех коллекционеров.'
  }
];

export const OUTFITS_CATALOG = [
  { id: 'none', name: 'Без одежды', icon: '🐾', price: 0, desc: 'Натуральная милота', chihuahuaImg: './pets/pet_chihuahua.png' },
  { id: 'bandana', name: 'Бандана с колокольчиком', icon: '🎀', price: 350, desc: 'Яркий коралловый платочек на шейку', chihuahuaImg: './pets/pet_chihuahua_bandana.png' },
  { id: 'sweater', name: 'Уютный свитер', icon: '🧶', price: 520, desc: 'Мягкий вязаный ягодно-кремовый свитерок', chihuahuaImg: './pets/pet_chihuahua_sweater.png' },
  { id: 'raincoat', name: 'Жёлтый дождевик', icon: '🧥', price: 680, desc: 'Солнечный дождевик с пуговками для прогулок', chihuahuaImg: './pets/pet_chihuahua_raincoat.png' },
  { id: 'winter', name: 'Шапочка и шарфик', icon: '🧣', price: 850, desc: 'Сиреневый зимний комплект с помпоном', chihuahuaImg: './pets/pet_chihuahua_winter.png' },
  { id: 'summer', name: 'Панамка и очки', icon: '🕶️', price: 1000, desc: 'Соломенная шляпка и розовые очки-кругляши', chihuahuaImg: './pets/pet_chihuahua_summer.png' },
  { id: 'crown', name: 'Корона и мантия', icon: '👑', price: 1350, desc: 'Королевский бархатный образ для звезды', chihuahuaImg: './pets/pet_chihuahua_crown.png', chestChance: true }
];

export const TOYS_CATALOG = [
  { id: 'ball', name: 'Теннисный мячик', icon: '🎾', price: 0, bonusHappy: 22, desc: 'Классика для весёлой беготни' },
  { id: 'bone', name: 'Плюшевая косточка', icon: '🦴', price: 260, bonusHappy: 26, desc: 'Мягкая и пищит, если погрызть' },
  { id: 'duck', name: 'Уточка-пищалка', icon: '🦆', price: 380, bonusHappy: 29, desc: 'Крякает при каждом прыжке' },
  { id: 'yarn', name: 'Мягкий клубок', icon: '🧶', price: 500, bonusHappy: 31, desc: 'Любимая забава и собак, и котиков' },
  { id: 'frisbee', name: 'Яркий фрисби', icon: '🥏', price: 650, bonusHappy: 34, desc: 'Летает через весь солнечный парк' },
  { id: 'bear', name: 'Плюшевый мишка', icon: '🧸', price: 820, bonusHappy: 37, desc: 'Обнимашки после английского' },
  { id: 'butterfly', name: 'Бабочка на палочке', icon: '🦋', price: 980, bonusHappy: 40, desc: 'Порхает и дразнит лапки' },
  { id: 'kite', name: 'Воздушный змей', icon: '🪁', price: 1100, bonusHappy: 42, desc: 'Взлетает с ветерком в погоне за хвостиком' },
  { id: 'puzzleball', name: 'Радужный мяч-пазл', icon: '🔮', price: 1250, bonusHappy: 45, desc: 'Спрятанные вкусняшки внутри!' }
];

export const ROOMS_CATALOG = [
  { id: 'bedroom', name: 'Уютная комната', icon: '🏡', price: 0 },
  { id: 'park', name: 'Солнечный парк', icon: '🌳', price: 0 },
  { id: 'cafe', name: 'Тёплая кафешка', icon: '☕', price: 480 },
  { id: 'sakura', name: 'Сад сакуры', icon: '🌸', price: 640 },
  { id: 'spa', name: 'Груминг-SPA', icon: '🫧', price: 780 },
  { id: 'night', name: 'Звёздная ночь', icon: '🌙', price: 950 }
];

const CARE_ACTIONS = [
  { id: 'feed', label: 'Покормить', icon: '🥣', cost: 25, anim: 'eat', fx: ['🍖', '🦴', '😋'], msg: 'Вкуснота! Хрум-хрум!' },
  { id: 'water', label: 'Попоить', icon: '💧', cost: 15, anim: 'happy', fx: ['💧', '💦', '✨'], msg: 'Свежая водичка! Освежился!' },
  { id: 'walk', label: 'Погулять', icon: '🦮', cost: 35, anim: 'walk', fx: ['🌳', '🐾', '☀️'], msg: 'Ура, на прогулку в парк!' },
  { id: 'play', label: 'Поиграть', icon: '🎾', cost: 30, anim: 'jump', fx: ['🎾', '💕', '🎉'], msg: 'Весело поиграли!' },
  { id: 'brush', label: 'Почесать', icon: '🪮', cost: 20, anim: 'happy', fx: ['✨', '💖', '🪮'], msg: 'Шёрстка мягкая и пушистая!' },
  { id: 'groom', label: 'Груминг', icon: '🛁', cost: 65, anim: 'groom', fx: ['🫧', '🧼', '🌟'], msg: 'Спа-груминг! Сияет как звезда!' }
];

let activeSubTab = 'care'; // 'care' | 'wardrobe' | 'toys' | 'chests' | 'pets'
let activeAnim = 'idle';
let activeSpeech = '';
let tempSceneOverride = null; // e.g., 'park' during walk or 'spa' during groom
let floatingFx = [];
let animResetTimer = null;

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getPetMeta(petId) {
  return PETS_CATALOG.find((p) => p.id === petId) || PETS_CATALOG[0];
}

export function getPetSpriteSrc(petId, outfitId = 'none') {
  const pet = getPetMeta(petId);
  if (pet.id === 'chihuahua' && outfitId && outfitId !== 'none') {
    const out = OUTFITS_CATALOG.find((o) => o.id === outfitId);
    if (out?.chihuahuaImg) return out.chihuahuaImg;
  }
  return pet.img;
}

// Check if totalEarned unlocked any new milestone pets
export function syncMilestoneUnlocks(state) {
  const pw = ensurePetWorld(state);
  const newly = [];
  for (const pet of PETS_CATALOG) {
    if (pet.unlockType === 'milestone' && (pw.totalEarned || 0) >= pet.milestone) {
      if (!pw.unlockedPets.includes(pet.id)) {
        pw.unlockedPets.push(pet.id);
        newly.push(pet);
      }
    }
  }
  return newly;
}

function getNextMilestonePet(pw) {
  return PETS_CATALOG.find(
    (p) => p.unlockType === 'milestone' && !pw.unlockedPets.includes(p.id)
  ) || null;
}

function getPetMood(stats, grammarSad = false) {
  if (grammarSad) return { emoji: '😢', label: 'Грустит · ждёт грамматику', sad: true };
  const minStat = Math.min(stats.hunger, stats.thirst, stats.happy, stats.clean);
  if (minStat < 38) return { emoji: '🥺', label: 'Ждёт заботы', sad: false };
  if (stats.happy >= 85 && stats.hunger >= 70) return { emoji: '🥰', label: 'Счастлив!', sad: false };
  return { emoji: '😊', label: 'В хорошем настроении', sad: false };
}

function xpNeededForLevel(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.round((120 * Math.pow(1.42, lv - 1)) / 10) * 10;
}

function addPetXp(pw, amount) {
  const st = pw.stats;
  st.xp = (st.xp || 0) + amount;
  let leveledUp = false;
  while (st.xp >= xpNeededForLevel(st.level || 1)) {
    st.xp -= xpNeededForLevel(st.level || 1);
    st.level = (st.level || 1) + 1;
    pw.coins = (pw.coins || 0) + 25;
    pw.totalEarned = (pw.totalEarned || 0) + 25;
    leveledUp = true;
  }
  return leveledUp;
}

function renderRoomSVG(roomId) {
  const ink = '#643E44';
  if (roomId === 'park') {
    return `
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#BEE8FA"/>
            <stop offset="100%" stop-color="#E7F7E8"/>
          </linearGradient>
        </defs>
        <rect width="400" height="240" fill="url(#pkSky)"/>
        <circle cx="332" cy="48" r="24" fill="#FFE285"/>
        <ellipse cx="95" cy="48" rx="34" ry="13" fill="#FFF" opacity="0.88"/>
        <ellipse cx="122" cy="42" rx="22" ry="10" fill="#FFF" opacity="0.88"/>
        <ellipse cx="242" cy="60" rx="28" ry="10" fill="#FFF" opacity="0.82"/>
        <path d="M0 154 Q90 124 195 148 T400 138 L400 240 L0 240 Z" fill="#A8D59B"/>
        <path d="M0 176 Q140 156 260 176 T400 168 L400 240 L0 240 Z" fill="#8DC37E"/>
        <path d="M135 240 Q190 198 205 170 Q222 198 275 240 Z" fill="#F2DEC2" opacity="0.85"/>
        <circle cx="52" cy="126" r="26" fill="#7BB36E"/>
        <circle cx="72" cy="134" r="20" fill="#8DC57E"/>
        <rect x="52" y="142" width="10" height="32" rx="3" fill="#A97B59"/>
        <circle cx="348" cy="128" r="24" fill="#7BB36E"/>
        <rect x="344" y="144" width="9" height="28" rx="3" fill="#A97B59"/>
        <circle cx="96" cy="204" r="4" fill="#FFF399"/>
        <circle cx="316" cy="208" r="4" fill="#FFB5C5"/>
        <circle cx="292" cy="194" r="3.5" fill="#FFF"/>
      </svg>`;
  }
  if (roomId === 'spa') {
    return `
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          <linearGradient id="spWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E4F7F8"/>
            <stop offset="100%" stop-color="#D7EFF4"/>
          </linearGradient>
        </defs>
        <rect width="400" height="175" fill="url(#spWall)"/>
        <g stroke="#FFFFFF" stroke-width="1.5" opacity="0.65">
          <line x1="0" y1="45" x2="400" y2="45"/><line x1="0" y1="90" x2="400" y2="90"/><line x1="0" y1="135" x2="400" y2="135"/>
          <line x1="80" y1="0" x2="80" y2="175"/><line x1="160" y1="0" x2="160" y2="175"/><line x1="240" y1="0" x2="240" y2="175"/><line x1="320" y1="0" x2="320" y2="175"/>
        </g>
        <rect x="0" y="175" width="400" height="65" fill="#C7E4EC"/>
        <ellipse cx="200" cy="204" rx="115" ry="22" fill="#FFF" opacity="0.72"/>
        <circle cx="66" cy="60" r="14" fill="#FFF" opacity="0.55" stroke="#9AD5E6" stroke-width="1.5"/>
        <circle cx="90" cy="40" r="8" fill="#FFF" opacity="0.6" stroke="#9AD5E6" stroke-width="1.2"/>
        <circle cx="330" cy="54" r="16" fill="#FFF" opacity="0.55" stroke="#9AD5E6" stroke-width="1.5"/>
        <circle cx="305" cy="78" r="9" fill="#FFF" opacity="0.55" stroke="#9AD5E6" stroke-width="1.2"/>
      </svg>`;
  }
  let wallGrad = ['#FBF0E6', '#F4E5EC'];
  let floorCol = '#E8CEB5';
  let baseboard = '#D7B79A';
  let winSky = '#DCEEFB';
  let winExtra = `<circle cx="316" cy="56" r="13" fill="#F7C767"/><ellipse cx="278" cy="74" rx="19" ry="7" fill="#FFF" opacity="0.9"/>`;
  if (roomId === 'cafe') {
    wallGrad = ['#F7E8DA', '#EED7C5'];
    floorCol = '#CFAF91';
    baseboard = '#B89476';
    winSky = '#FDE5C8';
    winExtra = `<circle cx="300" cy="80" r="17" fill="#F3904B" opacity="0.55"/>`;
  } else if (roomId === 'sakura') {
    wallGrad = ['#FDECF2', '#F7E4F4'];
    floorCol = '#E8CEB9';
    winSky = '#FCE4EF';
    winExtra = `<circle cx="272" cy="52" r="17" fill="#F4A5BE"/><circle cx="302" cy="46" r="15" fill="#F8C2D4"/><circle cx="332" cy="60" r="15" fill="#F4A5BE"/>`;
  } else if (roomId === 'night') {
    wallGrad = ['#372A50', '#503B6E'];
    floorCol = '#5E4B6B';
    baseboard = '#493957';
    winSky = '#231A3D';
    winExtra = `<circle cx="322" cy="54" r="13" fill="#F7C767"/><circle cx="328" cy="50" r="11" fill="#231A3D"/><circle cx="270" cy="48" r="2" fill="#FFF"/><circle cx="294" cy="70" r="1.8" fill="#FFF"/><circle cx="268" cy="84" r="2" fill="#FFF"/>`;
  }
  return `
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <defs>
        <linearGradient id="rmWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${wallGrad[0]}"/>
          <stop offset="100%" stop-color="${wallGrad[1]}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="176" fill="url(#rmWall)"/>
      <rect x="248" y="24" width="104" height="94" rx="12" fill="${winSky}" stroke="#FFFFFF" stroke-width="5"/>
      ${winExtra}
      <line x1="300" y1="24" x2="300" y2="118" stroke="#FFFFFF" stroke-width="3.5"/>
      <line x1="248" y1="71" x2="352" y2="71" stroke="#FFFFFF" stroke-width="3.5"/>
      <rect x="242" y="116" width="116" height="7" rx="3" fill="#FFFFFF" stroke="${ink}" stroke-width="1.2" opacity="0.9"/>
      <!-- Cozy string garland -->
      <path d="M0 14 Q100 38 200 18 T400 14" fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
      <circle cx="52" cy="24" r="4.2" fill="#F7C767"/><circle cx="122" cy="26" r="4.2" fill="#F3904B"/><circle cx="195" cy="18" r="4.2" fill="#FFF2B2"/><circle cx="274" cy="20" r="4.2" fill="#F7C767"/><circle cx="348" cy="21" r="4.2" fill="#F3904B"/>
      <!-- Potted plant left -->
      <g transform="translate(22, 118)">
        <path d="M24 44 Q6 22 18 8 Q32 16 27 40 Z" fill="#7CA86D"/>
        <path d="M31 44 Q50 20 38 6 Q24 16 29 40 Z" fill="#639057"/>
        <path d="M14 40 L42 40 L38 64 L18 64 Z" fill="#D97B54" stroke="${ink}" stroke-width="1.6"/>
      </g>
      <rect x="0" y="172" width="400" height="6" fill="${baseboard}"/>
      <rect x="0" y="178" width="400" height="62" fill="${floorCol}"/>
      <!-- Cozy rug -->
      <ellipse cx="200" cy="208" rx="108" ry="20" fill="#F6DDD0" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.88"/>
    </svg>`;
}

const CHEST_ODDS = {
  normal: {
    legendary: 0.008, // 0.8%
    epic: 0.032,      // 3.2%
    rare: 0.070,      // 7.0%
    common: 0.140,    // 14.0% (total pets: 25%)
    outfit: 0.220,    // 22%
    toy: 0.230        // 23% (remaining 30% = coins)
  },
  golden: {
    legendary: 0.025, // 2.5%
    epic: 0.085,      // 8.5%
    rare: 0.150,      // 15.0%
    common: 0.190,    // 19.0% (total pets: 45%)
    outfit: 0.220,    // 22%
    toy: 0.180        // 18% (remaining 15% = coins)
  }
};

const DUPLICATE_PET_BONUS = {
  common: 180,
  rare: 300,
  epic: 500,
  legendary: 900
};

function rollChestLoot(pw, tier = 'normal') {
  const odds = tier === 'golden' ? CHEST_ODDS.golden : CHEST_ODDS.normal;
  const lockedOutfits = OUTFITS_CATALOG.filter((o) => o.id !== 'none' && !pw.ownedOutfits.includes(o.id));
  const lockedToys = TOYS_CATALOG.filter((t) => !pw.ownedToys.includes(t.id));

  pw.chestsOpened = (pw.chestsOpened || 0) + 1;

  const r = Math.random();
  let cursor = 0;

  // Weighted pure random pet rarity roll (very small legendary chance, modest common chance)
  const petTiers = ['legendary', 'epic', 'rare', 'common'];
  for (const rarity of petTiers) {
    cursor += odds[rarity];
    if (r < cursor) {
      const poolAll = PETS_CATALOG.filter((p) => p.unlockType === 'chest' && p.rarity === rarity);
      const poolLocked = poolAll.filter((p) => !pw.unlockedPets.includes(p.id));
      if (poolLocked.length > 0) {
        const chosen = poolLocked[Math.floor(Math.random() * poolLocked.length)];
        pw.unlockedPets.push(chosen.id);
        return { kind: 'pet', item: chosen };
      }
      // All pets of this rarity are already unlocked: reward rarity cashback coins!
      const dupBonus = DUPLICATE_PET_BONUS[rarity] || 200;
      pw.coins = (pw.coins || 0) + dupBonus;
      pw.totalEarned = (pw.totalEarned || 0) + dupBonus;
      const samplePet = poolAll[Math.floor(Math.random() * poolAll.length)];
      return { kind: 'coins', amount: dupBonus, dupNote: samplePet ? `Повторка (${samplePet.rarityLabel}) → конвертировано в баллы!` : '' };
    }
  }

  cursor += odds.outfit;
  if (r < cursor && lockedOutfits.length > 0) {
    const chosen = lockedOutfits[Math.floor(Math.random() * lockedOutfits.length)];
    pw.ownedOutfits.push(chosen.id);
    return { kind: 'outfit', item: chosen };
  }

  cursor += odds.toy;
  if (r < cursor && lockedToys.length > 0) {
    const chosen = lockedToys[Math.floor(Math.random() * lockedToys.length)];
    pw.ownedToys.push(chosen.id);
    return { kind: 'toy', item: chosen };
  }

  // Coins bag
  const bonus = tier === 'golden' ? (320 + Math.floor(Math.random() * 200)) : (140 + Math.floor(Math.random() * 100));
  pw.coins = (pw.coins || 0) + bonus;
  pw.totalEarned = (pw.totalEarned || 0) + bonus;
  return { kind: 'coins', amount: bonus };
}

function openChestResultModal($modal, loot, onEquipAndClose) {
  $modal.classList.remove('hidden');
  let visual = '';
  let title = '';
  let sub = '';
  let actionLabel = 'Забрать ✨';

  if (loot.kind === 'pet') {
    visual = `<img src="${loot.item.img}" alt="${escHtml(loot.item.name)}" style="width:136px;height:136px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,0.16));" />`;
    title = `Новый питомец: ${loot.item.name}!`;
    sub = `${loot.item.rarityLabel} · ${loot.item.bio}`;
    actionLabel = 'Позвать в комнату 🐾';
  } else if (loot.kind === 'outfit') {
    visual = loot.item.chihuahuaImg
      ? `<img src="${loot.item.chihuahuaImg}" alt="${escHtml(loot.item.name)}" style="width:130px;height:130px;object-fit:contain;" />`
      : `<div style="font-size:66px;">${loot.item.icon}</div>`;
    title = `Новая одёжка: ${loot.item.name}!`;
    sub = loot.item.desc;
    actionLabel = 'Примерить 👕';
  } else if (loot.kind === 'toy') {
    visual = `<div style="font-size:68px;line-height:1.2;">${loot.item.icon}</div>`;
    title = `Новая игрушка: ${loot.item.name}!`;
    sub = `${loot.item.desc} (+${loot.item.bonusHappy} радости в игре)`;
    actionLabel = 'Взять в комнату 🧸';
  } else {
    visual = `<div style="font-size:66px;line-height:1.2;">💰</div>`;
    title = `Мешок баллов: +${loot.amount} ⭐!`;
    sub = loot.dupNote || 'Трать на наряды, груминг, игрушки или новые сундуки!';
    actionLabel = 'Ура! ✨';
  }

  $modal.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:0.6px;color:var(--accent);">🎁 Сундук открыт!</div>
      <div style="margin:12px 0 8px;display:flex;justify-content:center;align-items:center;">${visual}</div>
      <h3 style="margin:4px 0 6px;font-size:20px;font-weight:900;">${escHtml(title)}</h3>
      <div class="muted" style="font-size:13px;margin-bottom:14px;">${escHtml(sub)}</div>
      <button id="chest-claim-btn" class="btn btn-primary btn-full">${actionLabel}</button>
    </div>
  `;

  $modal.querySelector('#chest-claim-btn').addEventListener('click', () => {
    sfx.petHappy();
    $modal.classList.add('hidden');
    onEquipAndClose();
  });
}

function openRenameModal($modal, currentName, onSave) {
  $modal.classList.remove('hidden');
  $modal.innerHTML = `
    <div class="modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="margin:0;font-size:18px;font-weight:900;">✏️ Как зовут питомца?</h3>
        <button id="rn-close" class="icon-btn">✕</button>
      </div>
      <input id="rn-input" type="text" maxlength="22" class="text-input" value="${escHtml(currentName)}" placeholder="Например, Боня, Ричи, Пушок..." />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
        <button id="rn-save" class="btn btn-primary btn-sm">Сохранить</button>
        <button id="rn-cancel" class="btn btn-outline btn-sm">Отмена</button>
      </div>
    </div>
  `;
  const inp = $modal.querySelector('#rn-input');
  setTimeout(() => { inp?.focus(); inp?.select(); }, 30);
  const submit = () => {
    const val = (inp?.value || '').trim();
    if (!val) return;
    $modal.classList.add('hidden');
    onSave(val);
  };
  $modal.querySelector('#rn-save').addEventListener('click', submit);
  inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  $modal.querySelector('#rn-close').addEventListener('click', () => $modal.classList.add('hidden'));
  $modal.querySelector('#rn-cancel').addEventListener('click', () => $modal.classList.add('hidden'));
}

export function setPetSubTab(tab) {
  activeSubTab = tab;
}

export function clearPetTimers() {
  if (animResetTimer) {
    clearTimeout(animResetTimer);
    animResetTimer = null;
  }
  activeAnim = 'idle';
  tempSceneOverride = null;
  floatingFx = [];
}

export function renderPetTab($main, deps) {
  const { state, saveState, toast, updateHUD, $modal, onGoGames, grammarStatus, isPetTabActive } = deps;
  const pw = tickPetStats(state);
  const newlyUnlocked = syncMilestoneUnlocks(state);
  if (newlyUnlocked.length) {
    saveState(state);
    toast(`🎉 Новый питомец открыт за баллы: ${newlyUnlocked[0].name}!`);
  }

  const grammarSad = Boolean(grammarStatus?.isSad);
  const pet = getPetMeta(pw.activePetId);
  const petDisplayName = pw.petNames?.[pet.id] || pet.name;
  const equippedOutfitId = pw.equippedOutfits?.[pet.id] || 'none';
  const equippedOutfit = OUTFITS_CATALOG.find((o) => o.id === equippedOutfitId) || OUTFITS_CATALOG[0];
  const spriteSrc = getPetSpriteSrc(pet.id, equippedOutfitId);
  const activeToyMeta = TOYS_CATALOG.find((t) => t.id === pw.activeToy) || TOYS_CATALOG[0];
  const st = pw.stats;
  const displayHappy = grammarSad ? Math.min(st.happy, 22) : st.happy;
  const mood = getPetMood(st, grammarSad);
  const displayRoom = tempSceneOverride || pw.room || 'bedroom';
  const xpNeed = xpNeededForLevel(st.level || 1);
  const xpPct = Math.min(100, Math.round(((st.xp || 0) / xpNeed) * 100));
  const nextMilestone = getNextMilestonePet(pw);
  const sadDefaultSpeech = grammarStatus?.message || 'Я грущу... Сделай хоть 1 кирпичик грамматики в Notion, и я снова улыбнусь!';
  const shownSpeech = activeSpeech || (grammarSad ? sadDefaultSpeech : '');
  const spriteAnimClass = grammarSad && activeAnim === 'idle' ? 'pet-anim-sad' : `pet-anim-${activeAnim}`;

  function triggerAnim(anim, speech, fxList = [], sceneOverride = null) {
    if (animResetTimer) clearTimeout(animResetTimer);
    activeAnim = anim;
    activeSpeech = speech;
    floatingFx = fxList;
    tempSceneOverride = sceneOverride;
    renderPetTab($main, deps);
    animResetTimer = setTimeout(() => {
      animResetTimer = null;
      activeAnim = 'idle';
      tempSceneOverride = null;
      floatingFx = [];
      if (typeof isPetTabActive === 'function' && !isPetTabActive()) return;
      renderPetTab($main, deps);
    }, 1900);
  }

  $main.innerHTML = `
    <!-- Pet Room Stage Card -->
    <div class="pet-stage-card ${grammarSad ? 'pet-stage-sad' : ''}">
      <div class="pet-stage-bg">${renderRoomSVG(displayRoom)}</div>

      <div class="pet-stage-top">
        <button id="pet-rename-btn" class="pet-name-pill" title="Переименовать питомца">
          <span>${pet.emoji}</span>
          <span>${escHtml(petDisplayName)}</span>
          <span style="opacity:0.7;font-size:11px;">✏️</span>
        </button>
        <div class="pet-lvl-pill" title="Уровень дружбы: ${st.xp}/${xpNeed} XP">
          <span>Lv.${st.level || 1}</span>
          <span class="pet-xp-mini"><i style="width:${xpPct}%"></i></span>
        </div>
      </div>

      ${grammarSad ? `<div class="pet-sad-cloud" aria-hidden="true">🌧️</div>` : ''}
      ${shownSpeech ? `<div class="pet-speech-bubble ${grammarSad ? 'sad' : ''}">${escHtml(shownSpeech)}</div>` : ''}

      <div class="pet-stage-center">
        <button id="pet-tap-target" class="pet-sprite-btn ${spriteAnimClass}" title="Нажми, чтобы погладить!">
          <div class="pet-ground-shadow"></div>
          <img class="pet-sprite-img" src="${spriteSrc}" alt="${escHtml(petDisplayName)}" draggable="false" />
          ${pet.id !== 'chihuahua' && equippedOutfit.id !== 'none'
            ? `<span class="pet-outfit-tag">${equippedOutfit.icon} ${escHtml(equippedOutfit.name)}</span>`
            : ''}
        </button>
        <div class="pet-toy-prop" title="Активная игрушка: ${escHtml(activeToyMeta.name)}">${activeToyMeta.icon}</div>
        ${floatingFx.length ? `
          <div class="pet-fx-layer">
            ${floatingFx.map((em, idx) => `<span class="pet-fx-item" style="left:${32 + idx * 18}%;animation-delay:${idx * 0.14}s;">${em}</span>`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="pet-stage-bottom">
        <span class="pet-mood-pill ${mood.sad ? 'sad' : ''}">${mood.emoji} ${mood.label}</span>
        <span class="pet-coins-inline">⭐ ${pw.coins || 0}</span>
      </div>
    </div>

    ${grammarSad ? `
      <div class="pet-grammar-banner">
        <div class="pet-grammar-banner-title">🧱 Питомцы грустят без грамматики в Notion</div>
        <div class="pet-grammar-banner-desc">
          За день ещё не отмечен ни один кирпичик в плане по грамматике. Даже вкусняшки и поглаживания не поднимут настроение, пока не сделаешь хотя бы 1 задание!
        </div>
      </div>
    ` : ''}

    <!-- 4 Care Status Bars -->
    <div class="pet-bars-grid">
      ${[
        { key: 'hunger', icon: '🥣', label: 'Сытость', val: st.hunger, col: '#F3904B' },
        { key: 'thirst', icon: '💧', label: 'Вода', val: st.thirst, col: '#4FA8E8' },
        { key: 'happy', icon: grammarSad ? '😢' : '💛', label: 'Радость', val: displayHappy, col: grammarSad ? '#8A9BB8' : '#E85D88' },
        { key: 'clean', icon: '✨', label: 'Чистота', val: st.clean, col: '#4EB892' }
      ].map((b) => `
        <div class="pet-bar-card">
          <div class="pet-bar-head"><span>${b.icon} ${b.label}</span><b>${b.val}%</b></div>
          <div class="pet-bar-track"><div class="pet-bar-fill" style="width:${b.val}%;background:${b.col};"></div></div>
        </div>
      `).join('')}
    </div>

    <!-- Sub-Navigation Tabs inside Pet World -->
    <div class="filter-row" style="margin-top:8px;margin-bottom:10px;">
      <button class="filter-pill ${activeSubTab === 'care' ? 'active' : ''}" data-psub="care">💖 Уход</button>
      <button class="filter-pill ${activeSubTab === 'wardrobe' ? 'active' : ''}" data-psub="wardrobe">👕 Одёжка</button>
      <button class="filter-pill ${activeSubTab === 'toys' ? 'active' : ''}" data-psub="toys">🧸 Игрушки</button>
      <button class="filter-pill ${activeSubTab === 'chests' ? 'active' : ''}" data-psub="chests">🎁 Сундуки${(pw.freeChests || 0) > 0 ? ` (${pw.freeChests})` : ''}</button>
      <button class="filter-pill ${activeSubTab === 'pets' ? 'active' : ''}" data-psub="pets">🐾 Питомцы (${pw.unlockedPets.length}/${PETS_CATALOG.length})</button>
    </div>

    <!-- Dynamic Panel Content -->
    <div id="pet-sub-panel">
      ${activeSubTab === 'care' ? `
        <div class="pet-actions-grid">
          ${CARE_ACTIONS.map((a) => {
            const displayIcon = a.id === 'play' ? activeToyMeta.icon : a.icon;
            const canAfford = (pw.coins || 0) >= a.cost;
            return `
              <button class="pet-action-btn ${canAfford ? '' : 'dim'}" data-care="${a.id}">
                <span class="pet-action-icon">${displayIcon}</span>
                <span class="pet-action-label">${a.label}</span>
                <span class="pet-action-cost">⭐ ${a.cost}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="card" style="margin-top:10px;padding:11px 13px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <span style="font-weight:900;font-size:13.5px;">🏡 Фон комнаты</span>
            <span class="muted" style="font-size:11.5px;">Всего заработано: ${pw.totalEarned || 0} ⭐</span>
          </div>
          <div class="pet-rooms-row">
            ${ROOMS_CATALOG.map((rm) => {
              const owned = pw.ownedRooms.includes(rm.id);
              const active = pw.room === rm.id;
              return `
                <button class="wish-tag ${active ? 'active' : ''}" data-room="${rm.id}" style="padding:6px 10px;">
                  ${rm.icon} ${rm.name}${owned ? '' : ` · ⭐ ${rm.price}`}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <button id="pet-go-games" class="btn btn-primary btn-full" style="margin-top:6px;">
          🎮 Заработать ⭐ баллы в играх по английскому
        </button>
      ` : ''}

      ${activeSubTab === 'wardrobe' ? `
        <div class="muted" style="margin-bottom:8px;font-size:12.5px;">
          Покупай и примеряй наряды! Для твоего чихуахуа каждый наряд полностью нарисован прямо на нём 🐶✨
        </div>
        <div class="pet-shop-grid">
          ${OUTFITS_CATALOG.map((o) => {
            const owned = pw.ownedOutfits.includes(o.id);
            const equipped = equippedOutfitId === o.id;
            return `
              <div class="pet-shop-card ${equipped ? 'equipped' : ''}">
                <div class="pet-shop-thumb">
                  ${o.chihuahuaImg
                    ? `<img src="${o.chihuahuaImg}" alt="${escHtml(o.name)}" />`
                    : `<span style="font-size:38px;">${o.icon}</span>`}
                </div>
                <div class="pet-shop-title">${o.icon} ${escHtml(o.name)}</div>
                <div class="pet-shop-desc">${escHtml(o.desc)}</div>
                <button class="btn btn-sm btn-full ${equipped ? 'btn-mint' : (owned ? 'btn-soft' : 'btn-primary')}" data-outfit="${o.id}">
                  ${equipped ? '✓ Надето' : (owned ? 'Надеть' : `Купить · ⭐ ${o.price}`)}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${activeSubTab === 'toys' ? `
        <div class="muted" style="margin-bottom:8px;font-size:12.5px;">
          Выбери игрушку — она появится в комнате, и в «Поиграть» питомец получит ещё больше радости!
        </div>
        <div class="pet-shop-grid">
          ${TOYS_CATALOG.map((t) => {
            const owned = pw.ownedToys.includes(t.id);
            const active = pw.activeToy === t.id;
            return `
              <div class="pet-shop-card ${active ? 'equipped' : ''}">
                <div class="pet-shop-thumb" style="font-size:44px;">${t.icon}</div>
                <div class="pet-shop-title">${escHtml(t.name)}</div>
                <div class="pet-shop-desc">${escHtml(t.desc)} (+${t.bonusHappy}% 💛)</div>
                <button class="btn btn-sm btn-full ${active ? 'btn-mint' : (owned ? 'btn-soft' : 'btn-primary')}" data-toy="${t.id}">
                  ${active ? '✓ В комнате' : (owned ? 'Выбрать' : `Купить · ⭐ ${t.price}`)}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${activeSubTab === 'chests' ? `
        <div class="card" style="background:var(--wish-bg);padding:13px 14px;margin-bottom:10px;">
          <div style="font-weight:900;font-size:15px;">🎁 Сундуки с питомцами и подарками</div>
          <div class="muted" style="margin-top:3px;font-size:12.5px;">
            Все новые питомцы выпадают по честному рандому — редкого или легендарного поймать непросто, но тем круче удача! ✨
          </div>
          <div style="margin-top:6px;font-size:12px;font-weight:800;color:var(--accent-dark);">
            Открыто сундуков: ${pw.chestsOpened || 0} · Челлендж дня дарит +1 бесплатный сундук!
          </div>
        </div>

        <div class="pet-chests-grid">
          ${(pw.freeChests || 0) > 0 ? `
            <div class="pet-chest-card free">
              <div class="pet-chest-icon">🎁</div>
              <div style="font-weight:900;font-size:15px;">Подарочный сундук</div>
              <div class="muted" style="font-size:12px;">В наличии: ${pw.freeChests} шт.</div>
              <button class="btn btn-mint btn-sm btn-full" data-open-chest="free">Открыть бесплатно!</button>
            </div>
          ` : ''}

          <div class="pet-chest-card">
            <div class="pet-chest-icon">🎀</div>
            <div style="font-weight:900;font-size:15px;">Уютный сундук</div>
            <div class="muted" style="font-size:12px;">Питомец 25% · Наряд 22% · Игрушка 23%</div>
            <button class="btn btn-primary btn-sm btn-full" data-open-chest="normal">Открыть · ⭐ 450</button>
          </div>

          <div class="pet-chest-card golden">
            <div class="pet-chest-icon">👑</div>
            <div style="font-weight:900;font-size:15px;">Золотой сундук</div>
            <div class="muted" style="font-size:12px;">Питомец 45% · Выше шанс редкостей!</div>
            <button class="btn btn-lav btn-sm btn-full" data-open-chest="golden">Открыть · ⭐ 950</button>
          </div>
        </div>

        <div class="card" style="margin-top:10px;padding:10px 12px;font-size:11.5px;">
          <div style="font-weight:900;margin-bottom:4px;">🎲 Шансы на питомцев (Уютный / Золотой):</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;color:var(--text-muted);font-weight:700;">
            <span>🟢 Обычный: <b>14% / 19%</b></span>
            <span>🔵 Редкий: <b>7% / 15%</b></span>
            <span>🟣 Эпический: <b>3.2% / 8.5%</b></span>
            <span>🟡 Легендарный: <b>0.8% / 2.5%</b></span>
          </div>
        </div>
      ` : ''}

      ${activeSubTab === 'pets' ? `
        ${nextMilestone ? `
          <div class="card" style="padding:11px 13px;margin-bottom:10px;background:var(--surface-soft);">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:900;">
              <span>🎯 Следующий питомец по баллам: ${nextMilestone.emoji} ${nextMilestone.name}</span>
              <span>${Math.min(pw.totalEarned || 0, nextMilestone.milestone)} / ${nextMilestone.milestone} ⭐</span>
            </div>
            <div class="pet-bar-track" style="margin-top:6px;height:9px;">
              <div class="pet-bar-fill" style="width:${Math.min(100, Math.round(((pw.totalEarned || 0) / nextMilestone.milestone) * 100))}%;background:var(--accent);"></div>
            </div>
          </div>
        ` : ''}

        <div class="pet-shop-grid">
          ${PETS_CATALOG.map((p) => {
            const unlocked = pw.unlockedPets.includes(p.id);
            const active = pw.activePetId === p.id;
            const unlockHint = p.unlockType === 'milestone'
              ? `Набери ${p.milestone} ⭐ или из сундука`
              : 'Выпадает из сундуков 🎁';
            return `
              <div class="pet-shop-card ${active ? 'equipped' : ''} ${unlocked ? '' : 'locked'}">
                <div class="pet-shop-thumb">
                  <img src="${p.img}" alt="${escHtml(p.name)}" class="${unlocked ? '' : 'silhouette'}" />
                </div>
                <div class="pet-rarity-badge r-${p.rarity}">${p.rarityLabel}</div>
                <div class="pet-shop-title">${p.emoji} ${escHtml(pw.petNames?.[p.id] || p.name)}</div>
                <div class="pet-shop-desc">${unlocked ? escHtml(p.bio) : unlockHint}</div>
                ${unlocked ? `
                  <button class="btn btn-sm btn-full ${active ? 'btn-mint' : 'btn-soft'}" data-pick-pet="${p.id}">
                    ${active ? '✓ Сейчас в комнате' : 'Позвать в комнату'}
                  </button>
                ` : `
                  <button class="btn btn-sm btn-full btn-outline" data-go-chests="1">
                    ${p.unlockType === 'milestone' ? `🔒 ${p.milestone} ⭐` : '🎁 В сундуках'}
                  </button>
                `}
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;

  // Bind sub-tabs
  $main.querySelectorAll('[data-psub]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      activeSubTab = b.dataset.psub;
      renderPetTab($main, deps);
    });
  });

  // Tap pet to pet/cuddle for free!
  $main.querySelector('#pet-tap-target')?.addEventListener('click', () => {
    if (grammarSad) {
      sfx.click();
      st.happy = Math.min(st.happy, 22);
      pw.updatedAt = Date.now();
      saveState(state);
      updateHUD();
      const sadLines = [
        'Спасибо, что гладишь... но я всё равно грущу без грамматики в Notion 🥺',
        'Сделай хоть 1 кирпичик грамматики в Notion — и я сразу развеселюсь! 🧱😢',
        'Мне грустно, пока в плане с кирпичиками ничего не сделано... 📖💧'
      ];
      triggerAnim('sad', sadLines[Math.floor(Math.random() * sadLines.length)], ['😢', '💧', '🧱']);
      return;
    }
    sfx.petHappy();
    st.happy = Math.min(100, st.happy + 5);
    const todayStr = new Date().toISOString().slice(0, 10);
    if (st.petTapXpDate !== todayStr) {
      st.petTapXpDate = todayStr;
      st.petTapXpCount = 0;
    }
    let lvlUp = false;
    if ((st.petTapXpCount || 0) < 5) {
      st.petTapXpCount = (st.petTapXpCount || 0) + 1;
      lvlUp = addPetXp(pw, 4);
    }
    pw.updatedAt = Date.now();
    saveState(state);
    updateHUD();
    const lines = ['Мяу-гав! Люблю тебя! 💕', 'Ещё погладь! ✨', 'Я в тебя верю — учи слова! 🌟', 'Хвостик виляет от счастья! 🐾'];
    const line = lvlUp ? `Ура! Новый уровень дружбы Lv.${st.level}! (+25 ⭐)` : lines[Math.floor(Math.random() * lines.length)];
    triggerAnim('happy', line, ['💕', '✨', '💛']);
  });

  // Rename pet
  $main.querySelector('#pet-rename-btn')?.addEventListener('click', () => {
    sfx.click();
    openRenameModal($modal, petDisplayName, (newName) => {
      if (!pw.petNames) pw.petNames = {};
      pw.petNames[pet.id] = newName;
      pw.updatedAt = Date.now();
      saveState(state);
      toast(`Имя сохранено: ${newName} 💕`);
      renderPetTab($main, deps);
    });
  });

  // Care actions (Feed, Water, Walk, Play, Brush, Grooming)
  $main.querySelectorAll('[data-care]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = CARE_ACTIONS.find((a) => a.id === btn.dataset.care);
      if (!action) return;
      if ((pw.coins || 0) < action.cost) {
        sfx.wrong();
        toast(`Нужно ${action.cost} ⭐ — сыграй 1 мини-игру и заработай баллы! 🎮`);
        return;
      }
      pw.coins -= action.cost;
      pw.careCount = (pw.careCount || 0) + 1;
      let sceneOverride = null;
      let fx = action.fx;
      let msg = action.msg;
      let xpGain = 14;

      if (action.id === 'feed') {
        st.hunger = Math.min(100, st.hunger + 30);
        st.happy = Math.min(100, st.happy + 8);
        sfx.eat();
      } else if (action.id === 'water') {
        st.thirst = Math.min(100, st.thirst + 34);
        st.happy = Math.min(100, st.happy + 6);
        sfx.splash();
      } else if (action.id === 'walk') {
        st.happy = Math.min(100, st.happy + 30);
        st.clean = Math.max(25, st.clean - 6);
        xpGain = 20;
        sceneOverride = 'park';
        sfx.petHappy();
      } else if (action.id === 'play') {
        st.happy = Math.min(100, st.happy + (activeToyMeta.bonusHappy || 24));
        st.hunger = Math.max(25, st.hunger - 4);
        xpGain = 18;
        fx = [activeToyMeta.icon, '💕', '🎉'];
        msg = `Поиграли с «${activeToyMeta.name}»!`;
        sfx.petHappy();
      } else if (action.id === 'brush') {
        st.clean = Math.min(100, st.clean + 22);
        st.happy = Math.min(100, st.happy + 16);
        sfx.petHappy();
      } else if (action.id === 'groom') {
        st.clean = 100;
        st.happy = Math.min(100, st.happy + 26);
        xpGain = 30;
        sceneOverride = 'spa';
        sfx.splash();
        setTimeout(() => sfx.win(), 240);
      }

      st.lastTick = Date.now();
      if (grammarSad) {
        st.happy = Math.min(st.happy, 22);
      }
      const lvlUp = addPetXp(pw, xpGain);
      pw.updatedAt = Date.now();
      const unlockedNow = syncMilestoneUnlocks(state);
      saveState(state);
      updateHUD();
      if (grammarSad) {
        msg = action.id === 'feed'
          ? 'Вкусно... но я всё равно грущу без грамматики в Notion 😢'
          : 'Спасибо... но мне грустно, пока не сделан кирпичик в Notion 🧱🥺';
        fx = ['🥺', '💧', '🧱'];
      } else if (lvlUp) {
        msg = `🎉 Уровень дружбы Lv.${st.level}! +25 ⭐`;
        sfx.win();
      }
      if (unlockedNow.length) {
        toast(`🐾 Открыт новый питомец: ${unlockedNow[0].name}!`);
      }
      triggerAnim(grammarSad ? 'sad' : action.anim, msg, fx, sceneOverride);
    });
  });

  // Rooms switch/buy
  $main.querySelectorAll('[data-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rm = ROOMS_CATALOG.find((r) => r.id === btn.dataset.room);
      if (!rm) return;
      if (pw.ownedRooms.includes(rm.id)) {
        sfx.click();
        pw.room = rm.id;
        pw.updatedAt = Date.now();
        saveState(state);
        renderPetTab($main, deps);
        return;
      }
      if ((pw.coins || 0) < rm.price) {
        sfx.wrong();
        toast(`Нужно ${rm.price} ⭐ для фона «${rm.name}»`);
        return;
      }
      pw.coins -= rm.price;
      pw.ownedRooms.push(rm.id);
      pw.room = rm.id;
      pw.updatedAt = Date.now();
      saveState(state);
      updateHUD();
      sfx.win();
      toast(`Новый фон открыт: ${rm.icon} ${rm.name}!`);
      renderPetTab($main, deps);
    });
  });

  // Go to games shortcut
  $main.querySelector('#pet-go-games')?.addEventListener('click', () => {
    sfx.click();
    onGoGames();
  });

  // Wardrobe buy / equip
  $main.querySelectorAll('[data-outfit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const out = OUTFITS_CATALOG.find((o) => o.id === btn.dataset.outfit);
      if (!out) return;
      if (pw.ownedOutfits.includes(out.id)) {
        pw.equippedOutfits[pet.id] = out.id;
        pw.updatedAt = Date.now();
        saveState(state);
        sfx.petHappy();
        triggerAnim('happy', out.id === 'none' ? 'Свободно и удобно!' : `Смотри, как мне идёт ${out.name}! ✨`, ['✨', '💖', out.icon]);
        return;
      }
      if ((pw.coins || 0) < out.price) {
        sfx.wrong();
        toast(`Не хватает баллов (нужно ${out.price} ⭐) — сыграй пару игр! 🎮`);
        return;
      }
      pw.coins -= out.price;
      pw.ownedOutfits.push(out.id);
      pw.equippedOutfits[pet.id] = out.id;
      pw.updatedAt = Date.now();
      saveState(state);
      updateHUD();
      sfx.win();
      toast(`Куплено и надето: ${out.icon} ${out.name}!`);
      triggerAnim('jump', `Ура! Новый образ: ${out.name}! ✨`, ['✨', '🎉', out.icon]);
    });
  });

  // Toys buy / equip
  $main.querySelectorAll('[data-toy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const toy = TOYS_CATALOG.find((t) => t.id === btn.dataset.toy);
      if (!toy) return;
      if (pw.ownedToys.includes(toy.id)) {
        pw.activeToy = toy.id;
        pw.updatedAt = Date.now();
        saveState(state);
        sfx.click();
        toast(`Игрушка в комнате: ${toy.icon} ${toy.name}`);
        renderPetTab($main, deps);
        return;
      }
      if ((pw.coins || 0) < toy.price) {
        sfx.wrong();
        toast(`Нужно ${toy.price} ⭐ для игрушки «${toy.name}»`);
        return;
      }
      pw.coins -= toy.price;
      pw.ownedToys.push(toy.id);
      pw.activeToy = toy.id;
      pw.updatedAt = Date.now();
      saveState(state);
      updateHUD();
      sfx.win();
      toast(`Куплена игрушка: ${toy.icon} ${toy.name}!`);
      triggerAnim('jump', `Ого, новая игрушка! Поиграем? ${toy.icon}`, [toy.icon, '💕', '✨']);
    });
  });

  // Chests open
  $main.querySelectorAll('[data-open-chest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.openChest;
      if (mode === 'free') {
        if ((pw.freeChests || 0) <= 0) return;
        pw.freeChests -= 1;
      } else if (mode === 'normal') {
        if ((pw.coins || 0) < 450) { sfx.wrong(); toast('Нужно 450 ⭐ — позанимайся в играх! 🎮'); return; }
        pw.coins -= 450;
      } else if (mode === 'golden') {
        if ((pw.coins || 0) < 950) { sfx.wrong(); toast('Нужно 950 ⭐ для Золотого сундука! 🎮'); return; }
        pw.coins -= 950;
      }

      const loot = rollChestLoot(pw, mode === 'golden' ? 'golden' : 'normal');
      pw.updatedAt = Date.now();
      saveState(state);
      updateHUD();
      sfx.chestOpen();

      openChestResultModal($modal, loot, () => {
        if (loot.kind === 'pet') {
          pw.activePetId = loot.item.id;
          pw.updatedAt = Date.now();
          saveState(state);
          activeSubTab = 'care';
          triggerAnim('jump', `Привет! Я ${loot.item.name}! 🐾`, ['🎉', '💕', '✨']);
        } else if (loot.kind === 'outfit') {
          pw.equippedOutfits[pet.id] = loot.item.id;
          pw.updatedAt = Date.now();
          saveState(state);
          renderPetTab($main, deps);
        } else if (loot.kind === 'toy') {
          pw.activeToy = loot.item.id;
          pw.updatedAt = Date.now();
          saveState(state);
          renderPetTab($main, deps);
        } else {
          renderPetTab($main, deps);
        }
      });
    });
  });

  // Switch active pet
  $main.querySelectorAll('[data-pick-pet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.pickPet;
      if (!pw.unlockedPets.includes(pid)) return;
      pw.activePetId = pid;
      pw.updatedAt = Date.now();
      saveState(state);
      sfx.petHappy();
      const chosen = getPetMeta(pid);
      activeSubTab = 'care';
      triggerAnim('jump', `Привет! Я ${pw.petNames?.[pid] || chosen.name}! 💕`, ['🐾', '✨', '💛']);
    });
  });

  // Jump to chests tab from locked pet card
  $main.querySelectorAll('[data-go-chests]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      activeSubTab = 'chests';
      renderPetTab($main, deps);
    });
  });
}
