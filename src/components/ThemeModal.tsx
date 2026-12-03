import React, { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Gift,
  Lock,
  Palette,
  Smile,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { CAT_SKINS, SKIN_ORDER } from '../game/biomes';
import {
  CAT_FACE_ORDER,
  CAT_FACES,
  CosmeticUnlockContext,
  getCatFaceUnlockStatus,
  getSkinUnlockStatus,
} from '../game/cosmetics';
import {
  getThemeUnlockStatus,
  PlayerProgressStats,
  THEME_ORDER,
  VOXEL_THEMES,
} from '../game/themes';
import { CatFaceId, CatSkinId, VoxelThemeId } from '../game/types';
import { ModalShell } from './ModalShell';

export type StudioTab = 'faces' | 'skins' | 'boards';
type StudioFilter = 'all' | 'owned' | 'limited' | 'reward' | 'premium';

interface ThemeModalProps {
  initialTab?: StudioTab;
  activeTheme: VoxelThemeId;
  activeSkin: CatSkinId;
  activeCatFace: CatFaceId;
  pawCoins: number;
  cosmeticCtx: CosmeticUnlockContext;
  stats: PlayerProgressStats;
  onSelectTheme: (themeId: VoxelThemeId) => void;
  onSelectSkin: (skinId: CatSkinId) => void;
  onSelectCatFace: (faceId: CatFaceId) => void;
  onPurchaseSkin: (skinId: CatSkinId) => void;
  onPurchaseFace: (faceId: CatFaceId) => void;
  onOpenLeaderboard?: () => void;
  onOpenDailyLogin?: () => void;
  onClose: () => void;
}

const CatFacePreviewSvg: React.FC<{ faceId: CatFaceId; skinHex: string }> = ({
  faceId,
  skinHex,
}) => (
  <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
    <rect x="0" y="0" width="64" height="64" fill="#FFF8EB" />
    {faceId === 'sovereign_halo' && (
      <ellipse
        cx="32"
        cy="10"
        rx="16"
        ry="4.5"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="3.5"
      />
    )}
    {faceId === 'champion_laurel' && (
      <g>
        <path
          d="M9 36 C4 26, 8 13, 21 8"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M55 36 C60 26, 56 13, 43 8"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <polygon
          points="32,3 35.5,9.5 42,10.5 37,15 38.2,21.5 32,18.2 25.8,21.5 27,15 22,10.5 28.5,9.5"
          fill="#10B981"
          stroke="#2A2438"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </g>
    )}
    {faceId === 'angel_wings' && (
      <g>
        <path
          d="M11 30 L2 22 L4 34 L11 39 Z"
          fill="#FFFFFF"
          stroke="#2A2438"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M53 30 L62 22 L60 34 L53 39 Z"
          fill="#FFFFFF"
          stroke="#2A2438"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="6" y="29" width="5" height="4" rx="1" fill="#FDE047" />
        <rect x="53" y="29" width="5" height="4" rx="1" fill="#FDE047" />
      </g>
    )}
    {faceId === 'flame_crest' && (
      <g>
        <path
          d="M21 17 L24 7 L29 13 L32 3 L35 13 L40 7 L43 17 Z"
          fill="#F97316"
          stroke="#2A2438"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M27 16 L32 7 L37 16 Z" fill="#FEF08A" />
      </g>
    )}
    <rect x="10" y="14" width="44" height="42" rx="7" fill={skinHex} stroke="#2A2438" strokeWidth="3" />
    <rect x="15" y="18" width="10" height="10" rx="2" fill="#E69500" />
    <rect x="39" y="18" width="10" height="10" rx="2" fill="#E69500" />
    <rect x="12" y="36" width="40" height="18" rx="4" fill="#FFFFFF" />
    <rect x="26" y="33" width="12" height="7" fill={skinHex} />
    <rect x="18" y="36" width="6" height="10" rx="1.5" fill="#23202B" />
    <rect x="40" y="36" width="6" height="10" rx="1.5" fill="#23202B" />
    <rect x="28" y="40" width="8" height="4.5" rx="1.5" fill="#FF8AB8" />

    {faceId === 'shades' && (
      <g>
        <rect x="13" y="35" width="17" height="11" rx="2.5" fill="#0F172A" stroke="#2A2438" strokeWidth="1.5" />
        <rect x="34" y="35" width="17" height="11" rx="2.5" fill="#0F172A" stroke="#2A2438" strokeWidth="1.5" />
        <rect x="30" y="38" width="4" height="3" fill="#2A2438" />
        <rect x="16" y="37" width="4" height="6" rx="1" fill="#38BDF8" opacity="0.8" />
        <rect x="37" y="37" width="4" height="6" rx="1" fill="#38BDF8" opacity="0.8" />
      </g>
    )}
    {faceId === 'blush_bow' && (
      <g>
        <rect x="36" y="11" width="10" height="8" rx="2" fill="#EC4899" stroke="#2A2438" strokeWidth="1.5" />
        <rect x="48" y="13" width="9" height="8" rx="2" fill="#EC4899" stroke="#2A2438" strokeWidth="1.5" />
        <rect x="44" y="13" width="6" height="6" rx="2" fill="#FBCFE8" stroke="#2A2438" strokeWidth="1.5" />
      </g>
    )}
    {faceId === 'starry' && (
      <g fill="#FEF08A">
        <rect x="17" y="39" width="8" height="3" rx="1" />
        <rect x="19.5" y="36.5" width="3" height="8" rx="1" />
        <rect x="39" y="39" width="8" height="3" rx="1" />
        <rect x="41.5" y="36.5" width="3" height="8" rx="1" />
      </g>
    )}
    {faceId === 'ninja' && (
      <g>
        <rect x="9" y="25" width="46" height="7" rx="1.5" fill="#DC2626" stroke="#2A2438" strokeWidth="1.5" />
        <rect x="22" y="24" width="20" height="9" rx="2" fill="#CBD5E1" stroke="#2A2438" strokeWidth="1.5" />
      </g>
    )}
    {faceId === 'wizard_hat' && (
      <g>
        <path
          d="M12 20 L52 20 L48 16 L35 4 L22 16 Z"
          fill="#312E81"
          stroke="#2A2438"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="20" y="15" width="24" height="4" rx="1" fill="#F59E0B" />
        <circle cx="35" cy="6" r="2.2" fill="#FEF08A" />
      </g>
    )}
    {faceId === 'royal_monocle' && (
      <g>
        <circle cx="43" cy="41" r="7" fill="#BAE6FD" fillOpacity="0.65" stroke="#D97706" strokeWidth="2.5" />
        <line x1="50" y1="43" x2="55" y2="51" stroke="#D97706" strokeWidth="2" />
        <path
          d="M21 47 Q27 44 32 47 Q37 44 43 47 Q45 45 45 43"
          fill="none"
          stroke="#3F2E26"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    )}
    {faceId === 'iron_crown' && (
      <g>
        <path
          d="M18 17 L21 7 L28 13 L32 5 L36 13 L43 7 L46 17 Z"
          fill="#FACC15"
          stroke="#2A2438"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="13.5" r="2.2" fill="#F43F5E" />
      </g>
    )}
    {faceId === 'cyber_visor' && (
      <rect
        x="11"
        y="35"
        width="42"
        height="10"
        rx="4"
        fill="#22D3EE"
        stroke="#0891B2"
        strokeWidth="2"
      />
    )}
    {faceId === 'flame_crest' && (
      <polygon points="32,23 35.5,28 32,32 28.5,28" fill="#FEF08A" stroke="#EA580C" strokeWidth="1.5" />
    )}
    {faceId === 'sovereign_halo' && (
      <polygon points="32,21 36,27 32,32 28,27" fill="#8B5CF6" stroke="#2A2438" strokeWidth="1.5" />
    )}
    {faceId === 'champion_laurel' && (
      <polygon points="32,22 36,27 32,32 28,27" fill="#10B981" stroke="#2A2438" strokeWidth="1.5" />
    )}
  </svg>
);

export const ThemeModal: React.FC<ThemeModalProps> = ({
  initialTab = 'faces',
  activeTheme,
  activeSkin,
  activeCatFace,
  pawCoins,
  cosmeticCtx,
  stats,
  onSelectTheme,
  onSelectSkin,
  onSelectCatFace,
  onPurchaseSkin,
  onPurchaseFace,
  onOpenLeaderboard,
  onOpenDailyLogin,
  onClose,
}) => {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [filter, setFilter] = useState<StudioFilter>('all');

  const unlockedFacesCount = CAT_FACE_ORDER.filter(
    (id) => getCatFaceUnlockStatus(id, stats, cosmeticCtx).unlocked,
  ).length;
  const unlockedThemesCount = THEME_ORDER.filter(
    (id) => getThemeUnlockStatus(id, stats).unlocked,
  ).length;
  const unlockedSkinsCount = SKIN_ORDER.filter(
    (id) => getSkinUnlockStatus(id, stats, cosmeticCtx).unlocked,
  ).length;

  const filteredFaceIds = CAT_FACE_ORDER.filter((id) => {
    const st = getCatFaceUnlockStatus(id, stats, cosmeticCtx);
    if (filter === 'owned') return st.unlocked;
    if (filter === 'reward') return st.unlockKind === 'reward';
    if (filter === 'limited') return st.unlockKind === 'limited';
    if (filter === 'premium') return st.unlockKind === 'premium';
    return true;
  });

  const filteredSkinIds = SKIN_ORDER.filter((id) => {
    const st = getSkinUnlockStatus(id, stats, cosmeticCtx);
    if (filter === 'owned') return st.unlocked;
    if (filter === 'reward') return st.unlockKind === 'reward';
    if (filter === 'limited') return st.unlockKind === 'limited';
    if (filter === 'premium') return st.unlockKind === 'premium';
    return true;
  });

  return (
    <ModalShell
      title="Cat Studio"
      subtitle={
        <span className="font-mono-num">
          {stats.totalSolved} solved · {stats.totalStars} ★ · Lv{' '}
          {Math.max(1, stats.highestLevelCleared)}/100
        </span>
      }
      icon={<Sparkles className="h-5 w-5" />}
      headerRight={
        <div
          title="Paw Coins earned from Daily Login, Levels & Boss Trials"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-[#FEF3C7] px-3 py-1.5 text-xs sm:text-sm font-bold text-[#2A2438]"
        >
          <Coins className="h-4 w-4 shrink-0 text-amber-600" />
          <span className="font-mono-num">{pawCoins.toLocaleString()}</span>
        </div>
      }
      maxWidthClass="sm:max-w-4xl"
      closeLabel="Close Cat Studio"
      onClose={onClose}
    >
      {/* Primary Category Tabs: Faces · Skins · Boards */}
      <div className="grid grid-cols-3 gap-2 border-b border-[#2A2438]/10 bg-[#FFF8EB] px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => {
            setTab('faces');
            setFilter('all');
          }}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            tab === 'faces'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <Smile className="h-4 w-4 shrink-0" />
          <span>
            Faces{' '}
            <span className="font-mono-num opacity-70">
              {unlockedFacesCount}/{CAT_FACE_ORDER.length}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('skins');
            setFilter('all');
          }}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            tab === 'skins'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <Crown className="h-4 w-4 shrink-0" />
          <span>
            Skins{' '}
            <span className="font-mono-num opacity-70">
              {unlockedSkinsCount}/{SKIN_ORDER.length}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('boards')}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            tab === 'boards'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <Palette className="h-4 w-4 shrink-0" />
          <span>
            Boards{' '}
            <span className="font-mono-num opacity-70">
              {unlockedThemesCount}/{THEME_ORDER.length}
            </span>
          </span>
        </button>
      </div>

      {/* Filter Bar for Faces & Skins */}
      {(tab === 'faces' || tab === 'skins') && (
        <div className="scroll-touch-x flex items-center gap-1.5 overflow-x-auto border-b border-[#2A2438]/8 bg-white px-4 py-2 sm:px-6">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'owned', label: 'Owned' },
              { id: 'limited', label: 'Limited' },
              { id: 'reward', label: 'Play Rewards' },
              { id: 'premium', label: 'Coin Shop' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`min-h-[36px] shrink-0 cursor-pointer rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                filter === opt.id
                  ? 'bg-[#2A2438] text-white'
                  : 'bg-[#F7F4EE] text-[#5C546E] hover:text-[#2A2438]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Scrollable Content */}
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
        {tab === 'faces' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredFaceIds.map((faceId) => {
              const face = CAT_FACES[faceId];
              const status = getCatFaceUnlockStatus(faceId, stats, cosmeticCtx);
              const isSelected = activeCatFace === faceId;
              const isPremium = status.unlockKind === 'premium';
              const isLimited = status.unlockKind === 'limited';
              const canAfford = isPremium && (status.coinPrice ?? 0) <= pawCoins;

              return (
                <div
                  key={faceId}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_3px_0_#2A2438]'
                      : isLimited
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : isPremium && !status.unlocked
                          ? 'border-violet-200 bg-violet-50/40'
                          : status.unlocked
                            ? 'border-[#2A2438]/14 bg-white'
                            : 'border-[#2A2438]/10 bg-[#F7F4EE]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#2A2438]/85 shadow-sm">
                      <CatFacePreviewSvg
                        faceId={faceId}
                        skinHex={CAT_SKINS[activeSkin]?.swatchHex ?? '#FFE014'}
                      />
                      {!status.unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#1A1626]/45">
                          <Lock className="h-5 w-5 text-white drop-shadow" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-bold leading-snug text-[#2A2438] truncate">
                          {face.name}
                        </h3>
                        <span
                          className={`shrink-0 text-[11px] font-bold whitespace-nowrap ${
                            isLimited
                              ? 'text-emerald-700'
                              : face.isPremiumAnimated
                                ? 'text-violet-700'
                                : 'text-[#5C546E]'
                          }`}
                        >
                          {face.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#5C546E]">
                        {face.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 border-t border-[#2A2438]/10 pt-3">
                    {status.unlocked ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Award className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {isSelected ? 'Currently equipped' : 'Owned'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectCatFace(faceId)}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            isSelected
                              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                              : 'border-[#2A2438]/20 bg-white text-[#2A2438] hover:border-[#2A2438] hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              <span>Equipped</span>
                            </>
                          ) : (
                            <span>Equip</span>
                          )}
                        </button>
                      </div>
                    ) : isLimited && status.limitedSource === 'rank' ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 text-xs font-semibold text-emerald-900 truncate">
                          {status.requirementLabel}
                        </span>
                        {onOpenLeaderboard && (
                          <button
                            type="button"
                            onClick={onOpenLeaderboard}
                            className="lc-btn-primary inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
                          >
                            <Trophy className="h-3.5 w-3.5 shrink-0" />
                            <span>View Ranks</span>
                          </button>
                        )}
                      </div>
                    ) : isPremium && status.coinPrice ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-violet-900 truncate">
                          {canAfford
                            ? 'Animated 3D accessory'
                            : `Need ${(status.coinPrice - pawCoins).toLocaleString()} more coins`}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseFace(faceId)}
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'lc-btn-primary cursor-pointer'
                              : 'cursor-not-allowed border-[#2A2438]/12 bg-white text-[#5C546E]/60'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span className="font-mono-num">Buy {status.coinPrice}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="inline-flex min-w-0 items-center gap-1 text-[#2A2438]">
                            <Star className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="truncate">{status.requirementLabel}</span>
                          </span>
                          <span className="font-mono-num text-[#5C546E] whitespace-nowrap shrink-0">
                            {status.progressText}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A2438]/10">
                          <div
                            className="h-full rounded-full bg-[#EAB308] transition-[width] duration-300"
                            style={{ width: `${Math.round(status.progressRatio * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'skins' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredSkinIds.map((skinId) => {
              const skin = CAT_SKINS[skinId];
              const status = getSkinUnlockStatus(skinId, stats, cosmeticCtx);
              const isSelected = activeSkin === skinId;
              const isPremium = status.unlockKind === 'premium';
              const isLimited = status.unlockKind === 'limited';
              const canAfford = isPremium && (status.coinPrice ?? 0) <= pawCoins;

              return (
                <div
                  key={skinId}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_3px_0_#2A2438]'
                      : skin.isRankExclusive
                        ? 'border-emerald-200 bg-emerald-50/55'
                        : skin.isLoginExclusive
                          ? 'border-rose-200 bg-rose-50/50'
                          : skin.isLevel100Special || (isPremium && !status.unlocked)
                            ? 'border-violet-200 bg-violet-50/45'
                            : status.unlocked
                              ? 'border-[#2A2438]/14 bg-white'
                              : 'border-[#2A2438]/10 bg-[#F7F4EE]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#2A2438]/85 shadow-sm ${
                        skin.isPremiumAnimated ? 'animate-skin-shimmer' : ''
                      }`}
                      style={{
                        backgroundImage:
                          skin.previewGradient ??
                          `linear-gradient(145deg, ${skin.bodyHighlightHex}, ${skin.bodyMainHex} 55%, ${skin.bodyStripeHex})`,
                      }}
                    >
                      <div className="flex gap-2">
                        <span
                          className="h-2.5 w-1.5 rounded-sm"
                          style={{ backgroundColor: skin.eyeHex }}
                        />
                        <span
                          className="h-2.5 w-1.5 rounded-sm"
                          style={{ backgroundColor: skin.eyeHex }}
                        />
                      </div>
                      <span
                        className="mt-1 h-1.5 w-3 rounded-sm"
                        style={{ backgroundColor: skin.noseHex }}
                      />
                      {!status.unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-[14px] bg-[#1A1626]/45">
                          <Lock className="h-5 w-5 text-white drop-shadow" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-bold leading-snug text-[#2A2438] truncate">
                          {skin.name}
                        </h3>
                        <span
                          className={`shrink-0 text-[11px] font-bold whitespace-nowrap ${
                            skin.isRankExclusive
                              ? 'text-emerald-700'
                              : skin.isLoginExclusive
                                ? 'text-rose-700'
                                : skin.isLevel100Special
                                  ? 'text-amber-700'
                                  : skin.isPremiumAnimated
                                    ? 'text-violet-700'
                                    : 'text-[#5C546E]'
                          }`}
                        >
                          {skin.unlockTag ?? 'Starter'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#5C546E]">
                        {skin.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 border-t border-[#2A2438]/10 pt-3">
                    {status.unlocked ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Award className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {isSelected ? 'Currently equipped' : 'Owned'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectSkin(skinId)}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            isSelected
                              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                              : 'border-[#2A2438]/20 bg-white text-[#2A2438] hover:border-[#2A2438] hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              <span>Equipped</span>
                            </>
                          ) : (
                            <span>Equip</span>
                          )}
                        </button>
                      </div>
                    ) : isLimited ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2A2438] truncate">
                            {status.requirementLabel}
                          </p>
                          <p className="font-mono-num text-[11px] font-medium text-[#5C546E]">
                            {status.progressText}
                          </p>
                        </div>
                        {status.limitedSource === 'rank' && onOpenLeaderboard && (
                          <button
                            type="button"
                            onClick={onOpenLeaderboard}
                            className="lc-btn-primary inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
                          >
                            <Trophy className="h-3.5 w-3.5 shrink-0" />
                            <span>Leaderboard</span>
                          </button>
                        )}
                        {status.limitedSource === 'login' && onOpenDailyLogin && (
                          <button
                            type="button"
                            onClick={onOpenDailyLogin}
                            className="lc-btn-primary inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
                          >
                            <Gift className="h-3.5 w-3.5 shrink-0" />
                            <span>Daily Login</span>
                          </button>
                        )}
                      </div>
                    ) : isPremium && status.coinPrice ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-violet-900 truncate">
                          {canAfford
                            ? 'Animated 3D coat'
                            : `Need ${(status.coinPrice - pawCoins).toLocaleString()} more coins`}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseSkin(skinId)}
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                            canAfford
                              ? 'lc-btn-primary cursor-pointer'
                              : 'cursor-not-allowed border-[#2A2438]/12 bg-white text-[#5C546E]/60'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span className="font-mono-num">Buy {status.coinPrice}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="inline-flex min-w-0 items-center gap-1 text-violet-900">
                            <Star className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="truncate">{status.requirementLabel}</span>
                          </span>
                          <span className="font-mono-num text-[#5C546E] whitespace-nowrap shrink-0">
                            {status.progressText}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A2438]/10">
                          <div
                            className="h-full rounded-full bg-violet-500 transition-[width] duration-300"
                            style={{ width: `${Math.round(status.progressRatio * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'boards' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {THEME_ORDER.map((themeId) => {
              const theme = VOXEL_THEMES[themeId];
              const status = getThemeUnlockStatus(themeId, stats);
              const isSelected = activeTheme === themeId;
              const sw = theme.previewSwatches;

              return (
                <div
                  key={themeId}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_3px_0_#2A2438]'
                      : status.unlocked
                        ? 'border-[#2A2438]/14 bg-white'
                        : 'border-[#2A2438]/10 bg-[#F7F4EE]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#2A2438]/85 shadow-sm">
                      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
                        <rect x="0" y="0" width="64" height="64" fill={sw.ground} />
                        <rect x="4" y="5" width="7" height="7" rx="1.5" fill={sw.accent} />
                        <rect x="53" y="52" width="7" height="7" rx="1.5" fill={sw.accent} />
                        <rect x="12" y="12" width="40" height="40" rx="3" fill={sw.rim} />
                        <rect x="16" y="16" width="32" height="32" rx="1.5" fill={sw.pit} />
                        <rect x="33" y="21" width="10" height="10" rx="1" fill={sw.ground} />
                        <rect x="20" y="32" width="11" height="11" rx="1.5" fill="#FFE014" />
                        <rect x="20" y="38" width="11" height="5" rx="1" fill="#FFFFFF" />
                      </svg>
                      {!status.unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#1A1626]/45">
                          <Lock className="h-5 w-5 text-white drop-shadow" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-bold leading-snug text-[#2A2438] truncate">
                          {theme.name}
                        </h3>
                        <span className="shrink-0 text-[11px] font-semibold text-[#5C546E] whitespace-nowrap">
                          {theme.finishLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#5C546E]">
                        {theme.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 border-t border-[#2A2438]/10 pt-3">
                    {status.unlocked ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Award className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {isSelected ? 'Currently equipped' : 'Owned'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectTheme(themeId)}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            isSelected
                              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                              : 'border-[#2A2438]/20 bg-white text-[#2A2438] hover:border-[#2A2438] hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              <span>Equipped</span>
                            </>
                          ) : (
                            <span>Apply Board</span>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="inline-flex min-w-0 items-center gap-1 text-[#2A2438]">
                            <Star className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="truncate">{status.requirementLabel}</span>
                          </span>
                          <span className="font-mono-num text-[#5C546E] whitespace-nowrap shrink-0">
                            {status.progressText}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A2438]/10">
                          <div
                            className="h-full rounded-full bg-[#EAB308] transition-[width] duration-300"
                            style={{ width: `${Math.round(status.progressRatio * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};
