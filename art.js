// Unique cozy editorial SVG association artwork for every word (+ supports custom word.image URLs)

const SCENES = {
  curious: {
    bg: ['#FBE4F0', '#E8E0FC'],
    svg: `
      <circle cx="80" cy="60" r="32" fill="#FFF" stroke="#8B6CE8" stroke-width="6"/>
      <line x1="103" y1="83" x2="128" y2="108" stroke="#8B6CE8" stroke-width="9" stroke-linecap="round"/>
      <circle cx="72" cy="54" r="10" fill="#FFE082"/>
      <text x="128" y="42" font-size="22" fill="#E85D88" font-weight="900">?</text>
      <text x="32" y="98" font-size="18" fill="#8B6CE8" font-weight="900">✦</text>`
  },
  serene: {
    bg: ['#D7F1FF', '#FCEAEF'],
    svg: `
      <circle cx="80" cy="66" r="22" fill="#FFE699"/>
      <path d="M0 78 Q45 64 90 78 T160 76 L160 120 L0 120 Z" fill="#9ED5F0"/>
      <path d="M35 92 L125 92 M50 102 L110 102" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
      <path d="M22 44 Q32 36 42 44 M42 44 Q52 36 62 44" fill="none" stroke="#6E7C99" stroke-width="2.5" stroke-linecap="round"/>`
  },
  glimpse: {
    bg: ['#FFF0E6', '#F4E4FA'],
    svg: `
      <path d="M24 62 Q80 22 136 62 Q80 102 24 62 Z" fill="#FFF" stroke="#E85D88" stroke-width="4.5"/>
      <circle cx="80" cy="62" r="19" fill="#8B6CE8"/>
      <circle cx="80" cy="62" r="9" fill="#2D2235"/>
      <circle cx="74" cy="56" r="4" fill="#FFF"/>
      <text x="124" y="34" font-size="16" fill="#F5A623">✦</text>`
  },
  wander: {
    bg: ['#E5F6EC', '#FFF4DF'],
    svg: `
      <path d="M16 112 Q65 88 74 64 T132 22" fill="none" stroke="#E89D72" stroke-width="14" stroke-linecap="round"/>
      <path d="M16 112 Q65 88 74 64 T132 22" fill="none" stroke="#FFF" stroke-width="2.5" stroke-dasharray="6 6"/>
      <circle cx="38" cy="48" r="14" fill="#81C784"/>
      <rect x="35" y="58" width="6" height="16" rx="2" fill="#8D6E63"/>
      <circle cx="122" cy="86" r="13" fill="#66BB6A"/>
      <rect x="119" y="95" width="6" height="15" rx="2" fill="#8D6E63"/>`
  },
  whisper: {
    bg: ['#EDE7FA', '#FCE8F2'],
    svg: `
      <rect x="24" y="28" width="76" height="48" rx="18" fill="#FFF" stroke="#B69DF8" stroke-width="3.5"/>
      <path d="M40 76 L34 92 L54 76 Z" fill="#FFF" stroke="#B69DF8" stroke-width="3"/>
      <text x="62" y="57" text-anchor="middle" font-size="16" fill="#8B6CE8" font-weight="900">shh...</text>
      <path d="M112 46 Q124 54 112 64 M124 38 Q140 54 124 72" fill="none" stroke="#E85D88" stroke-width="3" stroke-linecap="round"/>`
  },
  vivid: {
    bg: ['#FFF0F6', '#FFF8DC'],
    svg: `
      <path d="M22 96 A58 58 0 0 1 138 96" fill="none" stroke="#FF6B8B" stroke-width="11" stroke-linecap="round"/>
      <path d="M34 96 A46 46 0 0 1 126 96" fill="none" stroke="#FFD166" stroke-width="11" stroke-linecap="round"/>
      <path d="M46 96 A34 34 0 0 1 114 96" fill="none" stroke="#4ECDC4" stroke-width="11" stroke-linecap="round"/>
      <path d="M58 96 A22 22 0 0 1 102 96" fill="none" stroke="#9B7EDE" stroke-width="11" stroke-linecap="round"/>`
  },
  cozy: {
    bg: ['#FFF0E5', '#FBE2EC'],
    svg: `
      <rect x="46" y="54" width="58" height="48" rx="14" fill="#F06D97"/>
      <path d="M104 64 Q122 64 122 77 Q122 90 104 90" fill="none" stroke="#F06D97" stroke-width="7"/>
      <path d="M62 44 Q58 34 65 26 M78 44 Q74 32 81 24 M92 44 Q88 34 95 28" fill="none" stroke="#C59BB0" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="75" cy="105" rx="44" ry="7" fill="#E9C7D8"/>`
  },
  sparkle: {
    bg: ['#2C214A', '#563880'],
    svg: `
      <path d="M80 18 L89 49 L120 58 L89 67 L80 98 L71 67 L40 58 L71 49 Z" fill="#FFE082"/>
      <path d="M36 24 L40 36 L52 40 L40 44 L36 56 L32 44 L20 40 L32 36 Z" fill="#F8BBD0"/>
      <path d="M124 72 L127 81 L136 84 L127 87 L124 96 L121 87 L112 84 L121 81 Z" fill="#B3E5FC"/>`
  },
  achieve: {
    bg: ['#FFF6DB', '#FCE7F1'],
    svg: `
      <path d="M52 28 H108 V56 C108 74 96 86 80 86 C64 86 52 74 52 56 Z" fill="#FFD166" stroke="#E09F1F" stroke-width="3"/>
      <path d="M52 38 H38 C38 56 44 64 54 64 M108 38 H122 C122 56 116 64 106 64" fill="none" stroke="#E09F1F" stroke-width="4.5"/>
      <rect x="73" y="84" width="14" height="14" fill="#E09F1F"/>
      <rect x="56" y="96" width="48" height="10" rx="5" fill="#C98212"/>
      <text x="80" y="62" text-anchor="middle" font-size="22" fill="#FFF">★</text>`
  },
  cherish: {
    bg: ['#FFE6EF', '#F3E8FF'],
    svg: `
      <path d="M80 98 C40 72 34 40 56 32 C68 28 76 36 80 44 C84 36 92 28 104 32 C126 40 120 72 80 98 Z" fill="#F06292"/>
      <path d="M62 48 Q66 40 74 44" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
      <text x="30" y="36" font-size="15" fill="#F5A623">✦</text>
      <text x="122" y="90" font-size="15" fill="#8B6CE8">✦</text>`
  },
  breeze: {
    bg: ['#DCF4FF', '#E8FAF3'],
    svg: `
      <path d="M22 46 H98 C112 46 112 28 98 28 C88 28 84 34 86 38" fill="none" stroke="#56B4E9" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M18 68 H126 C142 68 142 48 126 48" fill="none" stroke="#4ECDC4" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M36 90 H102 C116 90 116 106 102 106" fill="none" stroke="#80D8FF" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="128" cy="88" rx="9" ry="5" transform="rotate(-20 128 88)" fill="#81C784"/>`
  },
  dazzle: {
    bg: ['#2A1F47', '#4D2D6E'],
    svg: `
      <polygon points="80,20 118,52 80,104 42,52" fill="#80DEEA" stroke="#E0F7FA" stroke-width="3"/>
      <polygon points="80,20 98,52 80,104 62,52" fill="#B2EBF2" opacity="0.7"/>
      <line x1="42" y1="52" x2="118" y2="52" stroke="#FFF" stroke-width="2.5"/>
      <text x="26" y="34" font-size="16" fill="#FFE082">✦</text>
      <text x="124" y="88" font-size="16" fill="#F48FB1">✦</text>`
  },
  meadow: {
    bg: ['#DCF2FF', '#E4F8E6'],
    svg: `
      <path d="M0 78 Q55 56 110 74 T160 68 L160 120 L0 120 Z" fill="#95D5B2"/>
      <path d="M0 94 Q80 78 160 94 L160 120 L0 120 Z" fill="#74C69D"/>
      <circle cx="38" cy="92" r="7" fill="#FFF"/><circle cx="38" cy="92" r="3" fill="#FFD166"/>
      <circle cx="82" cy="100" r="8" fill="#FFB3C6"/><circle cx="82" cy="100" r="3" fill="#FFD166"/>
      <circle cx="124" cy="88" r="7" fill="#E0C3FC"/><circle cx="124" cy="88" r="3" fill="#FFD166"/>`
  },
  velvet: {
    bg: ['#3E204F', '#7A316F'],
    svg: `
      <path d="M0 30 Q40 12 80 34 T160 30 L160 120 L0 120 Z" fill="#9B3E78" opacity="0.65"/>
      <path d="M0 64 Q45 44 90 66 T160 58 L160 120 L0 120 Z" fill="#C45392" opacity="0.6"/>
      <path d="M0 94 Q55 78 110 96 T160 90 L160 120 L0 120 Z" fill="#E27BB2" opacity="0.45"/>
      <circle cx="120" cy="30" r="4" fill="#FFE082"/>`
  },
  lantern: {
    bg: ['#291E46', '#51376F'],
    svg: `
      <line x1="80" y1="0" x2="80" y2="26" stroke="#FFD166" stroke-width="3"/>
      <rect x="66" y="24" width="28" height="8" rx="4" fill="#D97B48"/>
      <ellipse cx="80" cy="62" rx="30" ry="34" fill="#FF9E6D"/>
      <ellipse cx="80" cy="62" rx="18" ry="32" fill="#FFD166" opacity="0.75"/>
      <rect x="66" y="92" width="28" height="7" rx="3" fill="#D97B48"/>
      <line x1="80" y1="99" x2="80" y2="112" stroke="#FFD166" stroke-width="3"/>`
  },
  pursue: {
    bg: ['#EDE7FC', '#FFE7F0'],
    svg: `
      <circle cx="106" cy="54" r="32" fill="#FFF" stroke="#E85D88" stroke-width="6"/>
      <circle cx="106" cy="54" r="18" fill="#FFF" stroke="#E85D88" stroke-width="5"/>
      <circle cx="106" cy="54" r="7" fill="#E85D88"/>
      <line x1="24" y1="96" x2="98" y2="58" stroke="#6E4FD6" stroke-width="5" stroke-linecap="round"/>
      <polygon points="106,54 91,54 97,66" fill="#6E4FD6"/>`
  },
  bloom: {
    bg: ['#FFEBF3', '#F2FAEE'],
    svg: `
      <g transform="translate(80,58)">
        <circle cx="0" cy="-22" r="16" fill="#F8BBD0"/>
        <circle cx="21" cy="-7" r="16" fill="#F48FB1"/>
        <circle cx="13" cy="18" r="16" fill="#F8BBD0"/>
        <circle cx="-13" cy="18" r="16" fill="#F48FB1"/>
        <circle cx="-21" cy="-7" r="16" fill="#F8BBD0"/>
        <circle cx="0" cy="0" r="11" fill="#FFD166"/>
      </g>`
  },
  mystery: {
    bg: ['#2C214A', '#453273'],
    svg: `
      <rect x="44" y="22" width="72" height="82" rx="12" fill="#6D4EC9" stroke="#C5B4F5" stroke-width="3"/>
      <rect x="52" y="22" width="10" height="82" fill="#5236A8"/>
      <circle cx="84" cy="58" r="16" fill="#FFE082"/>
      <text x="84" y="65" text-anchor="middle" font-size="22" font-weight="900" fill="#453273">?</text>`
  },
  harmony: {
    bg: ['#E8F6FF', '#FBEAF4'],
    svg: `
      <path d="M58 86 V34 L112 24 V76" fill="none" stroke="#8B6CE8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="48" cy="86" rx="13" ry="10" fill="#E85D88"/>
      <ellipse cx="102" cy="76" rx="13" ry="10" fill="#E85D88"/>
      <path d="M20 56 Q34 46 44 56 M120 48 Q134 38 144 48" fill="none" stroke="#F5A623" stroke-width="3" stroke-linecap="round"/>`
  },
  feather: {
    bg: ['#F5EEFF', '#E8F7FF'],
    svg: `
      <path d="M36 96 C46 50 86 24 126 24 C118 60 92 86 48 92 Z" fill="#B3E5FC" stroke="#64B5F6" stroke-width="3"/>
      <path d="M32 102 Q76 62 122 26" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M68 62 L62 48 M88 48 L84 34 M84 72 L98 70" stroke="#64B5F6" stroke-width="2.5" stroke-linecap="round"/>`
  }
};

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const FALLBACK_PALETTES = [
  ['#FCE4EC', '#EDE7F6', '#D46A8E'],
  ['#FFF0E5', '#FBE2EC', '#C0350F'],
  ['#E3F2FD', '#E8F5E9', '#4A89B8'],
  ['#FFF3E0', '#F3E5F5', '#D97B48'],
  ['#F3E5F5', '#E0F7FA', '#8B6CE8'],
  ['#E8FAF3', '#FFF6DB', '#3B9C73']
];

const FALLBACK_MOTIFS = [
  (c) => `<circle cx="24" cy="24" r="18" fill="#FFF" opacity="0.45"/><circle cx="138" cy="100" r="24" fill="#FFF" opacity="0.35"/><text x="26" y="34" font-size="15" fill="${c}">✦</text><text x="128" y="96" font-size="14" fill="${c}">✿</text>`,
  (c) => `<path d="M0 94 Q55 72 110 92 T160 86 L160 120 L0 120 Z" fill="#FFF" opacity="0.42"/><text x="124" y="34" font-size="15" fill="${c}">✦</text><circle cx="30" cy="28" r="10" fill="#FFF" opacity="0.5"/>`,
  (c) => `<path d="M0 30 Q45 12 95 28 T160 22 L160 0 L0 0 Z" fill="#FFF" opacity="0.45"/><circle cx="132" cy="96" r="16" fill="#FFF" opacity="0.45"/><text x="24" y="98" font-size="16" fill="${c}">✧</text>`,
  (c) => `<rect x="10" y="10" width="140" height="100" rx="16" fill="none" stroke="#FFF" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.75"/><text x="24" y="32" font-size="14" fill="${c}">✦</text><text x="128" y="98" font-size="14" fill="${c}">✦</text>`
];

function renderCustomSvg(word, uid) {
  const key = (word.en || '').toLowerCase().trim();
  const h = hashCode(key);
  const pal = FALLBACK_PALETTES[h % FALLBACK_PALETTES.length];
  const motif = FALLBACK_MOTIFS[h % FALLBACK_MOTIFS.length](pal[2]);
  const symbol = word.emoji || (word.en || '?')[0].toUpperCase();
  const isEmoji = Boolean(word.emoji);
  return `
    <svg viewBox="0 0 160 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${pal[0]}"/>
          <stop offset="100%" stop-color="${pal[1]}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="120" fill="url(#${uid})"/>
      ${motif}
      <circle cx="80" cy="60" r="33" fill="#FFFFFF" opacity="0.88"/>
      <text x="80" y="${isEmoji ? 72 : 73}" text-anchor="middle" font-size="${isEmoji ? 34 : 36}" font-weight="900" fill="${pal[2]}">${symbol}</text>
    </svg>`;
}

export function renderWordCardVisual(word, compact = false) {
  const key = (word.en || '').toLowerCase().trim();
  const uid = 'g_' + key.replace(/[^a-z0-9]/g, '') + '_' + (compact ? 'c' : 'f') + '_' + (hashCode(key) % 97);
  if (word.image) {
    const safeAlt = (word.en || '').replace(/"/g, '&quot;');
    const safeSrc = (word.image || '').replace(/"/g, '&quot;');
    return `<div style="position:relative;width:100%;height:100%;border-radius:inherit;overflow:hidden;">
      ${renderCustomSvg(word, uid)}
      <img src="${safeSrc}" alt="${safeAlt}" loading="lazy" onerror="this.remove()" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;" />
    </div>`;
  }
  const scene = SCENES[key];
  if (scene) {
    return `
      <svg viewBox="0 0 160 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${scene.bg[0]}"/>
            <stop offset="100%" stop-color="${scene.bg[1]}"/>
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="url(#${uid})"/>
        ${scene.svg}
      </svg>`;
  }
  return renderCustomSvg(word, uid);
}

// Converts a word's SVG scene into an Image dataURL for HTML5 Canvas (used by Jigsaw Picture Puzzle!)
export function wordArtworkToDataURL(word, overlayText = '') {
  const key = (word.en || '').toLowerCase().trim();
  const scene = SCENES[key];
  const pal = scene ? scene.bg : FALLBACK_PALETTES[hashCode(key) % FALLBACK_PALETTES.length];
  const sym = word.emoji || (word.en || 'A')[0].toUpperCase();
  const inner = scene
    ? scene.svg
    : `<circle cx="80" cy="54" r="28" fill="#FFF" opacity="0.85"/><text x="80" y="65" text-anchor="middle" font-size="30" font-weight="900" fill="${pal[2] || '#8B6CE8'}">${sym}</text>`;

  const safeText = (overlayText || word.en || '').replace(/[<>&"]/g, '');
  const fontSize = safeText.length > 22 ? 11 : safeText.length > 14 ? 14 : 20;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="320" height="320">
      <defs>
        <linearGradient id="pjg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${pal[0]}"/>
          <stop offset="100%" stop-color="${pal[1]}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" fill="url(#pjg)"/>
      <g transform="translate(0, 4)">${inner}</g>
      <rect x="10" y="116" width="140" height="34" rx="10" fill="rgba(255,255,255,0.92)" stroke="#E9D2E2" stroke-width="2"/>
      <text x="80" y="138" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="#2D2235">${safeText}</text>
    </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
