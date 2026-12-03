import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Coins,
  Crown,
  Grid3X3,
  RotateCcw,
  Share2,
  Smile,
  Star,
  Trophy,
} from 'lucide-react';
import { CatSkinPalette } from '../game/biomes';
import { CatFaceDef } from '../game/cosmetics';
import { formatDateKeyLabel } from '../game/engine';
import { VoxelThemeDef } from '../game/themes';
import { CatFaceId, CatSkinId, LevelDef, VoxelThemeId } from '../game/types';

interface VictoryModalProps {
  levelDef: LevelDef;
  movesCount: number;
  totalTiles: number;
  starsEarned: number;
  coinsEarned: number;
  pawCoinsTotal: number;
  dailyStreak: number;
  hasNextCampaignLevel: boolean;
  newlyUnlockedThemes: VoxelThemeDef[];
  newlyUnlockedFaces: CatFaceDef[];
  newlyUnlockedSkins: CatSkinPalette[];
  activeTheme: VoxelThemeId;
  activeCatFace: CatFaceId;
  activeSkin: CatSkinId;
  onEquipTheme: (themeId: VoxelThemeId) => void;
  onEquipFace: (faceId: CatFaceId) => void;
  onEquipSkin: (skinId: CatSkinId) => void;
  onNext: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
  onOpenLeaderboard: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  levelDef,
  movesCount,
  totalTiles,
  starsEarned,
  coinsEarned,
  pawCoinsTotal,
  dailyStreak,
  hasNextCampaignLevel,
  newlyUnlockedThemes,
  newlyUnlockedFaces,
  newlyUnlockedSkins,
  activeTheme,
  activeCatFace,
  activeSkin,
  onEquipTheme,
  onEquipFace,
  onEquipSkin,
  onNext,
  onReplay,
  onOpenLevels,
  onOpenLeaderboard,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyShare = () => {
    const starsStr = '★'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);
    const datePart = levelDef.dailyDateKey ? ` (${levelDef.dailyDateKey})` : '';
    const parPart = levelDef.parMoves ? `/${levelDef.parMoves} par` : '';
    const streakPart = dailyStreak > 0 ? ` · ${dailyStreak}-day streak` : '';
    const text = `Longcat 3D · ${levelDef.name}${datePart}\n${starsStr} · ${movesCount} moves${parPart} · ${totalTiles}/${totalTiles} tiles filled${streakPart}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {});
    }
  };

  const isBossMilestone = levelDef.id === 50 || levelDef.id === 75 || levelDef.id === 100;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 sm:bottom-6 z-30 flex justify-center p-0 sm:px-5">
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Level complete"
        className="animate-sheet-up pointer-events-auto flex max-h-[82dvh] w-full sm:max-w-lg flex-col items-center overflow-y-auto scroll-touch-y rounded-t-[28px] sm:rounded-[24px] border-t-2 sm:border-2 border-[#2A2438] bg-[#FFFDF9] px-5 pt-3 pb-[max(1.15rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5 text-center text-[#2A2438] shadow-[0_-12px_36px_rgba(26,22,38,0.22)] sm:shadow-[0_12px_32px_rgba(26,22,38,0.24),0_4px_0_#2A2438]"
      >
        {/* Mobile Grab Handle */}
        <div className="mb-2.5 flex justify-center sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#2A2438]/18" />
        </div>

        {/* Animated Stars */}
        <div className="mb-2 flex items-center gap-2.5">
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              style={{ animationDelay: `${idx * 90}ms` }}
              className={`h-8 w-8 shrink-0 ${
                idx <= starsEarned
                  ? 'animate-star-pop fill-[#FFE014] text-[#2A2438] stroke-[2]'
                  : 'text-[#2A2438]/16'
              }`}
            />
          ))}
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight text-balance">
          {levelDef.id === 100
            ? 'Level 100 Grandmaster!'
            : levelDef.id === 75
              ? 'Level 75 Gauntlet Cleared!'
              : levelDef.id === 50
                ? 'Level 50 Iron Paw Cleared!'
                : levelDef.isDaily
                  ? `${levelDef.name} Cleared!`
                  : levelDef.isProcedural
                    ? 'Endless Puzzle Cleared!'
                    : `Level ${levelDef.id} Complete!`}
        </h2>

        <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] font-mono-num">
          {levelDef.isDaily && levelDef.dailyDateKey
            ? `${formatDateKeyLabel(levelDef.dailyDateKey)} · `
            : ''}
          {totalTiles}/{totalTiles} tiles · {movesCount} move{movesCount === 1 ? '' : 's'}
          {levelDef.parMoves ? ` · par ${levelDef.parMoves}` : ''}
          {levelDef.isDaily && dailyStreak > 0 ? ` · ${dailyStreak}d streak` : ''}
        </p>

        {/* Paw Coins Reward Summary */}
        {coinsEarned > 0 && (
          <div className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-amber-300/80 bg-[#FEF3C7] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#2A2438]">
            <Coins className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="font-mono-num">+{coinsEarned} Paw Coins</span>
            <span aria-hidden="true" className="text-[#2A2438]/30">
              ·
            </span>
            <span className="font-mono-num text-xs text-[#5C546E]">
              {pawCoinsTotal.toLocaleString()} balance
            </span>
          </div>
        )}

        {/* Newly Unlocked Cosmetics */}
        {(newlyUnlockedSkins.length > 0 ||
          newlyUnlockedFaces.length > 0 ||
          newlyUnlockedThemes.length > 0) && (
          <div className="mt-3.5 w-full space-y-2">
            {newlyUnlockedSkins.map((sk) => {
              const equipped = activeSkin === sk.id;
              return (
                <div
                  key={sk.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-violet-200 bg-violet-50/80 px-3.5 py-2.5 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2A2438]/20 bg-[#FFE014]">
                      <Crown className="h-4 w-4 text-[#2A2438]" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-violet-700">
                        {sk.isLevel100Special ? 'Level 100 Skin Unlocked' : 'Cat Skin Unlocked'}
                      </p>
                      <p className="font-display text-sm font-bold truncate">{sk.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipSkin(sk.id)}
                    className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      equipped
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                        : 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                </div>
              );
            })}

            {newlyUnlockedFaces.map((face) => {
              const equipped = activeCatFace === face.id;
              return (
                <div
                  key={face.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2A2438]/20"
                      style={{ backgroundColor: face.accentHex }}
                    >
                      <Smile className="h-4 w-4 text-white drop-shadow" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-amber-800">Cat Face Unlocked</p>
                      <p className="font-display text-sm font-bold truncate">{face.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipFace(face.id)}
                    className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      equipped
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                        : 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                </div>
              );
            })}

            {newlyUnlockedThemes.map((theme) => {
              const equipped = activeTheme === theme.id;
              return (
                <div
                  key={theme.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2A2438]/20"
                      style={{ backgroundColor: theme.previewSwatches.ground }}
                    >
                      <Award className="h-4 w-4 shrink-0 text-white drop-shadow" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-800">Board Theme Unlocked</p>
                      <p className="font-display text-sm font-bold truncate">{theme.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEquipTheme(theme.id)}
                    className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      equipped
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                        : 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Prominent Primary CTA + Clean Secondary Actions */}
        <div className="mt-4 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onNext}
            className="lc-btn-primary inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-base sm:text-lg font-bold whitespace-nowrap"
          >
            <span>
              {levelDef.isDaily
                ? 'Play Endless Mode'
                : levelDef.isProcedural
                  ? 'Next Endless Puzzle'
                  : hasNextCampaignLevel
                    ? `Next Level (${levelDef.id + 1})`
                    : 'Play Endless Mode'}
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 stroke-[2.5]" />
          </button>

          <div className="flex w-full items-center gap-2">
            {(levelDef.isDaily || isBossMilestone) && (
              <button
                type="button"
                onClick={levelDef.isDaily ? handleCopyShare : onOpenLeaderboard}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-emerald-950 transition-colors hover:bg-emerald-100 whitespace-nowrap"
              >
                {levelDef.isDaily ? (
                  copied ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <Share2 className="h-4 w-4 shrink-0" />
                  )
                ) : (
                  <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
                )}
                <span>{levelDef.isDaily ? (copied ? 'Copied!' : 'Share') : 'Ranks'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Retry</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevels}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#FFF8EB] whitespace-nowrap"
            >
              <Grid3X3 className="h-4 w-4 shrink-0" />
              <span>Levels</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
