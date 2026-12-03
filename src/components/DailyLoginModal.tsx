import React, { useState } from 'react';
import { Check, Coins, Crown, Gift, Sparkles } from 'lucide-react';
import { CAT_SKINS } from '../game/biomes';
import {
  DAILY_LOGIN_REWARDS,
  DailyLoginRewardDay,
  DailyLoginStatus,
} from '../game/dailyLogin';
import { CatSkinId } from '../game/types';
import { ModalShell } from './ModalShell';

interface DailyLoginModalProps {
  status: DailyLoginStatus;
  pawCoins: number;
  unlockedLoginLotus: boolean;
  activeSkin: CatSkinId;
  onClaimToday: () => DailyLoginRewardDay | null;
  onEquipLotusSkin: () => void;
  onOpenStudio: () => void;
  onClose: () => void;
}

export const DailyLoginModal: React.FC<DailyLoginModalProps> = ({
  status,
  pawCoins,
  unlockedLoginLotus,
  activeSkin,
  onClaimToday,
  onEquipLotusSkin,
  onOpenStudio,
  onClose,
}) => {
  const [justClaimed, setJustClaimed] = useState<DailyLoginRewardDay | null>(null);

  const handleClaim = () => {
    const claimed = onClaimToday();
    if (claimed) {
      setJustClaimed(claimed);
    }
  };

  const lotusSkin = CAT_SKINS.golden_lotus;
  const day7 = DAILY_LOGIN_REWARDS[6];
  const day7Claimed = status.completedInCycle >= 7;
  const day7Ready = status.canClaimToday && status.activeDay === 7;

  return (
    <ModalShell
      title="Daily Rewards"
      subtitle="7-day UTC calendar · Escalating Paw Coins & Day 7 Limited Skin"
      icon={<Gift className="h-5 w-5" />}
      headerRight={
        <div className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-[#FEF3C7] px-3 py-1 text-xs sm:text-sm font-bold text-[#2A2438]">
          <Coins className="h-4 w-4 shrink-0 text-amber-600" />
          <span className="font-mono-num">{pawCoins.toLocaleString()}</span>
        </div>
      }
      footer={
        <div className="flex flex-col sm:flex-row gap-2.5">
          {status.canClaimToday ? (
            <button
              type="button"
              onClick={handleClaim}
              className="lc-btn-primary inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-2.5 font-display text-base font-bold"
            >
              <Gift className="h-5 w-5 shrink-0" />
              <span>
                Claim Day {status.activeDay} (+
                {DAILY_LOGIN_REWARDS[status.activeDay - 1]?.coins ?? 40} Coins)
              </span>
            </button>
          ) : (
            <div className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#2A2438]/12 bg-[#F7F4EE] px-4 py-2 text-xs sm:text-sm font-bold text-[#5C546E]">
              <Check className="h-4 w-4 text-emerald-600 stroke-[2.8] shrink-0" />
              <span>
                Claimed today · Return tomorrow (UTC) for Day {(status.completedInCycle % 7) + 1}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenStudio}
            className="lc-btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Cat Studio</span>
          </button>
        </div>
      }
      maxWidthClass="sm:max-w-xl"
      closeLabel="Close daily rewards"
      onClose={onClose}
    >
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
        {justClaimed && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950">
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold">
                Day {justClaimed.day} Claimed · +{justClaimed.coins} Paw Coins
              </p>
              <p className="text-xs font-medium text-emerald-800">
                {justClaimed.bonusSkinId
                  ? 'Bonus unlocked: Golden Lotus Animated Skin!'
                  : 'Check back tomorrow after 00:00 UTC to keep your streak alive.'}
              </p>
            </div>
            {justClaimed.bonusSkinId && (
              <button
                type="button"
                onClick={onEquipLotusSkin}
                className="lc-btn-primary min-h-[40px] shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold"
              >
                {activeSkin === 'golden_lotus' ? 'Equipped' : 'Equip Now'}
              </button>
            )}
          </div>
        )}

        {/* Days 1–6 Clean Calendar Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {DAILY_LOGIN_REWARDS.slice(0, 6).map((item) => {
            const isClaimed = item.day <= status.completedInCycle;
            const isTodayReady = status.canClaimToday && item.day === status.activeDay;

            return (
              <div
                key={item.day}
                className={`relative flex flex-col items-center justify-between rounded-2xl border p-3 text-center transition-all ${
                  isTodayReady
                    ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_3px_0_#2A2438] ring-2 ring-[#FFE014]/70'
                    : isClaimed
                      ? 'border-emerald-200 bg-emerald-50/75'
                      : 'border-[#2A2438]/12 bg-white'
                }`}
              >
                <span
                  className={`text-xs font-bold ${
                    isTodayReady
                      ? 'text-amber-800'
                      : isClaimed
                        ? 'text-emerald-700'
                        : 'text-[#5C546E]'
                  }`}
                >
                  Day {item.day}
                </span>

                <div
                  className={`my-2 flex h-10 w-10 items-center justify-center rounded-xl border ${
                    isClaimed
                      ? 'border-emerald-600 bg-emerald-500 text-white'
                      : isTodayReady
                        ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                        : 'border-amber-200 bg-[#FEF3C7] text-amber-700'
                  }`}
                >
                  {isClaimed ? (
                    <Check className="h-5 w-5 stroke-[2.8]" />
                  ) : (
                    <Coins className="h-5 w-5" />
                  )}
                </div>

                <p className="font-mono-num text-sm sm:text-base font-bold text-[#2A2438] leading-none">
                  +{item.coins}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#5C546E] truncate max-w-full">
                  {isClaimed ? 'Claimed' : isTodayReady ? 'Claim today' : item.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Day 7 Grand Jackpot Card */}
        <div
          className={`flex items-center justify-between gap-3.5 rounded-2xl border p-4 ${
            day7Ready
              ? 'border-2 border-[#2A2438] bg-[#FEF3C7] shadow-[0_3px_0_#2A2438] ring-2 ring-[#FFE014]'
              : day7Claimed
                ? 'border-emerald-200 bg-emerald-50/80'
                : 'border-rose-200 bg-rose-50/60'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="animate-skin-shimmer flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#2A2438] shadow-sm"
              style={{ backgroundImage: lotusSkin.previewGradient }}
            >
              <div className="flex gap-1.5">
                <span className="h-2 w-1.5 rounded-sm bg-[#881337]" />
                <span className="h-2 w-1.5 rounded-sm bg-[#881337]" />
              </div>
              <span className="mt-1 h-1.5 w-2.5 rounded-sm bg-[#FDE047]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold">
                <span className="inline-flex items-center gap-1 text-amber-800">
                  <Crown className="h-3.5 w-3.5" />
                  Day 7 Grand Reward
                </span>
                <span className="font-mono-num text-[#5C546E]">· +{day7.coins} Coins</span>
              </div>
              <p className="mt-0.5 font-display text-base font-bold text-[#2A2438] truncate">
                Golden Lotus Animated Skin
              </p>
              <p className="text-xs font-medium text-[#5C546E]">
                {unlockedLoginLotus
                  ? 'Owned permanently in Cat Studio'
                  : 'Complete 7 daily check-ins to unlock free'}
              </p>
            </div>
          </div>

          {unlockedLoginLotus && (
            <button
              type="button"
              onClick={onEquipLotusSkin}
              className={`min-h-[42px] shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                activeSkin === 'golden_lotus'
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                  : 'border-[#2A2438] bg-white text-[#2A2438] hover:bg-[#FFFBEB]'
              }`}
            >
              {activeSkin === 'golden_lotus' ? 'Equipped' : 'Equip'}
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
