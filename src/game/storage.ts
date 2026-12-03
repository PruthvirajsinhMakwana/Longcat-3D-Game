import { BiomeId, CatFaceId, CatSkinId, LevelProgress, SavedData, SwipeSensitivity } from './types';

const STORAGE_KEY = 'longcat_3d_save_v2';
const LEGACY_KEY = 'longcat_3d_save_v1';

const VALID_SENSITIVITIES: SwipeSensitivity[] = ['sensitive', 'balanced', 'firm'];
const VALID_BIOMES: BiomeId[] = ['peach', 'meadow', 'frost', 'sakura', 'twilight'];

export const DEFAULT_SAVE: SavedData = {
  unlockedLevel: 100, // Allow exploring any of the 100 levels including Boss Trials while tracking clears & unlocks!
  currentLevelId: 1,
  progress: {},
  dailyProgress: {},
  skin: 'golden',
  catFace: 'classic',
  voxelTheme: 'biome',
  cameraMode: 'classic',
  swipeSensitivity: 'balanced',
  pawCoins: 120,
  purchasedSkins: [],
  purchasedFaces: [],
  lastLoginClaimDate: null,
  loginStreakDay: 0,
  totalLoginDays: 0,
  unlockedLoginLotus: false,
  unlockedRankChampion: false,
  bestIndiaRank: null,
  bestStateRank: null,
  homePreviewBiome: null,
  musicEnabled: true,
  sfxEnabled: true,
  weatherEnabled: true,
  endlessSolved: 0,
  hasSeenDemo: false,
  showDpad: false,
  playerName: '',
  playerState: 'Gujarat',
};

function computeRetroactiveCoins(parsed: Partial<SavedData>): number {
  const campaignSolved = Object.values(parsed.progress ?? {}).filter((p) => p.completed).length;
  const dailySolved = Object.values(parsed.dailyProgress ?? {}).filter((p) => p.completed).length;
  const endless = parsed.endlessSolved ?? 0;
  return 120 + campaignSolved * 30 + dailySolved * 60 + endless * 25;
}

export function loadSavedData(): SavedData {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SavedData>;

    const swipeSensitivity: SwipeSensitivity = VALID_SENSITIVITIES.includes(
      parsed.swipeSensitivity as SwipeSensitivity,
    )
      ? (parsed.swipeSensitivity as SwipeSensitivity)
      : 'balanced';

    const pawCoins =
      typeof parsed.pawCoins === 'number' && Number.isFinite(parsed.pawCoins)
        ? Math.max(0, Math.floor(parsed.pawCoins))
        : computeRetroactiveCoins(parsed);

    const homePreviewBiome: BiomeId | null =
      parsed.homePreviewBiome && VALID_BIOMES.includes(parsed.homePreviewBiome as BiomeId)
        ? (parsed.homePreviewBiome as BiomeId)
        : null;

    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedLevel: Math.max(100, parsed.unlockedLevel ?? 100),
      progress: parsed.progress ?? {},
      dailyProgress: parsed.dailyProgress ?? {},
      catFace: parsed.catFace ?? 'classic',
      swipeSensitivity,
      pawCoins,
      purchasedSkins: Array.isArray(parsed.purchasedSkins)
        ? (parsed.purchasedSkins as CatSkinId[])
        : [],
      purchasedFaces: Array.isArray(parsed.purchasedFaces)
        ? (parsed.purchasedFaces as CatFaceId[])
        : [],
      lastLoginClaimDate:
        typeof parsed.lastLoginClaimDate === 'string' ? parsed.lastLoginClaimDate : null,
      loginStreakDay: Math.max(0, Math.min(7, Number(parsed.loginStreakDay ?? 0))),
      totalLoginDays: Math.max(0, Number(parsed.totalLoginDays ?? 0)),
      unlockedLoginLotus: Boolean(parsed.unlockedLoginLotus),
      unlockedRankChampion: Boolean(parsed.unlockedRankChampion),
      bestIndiaRank:
        typeof parsed.bestIndiaRank === 'number' && parsed.bestIndiaRank > 0
          ? parsed.bestIndiaRank
          : null,
      bestStateRank:
        typeof parsed.bestStateRank === 'number' && parsed.bestStateRank > 0
          ? parsed.bestStateRank
          : null,
      homePreviewBiome,
      playerState: parsed.playerState || 'Gujarat',
      playerName: parsed.playerName || '',
      hasSeenDemo: Boolean(parsed.hasSeenDemo),
      showDpad: Boolean(parsed.showDpad),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveGameData(data: SavedData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function minRank(a: number | null | undefined, b: number | null | undefined): number | null {
  const va = typeof a === 'number' && a > 0 ? a : null;
  const vb = typeof b === 'number' && b > 0 ? b : null;
  if (va !== null && vb !== null) return Math.min(va, vb);
  return va ?? vb;
}

/**
 * Merges a remote cloud save with local progress so the player never loses higher progress, stars, coins, logins, or limited unlocks.
 */
export function mergeSavedData(local: SavedData, remote: Partial<SavedData> | null): SavedData {
  if (!remote) return local;

  const mergedProgress: Record<number, LevelProgress> = { ...local.progress };
  if (remote.progress) {
    for (const [k, rp] of Object.entries(remote.progress)) {
      const id = Number(k);
      const lp = mergedProgress[id];
      if (!lp) {
        mergedProgress[id] = rp;
      } else {
        mergedProgress[id] = {
          completed: lp.completed || rp.completed,
          bestMoves: Math.min(lp.bestMoves, rp.bestMoves),
          stars: Math.max(lp.stars, rp.stars),
        };
      }
    }
  }

  const mergedDaily: Record<string, LevelProgress> = { ...local.dailyProgress };
  if (remote.dailyProgress) {
    for (const [k, rp] of Object.entries(remote.dailyProgress)) {
      const lp = mergedDaily[k];
      if (!lp) {
        mergedDaily[k] = rp;
      } else {
        mergedDaily[k] = {
          completed: lp.completed || rp.completed,
          bestMoves: Math.min(lp.bestMoves, rp.bestMoves),
          stars: Math.max(lp.stars, rp.stars),
        };
      }
    }
  }

  const purchasedSkins = Array.from(
    new Set<CatSkinId>([
      ...(local.purchasedSkins ?? []),
      ...(Array.isArray(remote.purchasedSkins) ? (remote.purchasedSkins as CatSkinId[]) : []),
    ]),
  );

  const purchasedFaces = Array.from(
    new Set<CatFaceId>([
      ...(local.purchasedFaces ?? []),
      ...(Array.isArray(remote.purchasedFaces) ? (remote.purchasedFaces as CatFaceId[]) : []),
    ]),
  );

  const remoteCoins =
    typeof remote.pawCoins === 'number' && Number.isFinite(remote.pawCoins)
      ? Math.max(0, Math.floor(remote.pawCoins))
      : 0;

  const localClaim = local.lastLoginClaimDate ?? '';
  const remoteClaim = typeof remote.lastLoginClaimDate === 'string' ? remote.lastLoginClaimDate : '';
  const latestClaim = localClaim >= remoteClaim ? local.lastLoginClaimDate : remote.lastLoginClaimDate ?? null;

  return {
    ...local,
    progress: mergedProgress,
    dailyProgress: mergedDaily,
    endlessSolved: Math.max(local.endlessSolved, remote.endlessSolved ?? 0),
    currentLevelId: Math.max(local.currentLevelId, remote.currentLevelId ?? 1),
    pawCoins: Math.max(local.pawCoins, remoteCoins),
    purchasedSkins,
    purchasedFaces,
    lastLoginClaimDate: latestClaim,
    loginStreakDay: Math.max(local.loginStreakDay, Number(remote.loginStreakDay ?? 0)),
    totalLoginDays: Math.max(local.totalLoginDays, Number(remote.totalLoginDays ?? 0)),
    unlockedLoginLotus: local.unlockedLoginLotus || Boolean(remote.unlockedLoginLotus),
    unlockedRankChampion: local.unlockedRankChampion || Boolean(remote.unlockedRankChampion),
    bestIndiaRank: minRank(local.bestIndiaRank, remote.bestIndiaRank),
    bestStateRank: minRank(local.bestStateRank, remote.bestStateRank),
    swipeSensitivity: local.swipeSensitivity || remote.swipeSensitivity || 'balanced',
    playerName: local.playerName || remote.playerName || '',
    playerState: local.playerState || remote.playerState || 'Gujarat',
    hasSeenDemo: local.hasSeenDemo || Boolean(remote.hasSeenDemo),
  };
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeDailyStreak(
  dailyProgress: Record<string, LevelProgress>,
  todayKey: string,
): number {
  let cursor = dailyProgress[todayKey]?.completed ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  while (dailyProgress[cursor]?.completed) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}
