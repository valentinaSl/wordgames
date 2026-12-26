// Supabase Email Auth + Automatic Cloud Progress Sync (pinned @supabase/supabase-js@2.120.1)

const SUPABASE_URL = 'https://ejvtqymqxwasdcsgnpwq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_buv5_XSpF8IK16VnsQsAWQ_n4NU-6Js';
const SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';

let sb = null;
let currentUser = null;
let syncTimer = null;
let lastSyncAt = null;
let onUserChangeCb = null;

export function getCloudUser() {
  return currentUser;
}

export function getLastSyncAt() {
  return lastSyncAt;
}

export async function fetchGrammarMood() {
  try {
    const url = `${SUPABASE_URL}/rest/v1/wordgames_grammar_status?id=eq.nika&select=is_sad,missed_date,last_completed_date,message,updated_at`;
    const res = await fetch(url, {
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return null;
    return {
      isSad: Boolean(row.is_sad),
      missedDate: row.missed_date || null,
      lastCompletedDate: row.last_completed_date || null,
      message: row.message || '',
      updatedAt: row.updated_at || null
    };
  } catch (_) {
    return null;
  }
}

async function ensureClient() {
  if (sb) return sb;
  try {
    const mod = await import(SDK_URL);
    sb = mod.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return sb;
  } catch (_) {
    return null;
  }
}

function mergePetWorld(localPw, cloudPw) {
  if (!localPw && !cloudPw) return undefined;
  if (!cloudPw) return { ...localPw };
  if (!localPw) return { ...cloudPw };
  const useLocal = (localPw.updatedAt || 0) >= (cloudPw.updatedAt || 0);
  const primary = useLocal ? localPw : cloudPw;
  const secondary = useLocal ? cloudPw : localPw;
  return {
    ...secondary,
    ...primary,
    coins: primary.coins ?? secondary.coins ?? 120,
    totalEarned: Math.max(localPw.totalEarned || 0, cloudPw.totalEarned || 0),
    activePetId: primary.activePetId || secondary.activePetId || 'chihuahua',
    petNames: { ...(secondary.petNames || {}), ...(primary.petNames || {}) },
    unlockedPets: [...new Set(['chihuahua', ...(cloudPw.unlockedPets || []), ...(localPw.unlockedPets || [])])],
    ownedOutfits: [...new Set(['none', ...(cloudPw.ownedOutfits || []), ...(localPw.ownedOutfits || [])])],
    equippedOutfits: { ...(secondary.equippedOutfits || {}), ...(primary.equippedOutfits || {}) },
    ownedToys: [...new Set(['ball', ...(cloudPw.ownedToys || []), ...(localPw.ownedToys || [])])],
    activeToy: primary.activeToy || secondary.activeToy || 'ball',
    room: primary.room || secondary.room || 'bedroom',
    ownedRooms: [...new Set(['bedroom', 'park', ...(cloudPw.ownedRooms || []), ...(localPw.ownedRooms || [])])],
    chestsOpened: Math.max(localPw.chestsOpened || 0, cloudPw.chestsOpened || 0),
    freeChests: primary.freeChests ?? secondary.freeChests ?? 0,
    pityCounter: primary.pityCounter ?? secondary.pityCounter ?? 0,
    careCount: Math.max(localPw.careCount || 0, cloudPw.careCount || 0),
    retroGranted: Boolean(localPw.retroGranted || cloudPw.retroGranted),
    stats: {
      ...(secondary.stats || {}),
      ...(primary.stats || {}),
      level: Math.max(localPw.stats?.level || 1, cloudPw.stats?.level || 1),
      xp: Math.max(localPw.stats?.xp || 0, cloudPw.stats?.xp || 0)
    },
    updatedAt: Math.max(localPw.updatedAt || 0, cloudPw.updatedAt || 0)
  };
}

// Merge local + cloud progress so logging in on an existing phone never loses words or pets
export function mergeStates(localState, cloudState) {
  if (!cloudState || typeof cloudState !== 'object') return { ...localState };
  const useLocalFavs = (localState.favUpdatedAt || 0) > (cloudState.favUpdatedAt || 0);
  const localDc = localState.dailyChallenge;
  const cloudDc = cloudState.dailyChallenge;
  let dailyChallenge = cloudDc || localDc || null;
  if (localDc && cloudDc) {
    if ((localDc.date || '') > (cloudDc.date || '')) dailyChallenge = localDc;
    else if ((cloudDc.date || '') > (localDc.date || '')) dailyChallenge = cloudDc;
    else dailyChallenge = (localDc.step || 0) >= (cloudDc.step || 0) ? localDc : cloudDc;
  }

  const merged = {
    ...localState,
    ...cloudState,
    version: Math.max(localState.version || 4, cloudState.version || 4, 5),
    streak: Math.max(localState.streak || 0, cloudState.streak || 0),
    bestStreak: Math.max(localState.bestStreak || 0, cloudState.bestStreak || 0, localState.streak || 0, cloudState.streak || 0),
    lastStudyDate:
      (localState.lastStudyDate || '') >= (cloudState.lastStudyDate || '')
        ? localState.lastStudyDate
        : cloudState.lastStudyDate,
    studyDays: [...new Set([...(localState.studyDays || []), ...(cloudState.studyDays || [])])].sort().slice(-90),
    streakFreezeWeek:
      (localState.streakFreezeWeek || '') >= (cloudState.streakFreezeWeek || '')
        ? localState.streakFreezeWeek
        : cloudState.streakFreezeWeek,
    freezeUsedDate:
      (localState.freezeUsedDate || '') >= (cloudState.freezeUsedDate || '')
        ? localState.freezeUsedDate
        : cloudState.freezeUsedDate,
    favoriteGames: useLocalFavs
      ? [...(localState.favoriteGames || [])]
      : [...(cloudState.favoriteGames || localState.favoriteGames || [])],
    favUpdatedAt: Math.max(localState.favUpdatedAt || 0, cloudState.favUpdatedAt || 0),
    dailyChallenge,
    theme: cloudState.theme || localState.theme || 'autumn_lilac',
    unlockedArt: [...new Set([...(localState.unlockedArt || []), ...(cloudState.unlockedArt || [])])],
    wishes: [...(cloudState.wishes || []), ...(localState.wishes || [])]
      .filter((v, i, arr) => arr.findIndex((x) => x.text === v.text && x.date === v.date) === i)
      .slice(-20),
    customWords: [...(cloudState.customWords || []), ...(localState.customWords || [])]
      .filter((v, i, arr) => v && v.en && arr.findIndex((x) => x && x.en && x.en.toLowerCase() === v.en.toLowerCase()) === i),
    watchedVideos: [...new Set([...(localState.watchedVideos || []), ...(cloudState.watchedVideos || [])])],
    petWorld: mergePetWorld(localState.petWorld, cloudState.petWorld)
  };

  // Merge wordProgress: keep the entry with more reviews / newer lastSeen
  const wp = { ...(cloudState.wordProgress || {}) };
  for (const [wid, lp] of Object.entries(localState.wordProgress || {})) {
    const cp = wp[wid];
    if (!cp) {
      wp[wid] = lp;
    } else {
      const lScore = (lp.correct || 0) + (lp.wrong || 0);
      const cScore = (cp.correct || 0) + (cp.wrong || 0);
      if ((lp.lastSeen || 0) > (cp.lastSeen || 0) || lScore > cScore) {
        wp[wid] = lp;
      }
    }
  }
  merged.wordProgress = wp;

  // Merge gameStats: keep max plays & best record
  const gs = { ...(cloudState.gameStats || {}) };
  for (const [gid, ls] of Object.entries(localState.gameStats || {})) {
    const cs = gs[gid];
    if (!cs) {
      gs[gid] = ls;
    } else {
      const lowerBetter = gid === 'match' || gid === 'memory';
      let best = cs.best;
      if (ls.best !== null && ls.best !== undefined) {
        if (best === null || best === undefined) best = ls.best;
        else best = lowerBetter ? Math.min(best, ls.best) : Math.max(best, ls.best);
      }
      gs[gid] = { plays: Math.max(ls.plays || 0, cs.plays || 0), best };
    }
  }
  merged.gameStats = gs;
  return merged;
}

export async function pullCloudState() {
  if (!sb || !currentUser) return null;
  try {
    const { data, error } = await sb
      .from('wordgames_progress')
      .select('state, updated_at')
      .eq('user_id', currentUser.id)
      .maybeSingle();
    if (error || !data) return null;
    lastSyncAt = data.updated_at || new Date().toISOString();
    return data.state;
  } catch (_) {
    return null;
  }
}

export async function pushCloudState(state) {
  if (!sb || !currentUser) return false;
  try {
    const { error } = await sb.from('wordgames_progress').upsert(
      {
        user_id: currentUser.id,
        email: currentUser.email,
        state,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id' }
    );
    if (!error) {
      lastSyncAt = new Date().toISOString();
      return true;
    }
  } catch (_) {}
  return false;
}

export function scheduleCloudSave(state) {
  if (!currentUser) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushCloudState(state);
  }, 650);
}

export async function initCloudAuth(onUserChanged) {
  onUserChangeCb = onUserChanged;
  const client = await ensureClient();
  if (!client) return null;

  try {
    const { data } = await client.auth.getSession();
    currentUser = data?.session?.user || null;

    client.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user || null;
      const changed = (nextUser?.id || null) !== (currentUser?.id || null);
      currentUser = nextUser;
      if (changed && onUserChangeCb) onUserChangeCb(currentUser);
    });
  } catch (_) {}

  return currentUser;
}

export async function sendMagicLink(email) {
  const client = await ensureClient();
  if (!client) return { ok: false, error: 'Нет подключения к облаку' };
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await client.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: redirectTo }
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithEmailPassword(email, password) {
  const client = await ensureClient();
  if (!client) return { ok: false, error: 'Нет подключения к облаку' };
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password
  });
  if (error) return { ok: false, error: error.message };
  currentUser = data?.user || null;
  return { ok: true, user: currentUser };
}

export async function signUpWithEmailPassword(email, password) {
  const client = await ensureClient();
  if (!client) return { ok: false, error: 'Нет подключения к облаку' };
  const redirectTo = window.location.origin + window.location.pathname;
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: redirectTo }
  });
  if (error) return { ok: false, error: error.message };
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { ok: false, error: 'Эта почта уже зарегистрирована — нажми «Войти» или выбери другую почту' };
  }
  currentUser = data?.session?.user || null;
  return { ok: true, user: currentUser, needsConfirm: !data?.session };
}

export async function signOutCloud() {
  if (!sb) return;
  try {
    await sb.auth.signOut();
  } catch (_) {}
  currentUser = null;
}
