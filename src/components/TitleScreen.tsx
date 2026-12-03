import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CloudSun,
  Coins,
  Crown,
  Flame,
  Gift,
  Grid3X3,
  HelpCircle,
  Infinity as InfinityIcon,
  Music,
  Play,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BIOME_ORDER, BIOMES } from '../game/biomes';
import { ViewportInsets } from '../game/scene/LongcatScene';
import { VoxelThemeOverridePalette } from '../game/themes';
import { BiomeId } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  palette: VoxelThemeOverridePalette;
  activeBiomeId: BiomeId;
  biomeLabel: string;
  atmosphereLabel: string;
  completedCount: number;
  totalLevels: number;
  totalStars: number;
  pawCoins: number;
  resumeLevelId: number;
  dailyPuzzleNumber: number;
  dailyCompletedToday: boolean;
  dailyStreak: number;
  dailyLoginCanClaim: boolean;
  dailyLoginDay: number;
  unlockedFacesCount: number;
  totalFacesCount: number;
  unlockedRankChampion: boolean;
  bestIndiaRank: number | null;
  bestStateRank: number | null;
  playerState: string;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  weatherEnabled: boolean;
  onSelectHomeBiome: (biomeId: BiomeId) => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleWeather: () => void;
  onStartPlay: () => void;
  onStartDaily: () => void;
  onOpenDailyLogin: () => void;
  onOpenLevels: () => void;
  onOpenStudio: () => void;
  onOpenLeaderboard: () => void;
  onOpenDemo: () => void;
  onStartEndless: () => void;
  onInsetsChange: (insets: ViewportInsets) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  activeBiomeId,
  biomeLabel,
  atmosphereLabel,
  completedCount,
  totalLevels,
  totalStars,
  pawCoins,
  resumeLevelId,
  dailyPuzzleNumber,
  dailyCompletedToday,
  dailyStreak,
  dailyLoginCanClaim,
  dailyLoginDay,
  unlockedRankChampion,
  bestIndiaRank,
  bestStateRank,
  playerState,
  musicEnabled,
  sfxEnabled,
  weatherEnabled,
  onSelectHomeBiome,
  onToggleMusic,
  onToggleSfx,
  onToggleWeather,
  onStartPlay,
  onStartDaily,
  onOpenDailyLogin,
  onOpenLevels,
  onOpenStudio,
  onOpenLeaderboard,
  onOpenDemo,
  onStartEndless,
  onInsetsChange,
}) => {
  const topBarRef = useRef<HTMLElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const skyMenuRef = useRef<HTMLDivElement | null>(null);
  const [skyMenuOpen, setSkyMenuOpen] = useState(false);

  useEffect(() => {
    if (!skyMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (skyMenuRef.current && !skyMenuRef.current.contains(e.target as Node)) {
        setSkyMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSkyMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [skyMenuOpen]);

  // Measure actual header & action-deck height so the 3D cat diorama frames cleanly in the open window
  useEffect(() => {
    const report = () => {
      const topRect = topBarRef.current?.getBoundingClientRect();
      const deckRect = deckRef.current?.getBoundingClientRect();
      const isShortLandscape = window.innerHeight <= 500 && window.innerWidth > window.innerHeight;

      if (isShortLandscape && deckRect) {
        onInsetsChange({
          top: (topRect?.bottom ?? 56) + 8,
          bottom: 16,
          left: 16,
          right: Math.min(window.innerWidth * 0.56, deckRect.width + 28),
        });
      } else {
        onInsetsChange({
          top: (topRect?.bottom ?? 64) + 10,
          bottom: deckRect ? Math.max(0, window.innerHeight - deckRect.top) + 12 : 290,
          left: 16,
          right: 16,
        });
      }
    };

    report();
    const ro = new ResizeObserver(report);
    if (topBarRef.current) ro.observe(topBarRef.current);
    if (deckRef.current) ro.observe(deckRef.current);
    window.addEventListener('resize', report);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', report);
    };
  }, [onInsetsChange]);

  const rankLabel =
    bestIndiaRank !== null && bestIndiaRank <= 3
      ? `India #${bestIndiaRank}`
      : bestStateRank === 1
        ? `${playerState || 'State'} #1`
        : bestStateRank !== null && bestStateRank <= 10
          ? `#${bestStateRank} ${playerState || 'State'}`
          : null;

  return (
    <div className="safe-viewport-pad pointer-events-none fixed inset-0 z-20 flex h-[100dvh] flex-col justify-between">
      {/* Soft atmospheric scrims keep text effortlessly legible across all 5 bright & twilight biomes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-[#1A1626]/24 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[54dvh] bg-gradient-to-t from-[#1A1626]/38 via-[#1A1626]/14 to-transparent short-landscape:h-full short-landscape:bg-gradient-to-l short-landscape:from-[#1A1626]/34 short-landscape:via-transparent"
      />

      {/* TOP BAR: Compact Unified Progress Readout + Minimal Audio & Sky Controls */}
      <header ref={topBarRef} className="flex items-center justify-between gap-1.5 min-[380px]:gap-2">
        {/* Left: Single Unified Progress & Wallet Capsule (no duplicated pills) */}
        <div className="pointer-events-auto lc-surface flex min-h-[42px] min-[380px]:min-h-[44px] min-w-0 items-center divide-x divide-[#2A2438]/12 rounded-2xl px-1 py-0.5 min-[380px]:px-1.5 min-[380px]:py-1">
          <button
            type="button"
            onClick={onOpenStudio}
            title="Paw Coins — Open Cat Studio"
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 min-[380px]:gap-1.5 rounded-xl px-2 min-[380px]:px-2.5 text-xs sm:text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#FEF3C7]/70 shrink-0"
          >
            <Coins className="h-3.5 w-3.5 min-[380px]:h-4 min-[380px]:w-4 shrink-0 text-amber-600 stroke-[2.2]" />
            <span className="font-mono-num whitespace-nowrap">{pawCoins.toLocaleString()}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            title="Campaign Stars & Progress"
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 min-[380px]:gap-1.5 rounded-xl px-2 min-[380px]:px-2.5 text-xs sm:text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] shrink-0"
          >
            <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-600" />
            <span className="font-mono-num whitespace-nowrap">{totalStars}</span>
            <span aria-hidden="true" className="hidden min-[400px]:inline text-[#2A2438]/30">
              ·
            </span>
            <span className="hidden min-[400px]:inline font-mono-num text-xs text-[#5C546E] whitespace-nowrap">
              {completedCount}/{totalLevels}
            </span>
          </button>

          {dailyStreak > 0 && (
            <button
              type="button"
              onClick={onStartDaily}
              title={`Daily Streak: ${dailyStreak} days`}
              className="hidden sm:inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-amber-800 transition-colors hover:bg-[#FFF8EB] shrink-0"
            >
              <Flame className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-600" />
              <span className="font-mono-num whitespace-nowrap">{dailyStreak}d</span>
            </button>
          )}

          {rankLabel && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="hidden md:inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-50 shrink-0"
            >
              <Crown className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span className="whitespace-nowrap">{rankLabel}</span>
            </button>
          )}
        </div>

        {/* Right: Sky Switcher + Music + SFX (clean touch targets scaled for 320px+) */}
        <div ref={skyMenuRef} className="pointer-events-auto relative flex items-center gap-1 min-[380px]:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSkyMenuOpen((v) => !v)}
            aria-expanded={skyMenuOpen}
            aria-label={`Change 3D backdrop sky (${biomeLabel})`}
            title={`3D Backdrop: ${biomeLabel}`}
            className={`lc-surface flex h-10 min-[380px]:h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-2.5 sm:px-3 text-xs font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${
              skyMenuOpen ? 'ring-2 ring-[#FFE014]' : ''
            }`}
          >
            <span
              className="h-4 w-4 rounded-full border border-[#2A2438]/40 shrink-0"
              style={{
                background: `linear-gradient(135deg, ${BIOMES[activeBiomeId].groundHex} 55%, ${BIOMES[activeBiomeId].pitFloorHex} 55%)`,
              }}
            />
            <span className="hidden sm:inline whitespace-nowrap">{biomeLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
            aria-pressed={musicEnabled}
            title={musicEnabled ? 'Music On' : 'Music Off'}
            className={`flex h-10 w-10 min-[380px]:h-11 min-[380px]:w-11 cursor-pointer items-center justify-center rounded-2xl border transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${
              musicEnabled
                ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
                : 'lc-surface text-[#5C546E]'
            }`}
          >
            <Music className="h-4 w-4 min-[380px]:h-4.5 min-[380px]:w-4.5 shrink-0 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-pressed={sfxEnabled}
            title={sfxEnabled ? 'Sound Effects On' : 'Sound Effects Off'}
            className="lc-surface flex h-10 w-10 min-[380px]:h-11 min-[380px]:w-11 cursor-pointer items-center justify-center rounded-2xl text-[#2A2438] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          >
            {sfxEnabled ? (
              <Volume2 className="h-4 w-4 min-[380px]:h-4.5 min-[380px]:w-4.5 shrink-0 stroke-[2.2]" />
            ) : (
              <VolumeX className="h-4 w-4 min-[380px]:h-4.5 min-[380px]:w-4.5 shrink-0 stroke-[2.2] opacity-50" />
            )}
          </button>

          {/* Compact Live 3D Sky & Weather Popover */}
          {skyMenuOpen && (
            <div className="animate-sheet-up lc-surface absolute top-13 right-0 z-30 w-56 rounded-2xl p-3 text-left">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#2A2438]">3D Environment</span>
                <span className="text-[11px] font-medium text-[#5C546E]">{biomeLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-1.5">
                {BIOME_ORDER.map((bId) => {
                  const b = BIOMES[bId];
                  const active = activeBiomeId === bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      onClick={() => onSelectHomeBiome(bId)}
                      aria-label={`Preview ${b.label}`}
                      title={b.label}
                      className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                        active
                          ? 'scale-110 border-[#2A2438] ring-2 ring-[#FFE014] ring-offset-1'
                          : 'border-[#2A2438]/25 opacity-85 hover:scale-105 hover:opacity-100'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${b.groundHex} 55%, ${b.pitFloorHex} 55%)`,
                      }}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onToggleWeather}
                className={`mt-2.5 flex min-h-[38px] w-full cursor-pointer items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  weatherEnabled
                    ? 'border-[#2A2438]/25 bg-[#FFF8EB] text-[#2A2438]'
                    : 'border-[#2A2438]/12 bg-[#F7F4EE] text-[#5C546E]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <CloudSun className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{weatherEnabled ? atmosphereLabel : 'Clear Sky'}</span>
                </span>
                <span className="text-[11px] opacity-70">{weatherEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* HERO BRANDING & ORGANIZED ACTION DECK (Adapts cleanly to short mobile landscape too!) */}
      <div
        ref={deckRef}
        className="mx-auto flex w-full max-w-md sm:max-w-lg flex-col items-center text-center short-landscape:mr-0 short-landscape:ml-auto short-landscape:max-w-[336px] short-landscape:my-auto"
      >
        {/* 1. Branding & Short Subtitle */}
        <div className="animate-gentle-float mb-1 w-full max-w-[206px] min-[380px]:max-w-[252px] sm:max-w-[336px] short-landscape:max-w-[200px]">
          <svg
            viewBox="0 0 440 132"
            className="h-auto w-full drop-shadow-[0_6px_12px_rgba(26,22,38,0.22)]"
            role="img"
            aria-label="Longcat 3D"
          >
            <rect x="24" y="31" width="388" height="70" rx="18" fill="#2A2438" />
            <path
              d="M12 60 C12 46, 28 46, 30 54 L30 72 C22 74, 12 70, 12 60 Z"
              fill="#F29F05"
              stroke="#2A2438"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <rect
              x="24"
              y="24"
              width="384"
              height="68"
              rx="17"
              fill="#FFE014"
              stroke="#2A2438"
              strokeWidth="5.5"
            />
            <rect x="38" y="31" width="292" height="8" rx="4" fill="#FFF57B" />
            {[46, 78, 110, 142, 174, 206, 238, 270, 302].map((tx) => (
              <rect key={tx} x={tx} y="78" width="18" height="8" rx="2.5" fill="#F29F05" />
            ))}
            <rect
              x="78"
              y="86"
              width="22"
              height="11"
              rx="5"
              fill="#FFFFFF"
              stroke="#2A2438"
              strokeWidth="4"
            />
            <rect
              x="278"
              y="86"
              width="22"
              height="11"
              rx="5"
              fill="#FFFFFF"
              stroke="#2A2438"
              strokeWidth="4"
            />
            <g transform="translate(334, 12)">
              <rect
                x="0"
                y="10"
                width="74"
                height="72"
                rx="11"
                fill="#FFE014"
                stroke="#2A2438"
                strokeWidth="5"
              />
              <rect x="8" y="15" width="58" height="5" rx="2.5" fill="#FFF57B" />
              <rect x="11" y="20" width="17" height="17" rx="3" fill="#F4A200" />
              <rect x="46" y="20" width="17" height="17" rx="3" fill="#F4A200" />
              <rect x="3" y="48" width="68" height="31" rx="7" fill="#FFFFFF" />
              <rect x="28" y="44" width="18" height="11" fill="#FFE014" />
              <rect x="15" y="48" width="10" height="18" rx="2.5" fill="#23202B" />
              <rect x="49" y="48" width="10" height="18" rx="2.5" fill="#23202B" />
              <rect x="16.5" y="50" width="3.5" height="3.5" rx="1" fill="#FFFFFF" />
              <rect x="50.5" y="50" width="3.5" height="3.5" rx="1" fill="#FFFFFF" />
              <rect x="6" y="64" width="8" height="5" rx="2" fill="#FFB6C8" />
              <rect x="60" y="64" width="8" height="5" rx="2" fill="#FFB6C8" />
              <rect x="30" y="55" width="14" height="8" rx="2.5" fill="#FF8AB8" />
              <rect x="-5" y="57" width="7" height="3" rx="1.5" fill="#2A2438" />
              <rect x="-5" y="65" width="7" height="3" rx="1.5" fill="#2A2438" />
              <rect x="72" y="57" width="7" height="3" rx="1.5" fill="#2A2438" />
              <rect x="72" y="65" width="7" height="3" rx="1.5" fill="#2A2438" />
            </g>
            <text
              x="180"
              y="71"
              textAnchor="middle"
              fill="#2A2438"
              fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="45"
              letterSpacing="1.6"
            >
              LONGCAT
            </text>
            <g transform="translate(26, 6)">
              <rect
                x="0"
                y="0"
                width="44"
                height="24"
                rx="7"
                fill="#FFFFFF"
                stroke="#2A2438"
                strokeWidth="3.5"
              />
              <text
                x="22"
                y="16.5"
                textAnchor="middle"
                fill="#2A2438"
                fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="13"
              >
                3D
              </text>
            </g>
          </svg>
        </div>

        <p className="mb-2 sm:mb-3 text-xs sm:text-sm font-semibold text-white drop-shadow-[0_1px_4px_rgba(26,22,38,0.65)] short-landscape:hidden">
          Stretch across every voxel tile without trapping yourself
        </p>

        {/* Action Surface */}
        <div className="pointer-events-auto flex w-full flex-col gap-2 sm:gap-2.5">
          {/* 2. Prominent Primary CTA + 3. Secondary Daily Challenge */}
          <div className="grid grid-cols-[1.28fr_1fr] gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onStartPlay}
              className="lc-btn-primary inline-flex min-h-[48px] sm:min-h-[54px] cursor-pointer items-center justify-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-6 py-2 sm:py-2.5 font-display text-sm min-[380px]:text-base sm:text-xl font-bold whitespace-nowrap"
            >
              <Play className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 fill-current" />
              <span>{completedCount > 0 ? `Continue Lv ${resumeLevelId}` : 'Play Level 1'}</span>
            </button>

            <button
              type="button"
              onClick={onStartDaily}
              className={`lc-btn-secondary inline-flex min-h-[48px] sm:min-h-[54px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 font-display text-xs min-[380px]:text-sm sm:text-base font-bold whitespace-nowrap ${
                dailyCompletedToday ? '!bg-[#ECFDF5] !text-emerald-950' : ''
              }`}
            >
              {dailyCompletedToday ? (
                <Check className="h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0 text-emerald-600 stroke-[2.8]" />
              ) : (
                <Calendar className="h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0 text-amber-600" />
              )}
              <span>Daily #{dailyPuzzleNumber}</span>
            </button>
          </div>

          {/* 4. Organized Navigation Dock: Levels · Studio · Rewards · Ranks */}
          <nav
            aria-label="Main game sections"
            className="lc-surface grid grid-cols-4 gap-1 sm:gap-1.5 rounded-2xl p-1 sm:p-1.5"
          >
            <button
              type="button"
              onClick={onOpenLevels}
              className="flex min-h-[52px] sm:min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 sm:px-1.5 sm:py-2 text-[#2A2438] transition-colors hover:bg-[#FFF8EB] active:scale-[0.97]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                <Grid3X3 className="h-4 w-4 stroke-[2.2]" />
              </span>
              <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">Levels</span>
            </button>

            <button
              type="button"
              onClick={onOpenStudio}
              className="flex min-h-[52px] sm:min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 sm:px-1.5 sm:py-2 text-[#2A2438] transition-colors hover:bg-[#FFF8EB] active:scale-[0.97]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                <Sparkles className="h-4 w-4 stroke-[2.2]" />
              </span>
              <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">Studio</span>
            </button>

            <button
              type="button"
              onClick={onOpenDailyLogin}
              aria-label={
                dailyLoginCanClaim
                  ? `Daily Rewards — Day ${dailyLoginDay} ready to claim`
                  : `Daily Rewards — Day ${dailyLoginDay} of 7`
              }
              className={`relative flex min-h-[52px] sm:min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 sm:px-1.5 sm:py-2 text-[#2A2438] transition-colors active:scale-[0.97] ${
                dailyLoginCanClaim ? 'bg-[#FFFBEB] ring-2 ring-[#FFE014]' : 'hover:bg-[#FFF8EB]'
              }`}
            >
              {dailyLoginCanClaim && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1.5 sm:top-1.5 sm:right-2 h-2.5 w-2.5 rounded-full border border-white bg-rose-500"
                />
              )}
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                  dailyLoginCanClaim
                    ? 'bg-[#FFE014] text-[#2A2438]'
                    : 'bg-rose-100 text-rose-600'
                }`}
              >
                <Gift className="h-4 w-4 stroke-[2.2]" />
              </span>
              <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">
                {dailyLoginCanClaim ? 'Claim!' : 'Rewards'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="relative flex min-h-[52px] sm:min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 sm:px-1.5 sm:py-2 text-[#2A2438] transition-colors hover:bg-[#FFF8EB] active:scale-[0.97]"
            >
              {unlockedRankChampion && (
                <Crown
                  aria-hidden="true"
                  className="absolute top-1 right-1.5 sm:top-1.5 sm:right-2 h-3.5 w-3.5 fill-[#FFE014] text-[#2A2438]"
                />
              )}
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Trophy className="h-4 w-4 stroke-[2.2]" />
              </span>
              <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">Ranks</span>
            </button>
          </nav>

          {/* 5. Secondary Modes & Help */}
          <div className="flex items-center justify-center">
            <div className="lc-surface inline-flex max-w-full flex-wrap items-center justify-center gap-x-0.5 gap-y-0.5 rounded-xl px-1.5 py-0.5">
              <button
                type="button"
                onClick={onStartEndless}
                className="inline-flex min-h-[38px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] whitespace-nowrap"
              >
                <InfinityIcon className="h-3.5 w-3.5 text-violet-700 shrink-0" />
                <span>Endless</span>
              </button>

              <span aria-hidden="true" className="text-xs text-[#2A2438]/25">
                ·
              </span>

              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex min-h-[38px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] whitespace-nowrap"
              >
                <HelpCircle className="h-3.5 w-3.5 text-sky-700 shrink-0" />
                <span>How to Play</span>
              </button>

              <PWAInstallButton variant="pill" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
