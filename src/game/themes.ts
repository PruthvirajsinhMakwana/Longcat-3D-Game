import { BiomePalette } from './biomes';
import { SavedData, VoxelThemeId } from './types';

export type BoardTextureStyle = 'matte' | 'wood' | 'ice' | 'neon' | 'marble' | 'obsidian';

export type ThemePropStyle =
  | BiomePalette['propStyle']
  | 'wood_blocks'
  | 'neon_pylons'
  | 'marble_columns'
  | 'obsidian_spires';

export interface BoardMaterialProfile {
  textureStyle: BoardTextureStyle;
  groundRoughness: number;
  groundMetalness: number;
  groundClearcoat?: number;
  groundClearcoatRoughness?: number;
  pitRoughness: number;
  pitMetalness: number;
  pitEmissiveHex?: string;
  pitEmissiveIntensity?: number;
  wallRoughness: number;
  wallMetalness: number;
  rimRoughness: number;
  rimMetalness: number;
  rimEmissiveHex?: string;
  rimEmissiveIntensity?: number;
  collarRoughness: number;
  collarMetalness: number;
  collarEmissiveHex?: string;
  collarEmissiveIntensity?: number;
  keyLightIntensity: number;
  hemiLightIntensity: number;
  rimLightHex: string;
  rimLightIntensity: number;
}

export interface VoxelThemeOverridePalette {
  groundHex: string;
  groundAccentHex: string;
  pitFloorHex: string;
  pitWallHex: string;
  pitGridLineHex: string;
  rimHex: string;
  innerCollarHex: string;
  shadowTintHex: string;
  fogHex: string;
  keyLightHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  confettiHexes: string[];
  propStyle: ThemePropStyle;
  hudTextHex: string;
  hudSurfaceBg: string;
  hudAccentHex: string;
}

export interface PlayerProgressStats {
  campaignSolved: number;
  dailySolved: number;
  endlessSolved: number;
  totalSolved: number;
  totalStars: number;
  dailyStreak: number;
  highestLevelCleared: number;
  clearedLv50: boolean;
  clearedLv75: boolean;
  clearedLv100: boolean;
}

export interface ThemeUnlockStatus {
  unlocked: boolean;
  progressText: string;
  progressRatio: number; // 0 to 1
  requirementLabel: string;
}

export interface VoxelThemeDef {
  id: VoxelThemeId;
  name: string;
  finishLabel: string;
  description: string;
  previewSwatches: {
    ground: string;
    pit: string;
    rim: string;
    accent: string;
  };
  material: BoardMaterialProfile;
  /**
   * When null (`biome` theme), the 3D board uses each level's native biome colors & props.
   * Otherwise overrides board colors, lighting, textures, and 3D perimeter props.
   */
  paletteOverride: VoxelThemeOverridePalette | null;
  checkUnlock: (stats: PlayerProgressStats) => ThemeUnlockStatus;
}

export const VOXEL_THEMES: Record<VoxelThemeId, VoxelThemeDef> = {
  biome: {
    id: 'biome',
    name: 'Classic Worlds',
    finishLabel: 'Matte Plaster',
    description: 'Uses each level’s signature biome palette and handcrafted props.',
    previewSwatches: {
      ground: '#46D452',
      pit: '#E57A5E',
      rim: '#FFFFFF',
      accent: '#FBB68B',
    },
    material: {
      textureStyle: 'matte',
      groundRoughness: 0.78,
      groundMetalness: 0.02,
      pitRoughness: 0.82,
      pitMetalness: 0.02,
      wallRoughness: 0.85,
      wallMetalness: 0.02,
      rimRoughness: 0.35,
      rimMetalness: 0.04,
      collarRoughness: 0.65,
      collarMetalness: 0.02,
      keyLightIntensity: 1.55,
      hemiLightIntensity: 0.85,
      rimLightHex: '#FFFFFF',
      rimLightIntensity: 0.35,
    },
    paletteOverride: null,
    checkUnlock: () => ({
      unlocked: true,
      progressText: 'Default',
      progressRatio: 1,
      requirementLabel: 'Unlocked from the start',
    }),
  },

  wood: {
    id: 'wood',
    name: 'Toybox Wood',
    finishLabel: 'Satin Oak',
    description: 'Warm Scandinavian oak planks, walnut pit trays, and wooden block props.',
    previewSwatches: {
      ground: '#D49B63',
      pit: '#8B5634',
      rim: '#FAF0DC',
      accent: '#B57945',
    },
    material: {
      textureStyle: 'wood',
      groundRoughness: 0.56,
      groundMetalness: 0.04,
      groundClearcoat: 0.22,
      groundClearcoatRoughness: 0.38,
      pitRoughness: 0.66,
      pitMetalness: 0.03,
      wallRoughness: 0.74,
      wallMetalness: 0.02,
      rimRoughness: 0.42,
      rimMetalness: 0.05,
      collarRoughness: 0.58,
      collarMetalness: 0.04,
      keyLightIntensity: 1.6,
      hemiLightIntensity: 0.88,
      rimLightHex: '#FFF3D6',
      rimLightIntensity: 0.36,
    },
    paletteOverride: {
      groundHex: '#D59D64',
      groundAccentHex: '#B67B44',
      pitFloorHex: '#8E5835',
      pitWallHex: '#5E361E',
      pitGridLineHex: '#6E4025',
      rimHex: '#FBF2E1',
      innerCollarHex: '#C58A52',
      shadowTintHex: '#4A2814',
      fogHex: '#D59D64',
      keyLightHex: '#FFF5E0',
      hemiSkyHex: '#FFF5E4',
      hemiGroundHex: '#7A482A',
      confettiHexes: ['#FFE014', '#FFFFFF', '#E76F51', '#2A9D8F'],
      propStyle: 'wood_blocks',
      hudTextHex: '#331E12',
      hudSurfaceBg: 'rgba(255, 250, 242, 0.95)',
      hudAccentHex: '#B45309',
    },
    checkUnlock: (stats) => {
      const target = 1;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 1 puzzle in any mode',
      };
    },
  },

  ice: {
    id: 'ice',
    name: 'Glacier Ice',
    finishLabel: 'Frosted Crystal',
    description: 'Clearcoated ice slabs, fractured glacier tiles, and crystal spires.',
    previewSwatches: {
      ground: '#B8ECFF',
      pit: '#3C7FB8',
      rim: '#F4FBFF',
      accent: '#7CD4FA',
    },
    material: {
      textureStyle: 'ice',
      groundRoughness: 0.19,
      groundMetalness: 0.08,
      groundClearcoat: 0.92,
      groundClearcoatRoughness: 0.14,
      pitRoughness: 0.24,
      pitMetalness: 0.1,
      wallRoughness: 0.34,
      wallMetalness: 0.12,
      rimRoughness: 0.16,
      rimMetalness: 0.1,
      collarRoughness: 0.24,
      collarMetalness: 0.08,
      keyLightIntensity: 1.65,
      hemiLightIntensity: 0.92,
      rimLightHex: '#D8F5FF',
      rimLightIntensity: 0.5,
    },
    paletteOverride: {
      groundHex: '#B6EBFF',
      groundAccentHex: '#7CCDF5',
      pitFloorHex: '#3E82BA',
      pitWallHex: '#204E7A',
      pitGridLineHex: '#7CC6F2',
      rimHex: '#F4FCFF',
      innerCollarHex: '#8ED8FC',
      shadowTintHex: '#15375C',
      fogHex: '#B6EBFF',
      keyLightHex: '#FFFFFF',
      hemiSkyHex: '#F0FAFF',
      hemiGroundHex: '#2E6294',
      confettiHexes: ['#FFFFFF', '#38BDF8', '#FFE014', '#A7F3D0'],
      propStyle: 'frost_crystals',
      hudTextHex: '#0F2942',
      hudSurfaceBg: 'rgba(246, 252, 255, 0.95)',
      hudAccentHex: '#0284C7',
    },
    checkUnlock: (stats) => {
      const target = 3;
      const cur = Math.min(stats.totalSolved, target);
      return {
        unlocked: stats.totalSolved >= target,
        progressText: `${cur}/${target} solved`,
        progressRatio: cur / target,
        requirementLabel: 'Solve 3 puzzles total',
      };
    },
  },

  neon: {
    id: 'neon',
    name: 'Cyber Neon',
    finishLabel: 'Emissive Synth',
    description: 'Obsidian synthwave deck with glowing cyan border rails and energy pylons.',
    previewSwatches: {
      ground: '#171530',
      pit: '#0D0B1E',
      rim: '#22D3EE',
      accent: '#F43F8E',
    },
    material: {
      textureStyle: 'neon',
      groundRoughness: 0.34,
      groundMetalness: 0.42,
      groundClearcoat: 0.45,
      groundClearcoatRoughness: 0.25,
      pitRoughness: 0.3,
      pitMetalness: 0.35,
      pitEmissiveHex: '#14274A',
      pitEmissiveIntensity: 0.45,
      wallRoughness: 0.42,
      wallMetalness: 0.45,
      rimRoughness: 0.18,
      rimMetalness: 0.25,
      rimEmissiveHex: '#22D3EE',
      rimEmissiveIntensity: 0.9,
      collarRoughness: 0.22,
      collarMetalness: 0.3,
      collarEmissiveHex: '#EC4899',
      collarEmissiveIntensity: 0.65,
      keyLightIntensity: 1.35,
      hemiLightIntensity: 0.72,
      rimLightHex: '#38BDF8',
      rimLightIntensity: 0.62,
    },
    paletteOverride: {
      groundHex: '#181633',
      groundAccentHex: '#2C2757',
      pitFloorHex: '#0D0B1F',
      pitWallHex: '#1D1840',
      pitGridLineHex: '#22D3EE',
      rimHex: '#67E8F9',
      innerCollarHex: '#EC4899',
      shadowTintHex: '#060512',
      fogHex: '#181633',
      keyLightHex: '#E8F7FF',
      hemiSkyHex: '#818CF8',
      hemiGroundHex: '#1E1B4B',
      confettiHexes: ['#22D3EE', '#F472B6', '#FDE047', '#A78BFA'],
      propStyle: 'neon_pylons',
      hudTextHex: '#1B1734',
      hudSurfaceBg: 'rgba(244, 249, 255, 0.95)',
      hudAccentHex: '#0891B2',
    },
    checkUnlock: (stats) => {
      const solvedTarget = 5;
      const unlocked = stats.totalSolved >= solvedTarget || stats.dailySolved >= 1;
      const cur = Math.min(stats.totalSolved, solvedTarget);
      return {
        unlocked,
        progressText:
          stats.dailySolved >= 1 ? 'Daily Cleared!' : `${cur}/${solvedTarget} solved`,
        progressRatio: unlocked ? 1 : cur / solvedTarget,
        requirementLabel: 'Solve 5 puzzles or clear 1 Daily Challenge',
      };
    },
  },

  marble: {
    id: 'marble',
    name: 'Temple Marble',
    finishLabel: 'Veined Stone & Gold',
    description: 'Polished Carrara marble, brushed gold framing, and fluted temple columns.',
    previewSwatches: {
      ground: '#EFECE6',
      pit: '#335954',
      rim: '#F2C14E',
      accent: '#C9C2B6',
    },
    material: {
      textureStyle: 'marble',
      groundRoughness: 0.24,
      groundMetalness: 0.06,
      groundClearcoat: 0.78,
      groundClearcoatRoughness: 0.16,
      pitRoughness: 0.34,
      pitMetalness: 0.12,
      wallRoughness: 0.44,
      wallMetalness: 0.1,
      rimRoughness: 0.22,
      rimMetalness: 0.84,
      collarRoughness: 0.32,
      collarMetalness: 0.45,
      keyLightIntensity: 1.58,
      hemiLightIntensity: 0.9,
      rimLightHex: '#FFF6D8',
      rimLightIntensity: 0.45,
    },
    paletteOverride: {
      groundHex: '#F0EDE7',
      groundAccentHex: '#D5CFC3',
      pitFloorHex: '#335B55',
      pitWallHex: '#1F3A36',
      pitGridLineHex: '#D6B25E',
      rimHex: '#F2C14E',
      innerCollarHex: '#D6CFC2',
      shadowTintHex: '#152926',
      fogHex: '#F0EDE7',
      keyLightHex: '#FFF9EC',
      hemiSkyHex: '#FFFFFF',
      hemiGroundHex: '#3E5752',
      confettiHexes: ['#F2C14E', '#FFFFFF', '#34D399', '#60A5FA'],
      propStyle: 'marble_columns',
      hudTextHex: '#23272A',
      hudSurfaceBg: 'rgba(255, 253, 248, 0.95)',
      hudAccentHex: '#B48218',
    },
    checkUnlock: (stats) => {
      const target = 12;
      const cur = Math.min(stats.totalStars, target);
      return {
        unlocked: stats.totalStars >= target,
        progressText: `${cur}/${target} stars`,
        progressRatio: cur / target,
        requirementLabel: 'Earn 12 Stars across puzzles',
      };
    },
  },

  obsidian: {
    id: 'obsidian',
    name: 'Magma Obsidian',
    finishLabel: 'Forged Basalt',
    description: 'Volcanic basalt slabs framed in molten amber over ember-lit pit seams.',
    previewSwatches: {
      ground: '#26232B',
      pit: '#1B1419',
      rim: '#FB923C',
      accent: '#F97316',
    },
    material: {
      textureStyle: 'obsidian',
      groundRoughness: 0.68,
      groundMetalness: 0.24,
      pitRoughness: 0.52,
      pitMetalness: 0.2,
      pitEmissiveHex: '#7C2D12',
      pitEmissiveIntensity: 0.45,
      wallRoughness: 0.72,
      wallMetalness: 0.22,
      rimRoughness: 0.26,
      rimMetalness: 0.45,
      rimEmissiveHex: '#F97316',
      rimEmissiveIntensity: 0.8,
      collarRoughness: 0.35,
      collarMetalness: 0.35,
      collarEmissiveHex: '#EA580C',
      collarEmissiveIntensity: 0.55,
      keyLightIntensity: 1.45,
      hemiLightIntensity: 0.72,
      rimLightHex: '#FDBA74',
      rimLightIntensity: 0.55,
    },
    paletteOverride: {
      groundHex: '#28252E',
      groundAccentHex: '#3A3542',
      pitFloorHex: '#1C151B',
      pitWallHex: '#140F14',
      pitGridLineHex: '#F97316',
      rimHex: '#FDBA74',
      innerCollarHex: '#EA580C',
      shadowTintHex: '#0A070A',
      fogHex: '#28252E',
      keyLightHex: '#FFF0DC',
      hemiSkyHex: '#FED7AA',
      hemiGroundHex: '#431407',
      confettiHexes: ['#FB923C', '#FDE047', '#FFFFFF', '#F43F5E'],
      propStyle: 'obsidian_spires',
      hudTextHex: '#291D19',
      hudSurfaceBg: 'rgba(255, 248, 242, 0.95)',
      hudAccentHex: '#EA580C',
    },
    checkUnlock: (stats) => {
      const solvedTarget = 10;
      const endlessTarget = 3;
      const unlocked = stats.totalSolved >= solvedTarget || stats.endlessSolved >= endlessTarget;
      const solvedRatio = Math.min(stats.totalSolved, solvedTarget) / solvedTarget;
      const endlessRatio = Math.min(stats.endlessSolved, endlessTarget) / endlessTarget;
      const useEndlessLabel = endlessRatio > solvedRatio;
      return {
        unlocked,
        progressText: useEndlessLabel
          ? `${Math.min(stats.endlessSolved, endlessTarget)}/${endlessTarget} endless`
          : `${Math.min(stats.totalSolved, solvedTarget)}/${solvedTarget} solved`,
        progressRatio: unlocked ? 1 : Math.max(solvedRatio, endlessRatio),
        requirementLabel: 'Solve 10 puzzles or 3 Endless levels',
      };
    },
  },
};

export const THEME_ORDER: VoxelThemeId[] = ['biome', 'wood', 'ice', 'neon', 'marble', 'obsidian'];

export function computePlayerStats(saved: SavedData, dailyStreak: number): PlayerProgressStats {
  const completedIds = Object.entries(saved.progress)
    .filter(([, p]) => p.completed)
    .map(([id]) => Number(id));
  const campaignEntries = Object.values(saved.progress).filter((p) => p.completed);
  const dailyEntries = Object.values(saved.dailyProgress).filter((p) => p.completed);
  const campaignSolved = campaignEntries.length;
  const dailySolved = dailyEntries.length;
  const endlessSolved = saved.endlessSolved;
  const totalSolved = campaignSolved + dailySolved + endlessSolved;
  const totalStars =
    campaignEntries.reduce((sum, p) => sum + p.stars, 0) +
    dailyEntries.reduce((sum, p) => sum + p.stars, 0);
  const highestLevelCleared = completedIds.length > 0 ? Math.max(...completedIds) : 0;

  return {
    campaignSolved,
    dailySolved,
    endlessSolved,
    totalSolved,
    totalStars,
    dailyStreak,
    highestLevelCleared,
    clearedLv50: Boolean(saved.progress[50]?.completed),
    clearedLv75: Boolean(saved.progress[75]?.completed),
    clearedLv100: Boolean(saved.progress[100]?.completed),
  };
}

export function getThemeUnlockStatus(
  themeId: VoxelThemeId,
  stats: PlayerProgressStats,
): ThemeUnlockStatus {
  return VOXEL_THEMES[themeId].checkUnlock(stats);
}

export function getUnlockedThemeIds(stats: PlayerProgressStats): VoxelThemeId[] {
  return THEME_ORDER.filter((id) => VOXEL_THEMES[id].checkUnlock(stats).unlocked);
}

export function getNewlyUnlockedThemes(
  beforeStats: PlayerProgressStats,
  afterStats: PlayerProgressStats,
): VoxelThemeDef[] {
  return THEME_ORDER.filter((id) => {
    const was = VOXEL_THEMES[id].checkUnlock(beforeStats).unlocked;
    const now = VOXEL_THEMES[id].checkUnlock(afterStats).unlocked;
    return !was && now;
  }).map((id) => VOXEL_THEMES[id]);
}

export interface EffectiveBoardVisuals {
  theme: VoxelThemeDef;
  palette: VoxelThemeOverridePalette;
  material: BoardMaterialProfile;
  musicName: string;
  label: string;
}

/**
 * Resolves the effective 3D board visuals for a level biome combined with the active Voxel Theme.
 */
export function resolveEffectiveBoardVisuals(
  biome: BiomePalette,
  themeId: VoxelThemeId,
): EffectiveBoardVisuals {
  const theme = VOXEL_THEMES[themeId] ?? VOXEL_THEMES.biome;
  if (!theme.paletteOverride) {
    return {
      theme,
      palette: {
        groundHex: biome.groundHex,
        groundAccentHex: biome.groundAccentHex,
        pitFloorHex: biome.pitFloorHex,
        pitWallHex: biome.pitWallHex,
        pitGridLineHex: biome.pitGridLineHex,
        rimHex: biome.rimHex,
        innerCollarHex: biome.innerCollarHex,
        shadowTintHex: biome.shadowTintHex,
        fogHex: biome.fogHex,
        keyLightHex: biome.keyLightHex,
        hemiSkyHex: biome.hemiSkyHex,
        hemiGroundHex: biome.hemiGroundHex,
        confettiHexes: biome.confettiHexes,
        propStyle: biome.propStyle,
        hudTextHex: biome.hudTextHex,
        hudSurfaceBg: biome.hudSurfaceBg,
        hudAccentHex: biome.hudAccentHex,
      },
      material: theme.material,
      musicName: biome.musicName,
      label: biome.label,
    };
  }

  return {
    theme,
    palette: theme.paletteOverride,
    material: theme.material,
    musicName: biome.musicName,
    label: theme.name,
  };
}
