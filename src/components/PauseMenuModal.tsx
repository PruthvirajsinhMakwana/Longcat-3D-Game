import React from 'react';
import {
  Gift,
  Grid3X3,
  HelpCircle,
  Home,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { LevelDef } from '../game/types';
import { ModalShell } from './ModalShell';

interface PauseMenuModalProps {
  levelDef: LevelDef;
  movesCount: number;
  filledCount: number;
  totalTiles: number;
  dailyLoginCanClaim: boolean;
  onResume: () => void;
  onRestart: () => void;
  onOpenLevels: () => void;
  onOpenStudio: () => void;
  onOpenSettings: () => void;
  onOpenRewards: () => void;
  onOpenLeaderboard: () => void;
  onOpenTutorial: () => void;
  onReturnHome: () => void;
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  levelDef,
  movesCount,
  filledCount,
  totalTiles,
  dailyLoginCanClaim,
  onResume,
  onRestart,
  onOpenLevels,
  onOpenStudio,
  onOpenSettings,
  onOpenRewards,
  onOpenLeaderboard,
  onOpenTutorial,
  onReturnHome,
}) => {
  const levelHeading = levelDef.isDaily
    ? levelDef.name
    : levelDef.isProcedural
      ? levelDef.name
      : `Level ${levelDef.id} · ${levelDef.name}`;

  const fillPct = Math.round((filledCount / Math.max(1, totalTiles)) * 100);

  return (
    <ModalShell
      title="Game Paused"
      subtitle={
        <span className="font-mono-num">
          {levelHeading} · {fillPct}% filled · {movesCount} move{movesCount === 1 ? '' : 's'}
        </span>
      }
      icon={<Pause className="h-5 w-5 fill-current" />}
      maxWidthClass="sm:max-w-md"
      closeLabel="Resume game"
      onClose={onResume}
    >
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5 space-y-3">
        {/* Primary CTA: Resume */}
        <button
          type="button"
          onClick={onResume}
          className="lc-btn-primary flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3 font-display text-base sm:text-lg font-bold"
        >
          <Play className="h-5 w-5 fill-current shrink-0" />
          <span>Resume Game</span>
        </button>

        {/* Quick 2-col Primary Navigation Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-sm font-bold text-rose-900 transition-colors hover:bg-rose-100/80 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Restart Level</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#2A2438]/14 bg-white px-3.5 py-2.5 text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] active:scale-[0.98]"
          >
            <Grid3X3 className="h-4 w-4 shrink-0 text-sky-600" />
            <span>Select Levels</span>
          </button>
        </div>

        {/* Organized Menu List */}
        <div className="divide-y divide-[#2A2438]/8 overflow-hidden rounded-2xl border border-[#2A2438]/12 bg-white">
          <button
            type="button"
            onClick={onOpenStudio}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFFBF2]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-bold text-[#2A2438]">Cat Studio</span>
            </span>
            <span className="text-xs font-medium text-[#5C546E]">Faces, Skins &amp; Boards</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFFBF2]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-bold text-[#2A2438]">Settings</span>
            </span>
            <span className="text-xs font-medium text-[#5C546E]">Controls, Audio &amp; View</span>
          </button>

          <button
            type="button"
            onClick={onOpenRewards}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFFBF2]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Gift className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-bold text-[#2A2438]">Daily Rewards</span>
            </span>
            <span
              className={`text-xs font-bold ${
                dailyLoginCanClaim ? 'text-rose-600' : 'font-medium text-[#5C546E]'
              }`}
            >
              {dailyLoginCanClaim ? 'Ready to claim' : '7-day calendar'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFFBF2]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Trophy className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-bold text-[#2A2438]">Leaderboard</span>
            </span>
            <span className="text-xs font-medium text-[#5C546E]">India &amp; State Ranks</span>
          </button>

          <button
            type="button"
            onClick={onOpenTutorial}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFFBF2]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <HelpCircle className="h-4.5 w-4.5" />
              </span>
              <span className="text-sm font-bold text-[#2A2438]">How to Play</span>
            </span>
            <span className="text-xs font-medium text-[#5C546E]">Interactive guide</span>
          </button>
        </div>

        {/* Return Home */}
        <button
          type="button"
          onClick={onReturnHome}
          className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#2A2438]/12 bg-[#F7F4EE] px-4 py-2.5 text-sm font-bold text-[#2A2438]/85 transition-colors hover:bg-[#EFEAE0]"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Return to Home</span>
        </button>
      </div>
    </ModalShell>
  );
};
