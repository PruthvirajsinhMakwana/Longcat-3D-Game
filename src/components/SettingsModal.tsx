import React from 'react';
import {
  Calendar,
  Camera,
  CloudSun,
  Coins,
  Gamepad2,
  Infinity as InfinityIcon,
  Lock,
  Music,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAT_SKINS, SKIN_ORDER } from '../game/biomes';
import { CosmeticUnlockContext, getSkinUnlockStatus } from '../game/cosmetics';
import {
  EffectiveBoardVisuals,
  getThemeUnlockStatus,
  PlayerProgressStats,
  THEME_ORDER,
  VOXEL_THEMES,
} from '../game/themes';
import {
  CameraViewMode,
  CatSkinId,
  LevelDef,
  SwipeSensitivity,
  VoxelThemeId,
} from '../game/types';
import { ModalShell } from './ModalShell';
import { PWAInstallButton } from './PWAInstallButton';
import { StudioTab } from './ThemeModal';

interface SettingsModalProps {
  levelDef: LevelDef;
  visuals: EffectiveBoardVisuals;
  atmosphereLabel: string;
  skin: CatSkinId;
  voxelTheme: VoxelThemeId;
  pawCoins: number;
  cosmeticCtx: CosmeticUnlockContext;
  stats: PlayerProgressStats;
  cameraMode: CameraViewMode;
  swipeSensitivity: SwipeSensitivity;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  weatherEnabled: boolean;
  showDpad: boolean;
  onChangeSkin: (skin: CatSkinId) => void;
  onChangeTheme: (theme: VoxelThemeId) => void;
  onChangeSwipeSensitivity: (mode: SwipeSensitivity) => void;
  onToggleCamera: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleWeather: () => void;
  onToggleDpad: () => void;
  onOpenStudio: (tab: StudioTab) => void;
  onStartDaily: () => void;
  onNewEndless: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  levelDef,
  visuals,
  atmosphereLabel,
  skin,
  voxelTheme,
  pawCoins,
  cosmeticCtx,
  stats,
  cameraMode,
  swipeSensitivity,
  musicEnabled,
  sfxEnabled,
  weatherEnabled,
  showDpad,
  onChangeSkin,
  onChangeTheme,
  onChangeSwipeSensitivity,
  onToggleCamera,
  onToggleMusic,
  onToggleSfx,
  onToggleWeather,
  onToggleDpad,
  onOpenStudio,
  onStartDaily,
  onNewEndless,
  onClose,
}) => {
  return (
    <ModalShell
      title="Settings & Quick Style"
      subtitle="Gameplay controls, audio, camera & style"
      icon={<SlidersHorizontal className="h-5 w-5" />}
      headerRight={
        <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#2A2438]">
          <Coins className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          <span className="font-mono-num">{pawCoins.toLocaleString()}</span>
        </span>
      }
      maxWidthClass="sm:max-w-lg"
      closeLabel="Close settings"
      onClose={onClose}
    >
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5 space-y-5">
        {/* Audio & Display Toggles */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold text-[#5C546E]">Controls, Audio &amp; View</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleDpad}
              aria-pressed={showDpad}
              className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                showDpad
                  ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                  : 'border-[#2A2438]/14 bg-white text-[#2A2438] hover:bg-[#FFFBF2]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Gamepad2 className="h-4 w-4 shrink-0" />
                <span className="truncate">Touch D-Pad</span>
              </span>
              <span className="text-[11px] opacity-75 shrink-0">{showDpad ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleCamera}
              className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#2A2438]/14 bg-white px-3.5 py-2.5 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#FFFBF2]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Camera className="h-4 w-4 shrink-0" />
                <span className="truncate">Camera</span>
              </span>
              <span className="text-[11px] text-amber-700 shrink-0">
                {cameraMode === 'classic' ? 'Classic' : 'Diorama'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              aria-pressed={musicEnabled}
              className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                musicEnabled
                  ? 'border-[#2A2438]/25 bg-[#FFF8EB] text-[#2A2438]'
                  : 'border-[#2A2438]/12 bg-[#F7F4EE] text-[#5C546E]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Music className="h-4 w-4 shrink-0" />
                <span className="truncate">{musicEnabled ? visuals.musicName : 'Music'}</span>
              </span>
              <span className="text-[11px] opacity-75 shrink-0">{musicEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              aria-pressed={sfxEnabled}
              className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                sfxEnabled
                  ? 'border-[#2A2438]/25 bg-[#FFF8EB] text-[#2A2438]'
                  : 'border-[#2A2438]/12 bg-[#F7F4EE] text-[#5C546E]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                {sfxEnabled ? (
                  <Volume2 className="h-4 w-4 shrink-0" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0 opacity-60" />
                )}
                <span className="truncate">Sound Effects</span>
              </span>
              <span className="text-[11px] opacity-75 shrink-0">{sfxEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleWeather}
              aria-pressed={weatherEnabled}
              className={`col-span-2 flex min-h-[46px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                weatherEnabled
                  ? 'border-[#2A2438]/25 bg-[#FFF8EB] text-[#2A2438]'
                  : 'border-[#2A2438]/12 bg-[#F7F4EE] text-[#5C546E]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <CloudSun className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  3D Sky &amp; Atmosphere · {weatherEnabled ? atmosphereLabel : 'Clear sky only'}
                </span>
              </span>
              <span className="text-[11px] opacity-75 shrink-0">
                {weatherEnabled ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </section>

        {/* Swipe Sensitivity */}
        <section className="rounded-2xl border border-[#2A2438]/12 bg-[#FFF8EB] p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#2A2438]">Swipe Sensitivity</span>
            <span className="text-xs font-medium text-[#5C546E]">Anti-slip touch tuning</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'sensitive', label: 'Sensitive' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'firm', label: 'Firm' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSwipeSensitivity(opt.id)}
                className={`min-h-[42px] cursor-pointer rounded-xl border px-2 py-2 text-xs font-bold transition-colors ${
                  swipeSensitivity === opt.id
                    ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
                    : 'border-[#2A2438]/15 bg-white text-[#5C546E] hover:text-[#2A2438]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Quick Board Theme Swatches */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#5C546E]">Quick Board Theme</h3>
            <button
              type="button"
              onClick={() => onOpenStudio('boards')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Open Studio</span>
            </button>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {THEME_ORDER.map((themeId) => {
              const t = VOXEL_THEMES[themeId];
              const unlock = getThemeUnlockStatus(themeId, stats);
              const active = voxelTheme === themeId;
              return (
                <button
                  key={themeId}
                  type="button"
                  onClick={() => {
                    if (unlock.unlocked) onChangeTheme(themeId);
                    else onOpenStudio('boards');
                  }}
                  title={unlock.unlocked ? t.name : `${t.name} — Locked`}
                  aria-label={unlock.unlocked ? `Apply ${t.name} board` : `${t.name} locked`}
                  className={`relative flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border-2 transition-transform ${
                    active
                      ? 'border-[#2A2438] scale-105 ring-2 ring-[#FFE014] ring-offset-1'
                      : unlock.unlocked
                        ? 'border-[#2A2438]/30 opacity-90 hover:opacity-100'
                        : 'border-[#2A2438]/20 opacity-55'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${t.previewSwatches.ground} 55%, ${t.previewSwatches.pit} 55%)`,
                  }}
                >
                  {!unlock.unlocked && (
                    <Lock className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Cat Coat Skin Swatches */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#5C546E]">Quick Cat Skin</h3>
            <button
              type="button"
              onClick={() => onOpenStudio('skins')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>All {SKIN_ORDER.length} Skins</span>
            </button>
          </div>
          <div className="scroll-touch-x flex items-center gap-2 overflow-x-auto py-1">
            {SKIN_ORDER.map((skinId) => {
              const s = CAT_SKINS[skinId];
              const unlock = getSkinUnlockStatus(skinId, stats, cosmeticCtx);
              const active = skin === skinId;
              return (
                <button
                  key={skinId}
                  type="button"
                  onClick={() => {
                    if (unlock.unlocked) onChangeSkin(skinId);
                    else onOpenStudio('skins');
                  }}
                  title={unlock.unlocked ? s.name : `${s.name} — Locked`}
                  aria-label={unlock.unlocked ? `Equip ${s.name} skin` : `${s.name} locked`}
                  className={`relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 transition-transform ${
                    s.isPremiumAnimated ? 'animate-skin-shimmer' : ''
                  } ${
                    active
                      ? 'border-[#2A2438] scale-105 ring-2 ring-[#FFE014] ring-offset-1'
                      : unlock.unlocked
                        ? 'border-[#2A2438]/30 opacity-90 hover:opacity-100'
                        : 'border-[#2A2438]/20 opacity-55'
                  }`}
                  style={{
                    backgroundImage: s.previewGradient,
                    backgroundColor: s.swatchHex,
                  }}
                >
                  {!unlock.unlocked && (
                    <Lock className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Mode Switchers */}
        <section className="grid grid-cols-2 gap-2.5 border-t border-[#2A2438]/10 pt-4">
          <button
            type="button"
            onClick={onStartDaily}
            className={`inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
              levelDef.isDaily
                ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                : 'border-[#2A2438]/15 bg-white text-[#2A2438] hover:bg-[#FFFBF2]'
            }`}
          >
            <Calendar className="h-4 w-4 shrink-0" />
            <span>Today&apos;s Daily</span>
          </button>

          <button
            type="button"
            onClick={onNewEndless}
            className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#2A2438]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#2A2438] whitespace-nowrap transition-colors hover:bg-[#FFFBF2]"
          >
            <InfinityIcon className="h-4 w-4 shrink-0" />
            <span>New Endless</span>
          </button>
        </section>

        {/* Native App Install Card (shown automatically on Android/Desktop/iOS when not yet installed) */}
        <PWAInstallButton variant="card" />
      </div>
    </ModalShell>
  );
};
