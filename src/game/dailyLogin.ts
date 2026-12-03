import { CatSkinId, SavedData } from './types';

export interface DailyLoginRewardDay {
  day: number; // 1..7
  coins: number;
  label: string;
  bonusSkinId?: CatSkinId;
  bonusSkinLabel?: string;
}

export const DAILY_LOGIN_REWARDS: readonly DailyLoginRewardDay[] = [
  { day: 1, coins: 40, label: 'Welcome Paw' },
  { day: 2, coins: 60, label: 'Warm Stretch' },
  { day: 3, coins: 90, label: 'Lucky Whisker' },
  { day: 4, coins: 120, label: 'Golden Nap' },
  { day: 5, coins: 160, label: 'Starlight Purr' },
  { day: 6, coins: 220, label: 'Royal Treat' },
  {
    day: 7,
    coins: 350,
    label: 'Day 7 Jackpot',
    bonusSkinId: 'golden_lotus',
    bonusSkinLabel: 'Golden Lotus Animated Skin',
  },
];

export interface DailyLoginStatus {
  canClaimToday: boolean;
  claimedToday: boolean;
  /** The day number (1..7) that is ready to claim today, or the day just claimed today */
  activeDay: number;
  /** Number of days already completed in the current 7-day cycle (0..7) */
  completedInCycle: number;
  totalLoginDays: number;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDailyLoginStatus(saved: SavedData, todayKey: string): DailyLoginStatus {
  const lastClaim = saved.lastLoginClaimDate;
  const currentCycle = Math.max(0, Math.min(7, saved.loginStreakDay || 0));

  if (lastClaim === todayKey) {
    return {
      canClaimToday: false,
      claimedToday: true,
      activeDay: Math.max(1, currentCycle),
      completedInCycle: currentCycle,
      totalLoginDays: saved.totalLoginDays || currentCycle,
    };
  }

  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (lastClaim === yesterdayKey) {
    // Continuing streak seamlessly! After Day 7 wraps back to Day 1
    const nextDay = currentCycle >= 7 ? 1 : currentCycle + 1;
    const completedBeforeToday = currentCycle >= 7 ? 0 : currentCycle;
    return {
      canClaimToday: true,
      claimedToday: false,
      activeDay: nextDay,
      completedInCycle: completedBeforeToday,
      totalLoginDays: saved.totalLoginDays || 0,
    };
  }

  // First visit or streak reset -> fresh Day 1 reward ready
  return {
    canClaimToday: true,
    claimedToday: false,
    activeDay: 1,
    completedInCycle: 0,
    totalLoginDays: saved.totalLoginDays || 0,
  };
}

export function applyDailyLoginClaim(
  saved: SavedData,
  todayKey: string,
): { nextSaved: SavedData; claimedReward: DailyLoginRewardDay | null } {
  const status = getDailyLoginStatus(saved, todayKey);
  if (!status.canClaimToday) {
    return { nextSaved: saved, claimedReward: null };
  }

  const reward = DAILY_LOGIN_REWARDS[status.activeDay - 1] ?? DAILY_LOGIN_REWARDS[0];
  const unlockedLotusNow = saved.unlockedLoginLotus || reward.bonusSkinId === 'golden_lotus';

  const nextSaved: SavedData = {
    ...saved,
    pawCoins: saved.pawCoins + reward.coins,
    lastLoginClaimDate: todayKey,
    loginStreakDay: reward.day,
    totalLoginDays: (saved.totalLoginDays || 0) + 1,
    unlockedLoginLotus: unlockedLotusNow,
  };

  return { nextSaved, claimedReward: reward };
}
