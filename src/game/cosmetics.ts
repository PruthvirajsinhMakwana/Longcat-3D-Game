import { CAT_SKINS, SKIN_ORDER } from './biomes';
import { PlayerProgressStats, ThemeUnlockStatus } from './themes';
import { CatFaceId, CatSkinId, LevelDef } from './types';

export interface CosmeticUnlockStatus extends ThemeUnlockStatus {
  unlockKind: 'starter' | 'reward' | 'premium' | 'limited';
  limitedSource?: 'rank' | 'login';
  coinPrice?: number;
  purchased?: boolean;
}

export interface CosmeticUnlockContext {
  purchasedSkins?: CatSkinId[];
  purchasedFaces?: CatFaceId[];
  unlockedRankChampion?: boolean;
  unlockedLoginLotus?: boolean;
  bestIndiaRank?: number | null;
  bestStateRank?: number | null;
  loginStreakDay?: number;
}

export interface CatFaceDef {
  id: CatFaceId;
  name: string;
  tag: string;
  description: string;
  accentHex: string;
  coinPrice?: number;
  isPremiumAnimated?: boolean;
  isRankExclusive?: boolean;
  checkUnlock: (stats: PlayerProgressStats, ctx?: CosmeticUnlockContext) => CosmeticUnlockStatus;
}

export const CAT_FACES: Record<CatFaceId, CatFaceDef> = {
  classic: {
    id: 'classic',
    name: 'Classic Cute',
    tag: 'Starter',
    description: 'Iconic voxel ears, glossy eyes, pink nose, and rosy cheeks.',
    accentHex: '#FFE014',
    checkUnlock: () => ({
      unlocked: true,
      unlockKind: 'starter',
      progressText: 'Starter',
      progressRatio: 1,
      requirementLabel: 'Unlocked from the start',
    }),
  },
  shades: {
    id: 'shades',
    name: 'Cool Shades',
    tag: '3 Solved',
    description: 'Sleek tinted voxel sunglasses with cyan reflection bars.',
    accentHex: '#0EA5E9',
    checkUnlock: (stats) => {
      const target = 3;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 3 puzzles in any mode',
      };
    },
  },
  blush_bow: {
    id: 'blush_bow',
    name: 'Sakura Bow',
    tag: '8 Solved',
    description: 'Hand-tied pink silk ribbon perched playfully by the right ear.',
    accentHex: '#EC4899',
    checkUnlock: (stats) => {
      const target = 8;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 8 puzzles in any mode',
      };
    },
  },
  starry: {
    id: 'starry',
    name: 'Starry Eyes',
    tag: '20 Stars',
    description: 'Sparkling golden star pupils with extra rosy cheek glow.',
    accentHex: '#F59E0B',
    checkUnlock: (stats) => {
      const target = 20;
      const cur = Math.min(stats.totalStars, target);
      return {
        unlocked: stats.totalStars >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} stars`,
        progressRatio: cur / target,
        requirementLabel: 'Earn 20 Stars across puzzles',
      };
    },
  },
  ninja: {
    id: 'ninja',
    name: 'Shadow Ninja',
    tag: '20 Solved',
    description: 'Crimson shinobi headband with brushed steel forehead crest.',
    accentHex: '#EF4444',
    checkUnlock: (stats) => {
      const target = 20;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 20 puzzles total',
      };
    },
  },
  wizard_hat: {
    id: 'wizard_hat',
    name: 'Arcane Wizard',
    tag: '35 Solved',
    description: 'Starlight indigo pointed wizard hat with a golden brim buckle.',
    accentHex: '#6366F1',
    checkUnlock: (stats) => {
      const target = 35;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 35 puzzles in any mode',
      };
    },
  },
  royal_monocle: {
    id: 'royal_monocle',
    name: 'Sir Whiskers',
    tag: '60 Stars',
    description: 'Polished brass monocle with crystal lens & dapper curled mustache.',
    accentHex: '#D97706',
    checkUnlock: (stats) => {
      const target = 60;
      const cur = Math.min(stats.totalStars, target);
      return {
        unlocked: stats.totalStars >= target,
        unlockKind: 'reward',
        progressText: `${cur}/${target} stars`,
        progressRatio: cur / target,
        requirementLabel: 'Earn 60 Stars across puzzles',
      };
    },
  },
  iron_crown: {
    id: 'iron_crown',
    name: 'Iron Paw Crown',
    tag: 'Lv 50 Trial',
    description: 'Royal gold & ruby crown forged for conquering Level 50 (No Undo).',
    accentHex: '#D97706',
    checkUnlock: (stats) => {
      const unlocked = stats.clearedLv50 || stats.totalSolved >= 50;
      return {
        unlocked,
        unlockKind: 'reward',
        progressText: stats.clearedLv50
          ? 'Lv 50 Cleared!'
          : `${Math.min(stats.totalSolved, 50)}/50 or Beat Lv 50`,
        progressRatio: unlocked ? 1 : Math.min(stats.totalSolved, 50) / 50,
        requirementLabel: 'Beat Level 50 (No-Undo Hard Trial)',
      };
    },
  },
  cyber_visor: {
    id: 'cyber_visor',
    name: 'Cyber Visor',
    tag: 'Lv 75 / Streak',
    description: 'Glowing cyan synthwave visor with neon side emitters.',
    accentHex: '#06B6D4',
    checkUnlock: (stats) => {
      const unlocked = stats.clearedLv75 || stats.dailyStreak >= 3 || stats.totalSolved >= 75;
      const ratio = Math.max(
        Math.min(stats.dailyStreak, 3) / 3,
        Math.min(stats.totalSolved, 75) / 75,
      );
      return {
        unlocked,
        unlockKind: 'reward',
        progressText: stats.clearedLv75
          ? 'Lv 75 Cleared!'
          : stats.dailyStreak >= 3
            ? '3-Day Streak!'
            : `Beat Lv 75 or ${stats.dailyStreak}/3 streak`,
        progressRatio: unlocked ? 1 : ratio,
        requirementLabel: 'Beat Level 75 (No-Undo) or reach a 3-day Daily streak',
      };
    },
  },
  angel_wings: {
    id: 'angel_wings',
    name: 'Cloud Wings',
    tag: 'Animated',
    description: 'Fluffy feathered white & gold mini wings that flutter live as you slide.',
    accentHex: '#38BDF8',
    coinPrice: 150,
    isPremiumAnimated: true,
    checkUnlock: (_stats, ctx) => {
      const owned = Boolean(ctx?.purchasedFaces?.includes('angel_wings'));
      return {
        unlocked: owned,
        unlockKind: 'premium',
        coinPrice: 150,
        purchased: owned,
        progressText: owned ? 'Owned' : '150 Coins',
        progressRatio: owned ? 1 : 0,
        requirementLabel: owned ? 'Premium Animated · Owned' : 'Unlock with 150 Paw Coins',
      };
    },
  },
  flame_crest: {
    id: 'flame_crest',
    name: 'Solar Flame',
    tag: 'Animated',
    description: 'Blazing amber & crimson voxel flames dancing live above your cat.',
    accentHex: '#F97316',
    coinPrice: 220,
    isPremiumAnimated: true,
    checkUnlock: (_stats, ctx) => {
      const owned = Boolean(ctx?.purchasedFaces?.includes('flame_crest'));
      return {
        unlocked: owned,
        unlockKind: 'premium',
        coinPrice: 220,
        purchased: owned,
        progressText: owned ? 'Owned' : '220 Coins',
        progressRatio: owned ? 1 : 0,
        requirementLabel: owned ? 'Premium Animated · Owned' : 'Unlock with 220 Paw Coins',
      };
    },
  },
  champion_laurel: {
    id: 'champion_laurel',
    name: 'Champion Laurel',
    tag: 'Top Rank · Limited',
    description: 'Limited-edition animated golden victory laurel & emerald star for Top Rank legends.',
    accentHex: '#10B981',
    isPremiumAnimated: true,
    isRankExclusive: true,
    checkUnlock: (_stats, ctx) => {
      const unlocked = Boolean(ctx?.unlockedRankChampion);
      const bestLabel =
        ctx?.bestStateRank === 1
          ? 'State #1 Champion!'
          : ctx?.bestIndiaRank && ctx.bestIndiaRank <= 3
            ? `India #${ctx.bestIndiaRank} Champion!`
            : ctx?.bestStateRank
              ? `Best State #${ctx.bestStateRank}`
              : 'Reach Top 3 India or #1 State';
      return {
        unlocked,
        unlockKind: 'limited',
        limitedSource: 'rank',
        progressText: unlocked ? 'Limited Unlocked!' : bestLabel,
        progressRatio: unlocked ? 1 : ctx?.bestStateRank ? Math.max(0.15, 1 / ctx.bestStateRank) : 0.1,
        requirementLabel: 'Reach Top 3 All-India or #1 in your State',
      };
    },
  },
  sovereign_halo: {
    id: 'sovereign_halo',
    name: 'Grandmaster Halo',
    tag: 'Level 100',
    description: 'Radiant floating golden halo & diamond crest for Level 100 legends.',
    accentHex: '#7C3AED',
    checkUnlock: (stats) => ({
      unlocked: stats.clearedLv100,
      unlockKind: 'reward',
      progressText: stats.clearedLv100
        ? 'Lv 100 Legend!'
        : `Highest Lv ${stats.highestLevelCleared}/100`,
      progressRatio: stats.clearedLv100 ? 1 : Math.min(stats.highestLevelCleared, 99) / 100,
      requirementLabel: 'Beat Level 100 (No-Undo Grand Finale)',
    }),
  },
};

export const CAT_FACE_ORDER: CatFaceId[] = [
  'classic',
  'shades',
  'blush_bow',
  'starry',
  'ninja',
  'wizard_hat',
  'royal_monocle',
  'iron_crown',
  'cyber_visor',
  'angel_wings',
  'flame_crest',
  'champion_laurel',
  'sovereign_halo',
];

function normalizeCtx(
  ctxOrArray?: CosmeticUnlockContext | CatFaceId[] | CatSkinId[],
): CosmeticUnlockContext {
  if (!ctxOrArray) return {};
  if (Array.isArray(ctxOrArray)) {
    return {
      purchasedFaces: ctxOrArray as CatFaceId[],
      purchasedSkins: ctxOrArray as CatSkinId[],
    };
  }
  return ctxOrArray;
}

export function getCatFaceUnlockStatus(
  faceId: CatFaceId,
  stats: PlayerProgressStats,
  ctxOrPurchased?: CosmeticUnlockContext | CatFaceId[],
): CosmeticUnlockStatus {
  const def = CAT_FACES[faceId] ?? CAT_FACES.classic;
  return def.checkUnlock(stats, normalizeCtx(ctxOrPurchased));
}

export function getSkinUnlockStatus(
  skinId: CatSkinId,
  stats: PlayerProgressStats,
  ctxOrPurchased?: CosmeticUnlockContext | CatSkinId[],
): CosmeticUnlockStatus {
  const skin = CAT_SKINS[skinId];
  const ctx = normalizeCtx(ctxOrPurchased);

  if (skinId === 'sakura_bloom') {
    const target = 12;
    const cur = Math.min(stats.totalSolved, target);
    return {
      unlocked: stats.totalSolved >= target,
      unlockKind: 'reward',
      progressText: `${cur}/${target} solved`,
      progressRatio: cur / target,
      requirementLabel: 'Solve 12 puzzles in any mode',
    };
  }

  if (skinId === 'midnight_star') {
    const target = 35;
    const cur = Math.min(stats.totalStars, target);
    return {
      unlocked: stats.totalStars >= target,
      unlockKind: 'reward',
      progressText: `${cur}/${target} stars`,
      progressRatio: cur / target,
      requirementLabel: 'Earn 35 Stars across puzzles',
    };
  }

  if (skinId === 'golden_lotus') {
    const unlocked = Boolean(ctx.unlockedLoginLotus);
    const day = Math.min(7, ctx.loginStreakDay ?? 0);
    return {
      unlocked,
      unlockKind: 'limited',
      limitedSource: 'login',
      progressText: unlocked ? '7-Day Reward!' : `Day ${day}/7 Login`,
      progressRatio: unlocked ? 1 : day / 7,
      requirementLabel: 'Claim Day 7 Daily Login Jackpot',
    };
  }

  if (skinId === 'top_rank_emperor') {
    const unlocked = Boolean(ctx.unlockedRankChampion);
    const bestLabel =
      ctx.bestStateRank === 1
        ? 'State #1 Champion!'
        : ctx.bestIndiaRank && ctx.bestIndiaRank <= 3
          ? `India #${ctx.bestIndiaRank} Champion!`
          : ctx.bestStateRank
            ? `Best State #${ctx.bestStateRank}`
            : 'Top 3 India or #1 State';
    return {
      unlocked,
      unlockKind: 'limited',
      limitedSource: 'rank',
      progressText: unlocked ? 'Limited Unlocked!' : bestLabel,
      progressRatio: unlocked ? 1 : ctx.bestStateRank ? Math.max(0.15, 1 / ctx.bestStateRank) : 0.1,
      requirementLabel: 'Reach Top 3 All-India or #1 in your State',
    };
  }

  if (skinId === 'sovereign') {
    return {
      unlocked: stats.clearedLv100,
      unlockKind: 'reward',
      progressText: stats.clearedLv100
        ? 'Level 100 Legend!'
        : `Beat Level 100 (${stats.highestLevelCleared}/100)`,
      progressRatio: stats.clearedLv100 ? 1 : Math.min(stats.highestLevelCleared, 99) / 100,
      requirementLabel: 'Beat Level 100 (Very Hard · No Undo)',
    };
  }

  if (skin?.coinPrice && skin.coinPrice > 0) {
    const owned = Boolean(ctx.purchasedSkins?.includes(skinId));
    return {
      unlocked: owned,
      unlockKind: 'premium',
      coinPrice: skin.coinPrice,
      purchased: owned,
      progressText: owned ? 'Owned' : `${skin.coinPrice} Coins`,
      progressRatio: owned ? 1 : 0,
      requirementLabel: owned
        ? 'Premium Animated · Owned'
        : `Unlock with ${skin.coinPrice} Paw Coins`,
    };
  }

  return {
    unlocked: true,
    unlockKind: 'starter',
    progressText: 'Starter',
    progressRatio: 1,
    requirementLabel: 'Available from the start',
  };
}

export function getUnlockedFaceIds(
  stats: PlayerProgressStats,
  ctx?: CosmeticUnlockContext,
): CatFaceId[] {
  return CAT_FACE_ORDER.filter((id) => getCatFaceUnlockStatus(id, stats, ctx).unlocked);
}

export function getUnlockedSkinIds(
  stats: PlayerProgressStats,
  ctx?: CosmeticUnlockContext,
): CatSkinId[] {
  return SKIN_ORDER.filter((id) => getSkinUnlockStatus(id, stats, ctx).unlocked);
}

export function getNewlyUnlockedFaces(
  beforeStats: PlayerProgressStats,
  afterStats: PlayerProgressStats,
  ctx?: CosmeticUnlockContext,
): CatFaceDef[] {
  return CAT_FACE_ORDER.filter((id) => {
    const was = getCatFaceUnlockStatus(id, beforeStats, ctx).unlocked;
    const now = getCatFaceUnlockStatus(id, afterStats, ctx).unlocked;
    return !was && now;
  }).map((id) => CAT_FACES[id]);
}

export function getNewlyUnlockedSkins(
  beforeStats: PlayerProgressStats,
  afterStats: PlayerProgressStats,
  ctx?: CosmeticUnlockContext,
): (typeof CAT_SKINS)[CatSkinId][] {
  return SKIN_ORDER.filter((id) => {
    const was = getSkinUnlockStatus(id, beforeStats, ctx).unlocked;
    const now = getSkinUnlockStatus(id, afterStats, ctx).unlocked;
    return !was && now;
  }).map((id) => CAT_SKINS[id]);
}

/**
 * Calculates in-game Paw Coins earned upon solving a puzzle so players naturally
 * unlock Premium Animated Skins & Faces through skill and daily play.
 */
export function computeVictoryCoinReward(
  levelDef: LevelDef,
  starsEarned: number,
  isFirstClear: boolean,
  dailyStreak: number,
): number {
  if (levelDef.id === 100 && !levelDef.isDaily && !levelDef.isProcedural) {
    return isFirstClear ? 400 : 80;
  }
  if ((levelDef.id === 50 || levelDef.id === 75) && !levelDef.isDaily && !levelDef.isProcedural) {
    return isFirstClear ? 150 : 45;
  }
  if (levelDef.isDaily) {
    return isFirstClear ? 75 + Math.min(dailyStreak, 7) * 10 : 15;
  }
  if (levelDef.isProcedural) {
    return 30 + (starsEarned === 3 ? 10 : 0);
  }
  if (isFirstClear) {
    return 40 + (starsEarned === 3 ? 15 : starsEarned === 2 ? 5 : 0);
  }
  return 10;
}
