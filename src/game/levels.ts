import { generateSeededCampaignLevel } from './engine';
import { BiomeId, LevelDef } from './types';

export const TOTAL_CAMPAIGN_LEVELS = 100;

/**
 * First 25 handcrafted verified Longcat levels across all 5 biomes.
 */
export const HANDCRAFTED_LEVELS: LevelDef[] = [
  // ======================== WORLD 1: PEACH DUNES ========================
  {
    id: 1,
    name: 'First Stretch',
    biome: 'peach',
    subtitle: 'Swipe or press Arrow keys — the cat slides until blocked',
    grid: ['....', '.##.', 'S...'],
    parMoves: 4,
  },
  {
    id: 2,
    name: 'Sunlit Alcove',
    biome: 'peach',
    subtitle: 'Tuck into the top pocket without leaving an empty gap',
    grid: ['##...', '.....', '.###S', '.....'],
    parMoves: 6,
  },
  {
    id: 3,
    name: 'Sandstone Pillars',
    biome: 'peach',
    subtitle: 'Classic twin-pillar recessed Peach Pit',
    grid: ['#...#', '#.#.#', '.....', '.S.#.', '.....'],
    parMoves: 10,
  },
  {
    id: 4,
    name: 'Courtyard Weave',
    biome: 'peach',
    subtitle: 'Use your own stretched body as a stopping wall',
    grid: ['.....', '.#S..', '.....', '...#.', '.....'],
    parMoves: 9,
  },
  {
    id: 5,
    name: 'Desert Crown',
    biome: 'peach',
    subtitle: 'Plan the corner pillars before sealing the center',
    grid: ['...#.', '.#...', '....#', '#.S.#', '#...#'],
    parMoves: 9,
  },

  // ======================== WORLD 2: MEADOW LAWN ========================
  {
    id: 6,
    name: 'Clover Island',
    biome: 'meadow',
    subtitle: 'Circle the 2x2 grass block and fill every corner',
    grid: ['##...', '.....', '.##.S', '.##..', '.....'],
    parMoves: 9,
  },
  {
    id: 7,
    name: 'Daisy Zigzag',
    biome: 'meadow',
    subtitle: 'Weave smoothly between staggered meadow blocks',
    grid: ['#....', '#.S..', '....#', '.#..#', '....#'],
    parMoves: 9,
  },
  {
    id: 8,
    name: 'Garden Steps',
    biome: 'meadow',
    subtitle: 'Twin meadow blocks with a stepped garden notch',
    grid: ['...##', '.#.##', '.S..#', '.....', '...#.', '.....'],
    parMoves: 9,
  },
  {
    id: 9,
    name: 'Hedgerow Spiral',
    biome: 'meadow',
    subtitle: 'Thread the side lane without stranding a pocket',
    grid: ['#...S', '#.#..', '#...#', '....#', '.#..#', '....#'],
    parMoves: 11,
  },
  {
    id: 10,
    name: 'Meadow Mosaic',
    biome: 'meadow',
    subtitle: 'Sweep the outer lawn before entering the alcove',
    grid: ['.....#', 'S#....', '....#.', '....#.', '###.#.', '###...'],
    parMoves: 12,
  },

  // ======================== WORLD 3: ARCTIC FROST ========================
  {
    id: 11,
    name: 'Frost Crevasse',
    biome: 'frost',
    subtitle: 'Ice ridges carve narrow turning lanes',
    grid: ['##....', '...##.', '.####.', '..S##.', '.#....', '...###'],
    parMoves: 10,
  },
  {
    id: 12,
    name: 'Glacier Split',
    biome: 'frost',
    subtitle: 'Anchor your turns against three offset ice blocks',
    grid: ['##...', '...#.', '..#..', '....#', '.S...', '.....'],
    parMoves: 12,
  },
  {
    id: 13,
    name: 'Snowdrift Vault',
    biome: 'frost',
    subtitle: 'Every frozen corner needs a clean entry and exit',
    grid: ['...#..', '.#.#S.', '.#....', '....#.', '#...#.', '#.....'],
    parMoves: 12,
  },
  {
    id: 14,
    name: 'Iceberg Rings',
    biome: 'frost',
    subtitle: 'Unwind from the center before filling the lower shelf',
    grid: ['...###', '...###', '..S...', '......', '.##...', '......', '##....'],
    parMoves: 14,
  },
  {
    id: 15,
    name: 'Polar Labyrinth',
    biome: 'frost',
    subtitle: 'Pure Longcat mastery — 36 tiles, zero wasted turns',
    grid: ['.......', '.#####.', '.#.....', '.#.#...', '.#...#.', '..S.##.', '#......'],
    parMoves: 13,
  },

  // ======================== WORLD 4: SAKURA COURT ========================
  {
    id: 16,
    name: 'Plush Cushion',
    biome: 'sakura',
    subtitle: 'Pink Cushions halt your slide right on top of them',
    grid: ['.....', '.###S', '.####', '.#..#', '..O..'],
    parMoves: 8,
  },
  {
    id: 17,
    name: 'Tea Garden Pause',
    biome: 'sakura',
    subtitle: 'Brake on the cushion to pivot into the side lane',
    grid: ['.O....', '...###', '...###', '......', '##S...'],
    parMoves: 9,
  },
  {
    id: 18,
    name: 'Twin Pillows',
    biome: 'sakura',
    subtitle: 'Two cushions unlock mid-board pivots across 28 tiles',
    grid: ['#..O.', '.O...', '.....', '..#..', '.....', '....S'],
    parMoves: 12,
  },
  {
    id: 19,
    name: 'Lantern Courtyard',
    biome: 'sakura',
    subtitle: 'Use both cushions to escape tight courtyard walls',
    grid: ['##....', '.O..#.', '...S#.', '.O###.', '#.###.', '#.....'],
    parMoves: 11,
  },
  {
    id: 20,
    name: 'Blossom Pavilion',
    biome: 'sakura',
    subtitle: 'Thread three plush cushions through the pavilion wings',
    grid: ['..###S.', '.OO###.', '.#.....', '.######', 'O......', '.......'],
    parMoves: 11,
  },

  // ======================== WORLD 5: STARLIGHT ROOF ========================
  {
    id: 21,
    name: 'Starlight Warp',
    biome: 'twilight',
    subtitle: 'Portals warp your head to the matching ring and keep sliding',
    grid: ['S..#...', '...#.A.', '.A.#...', '...#...'],
    parMoves: 9,
  },
  {
    id: 22,
    name: 'Twin Rooftops',
    biome: 'twilight',
    subtitle: 'Finish the first roof before warping across the divide',
    grid: ['....#A...', 'S#A.#..#.', '....#....', '....#....'],
    parMoves: 13,
  },
  {
    id: 23,
    name: 'Constellation Relay',
    biome: 'twilight',
    subtitle: 'Warp back and forth through cyan and amber portals',
    grid: ['AB.S#....', '.#..#..A.', '....#.B#.', '....#....'],
    parMoves: 12,
  },
  {
    id: 24,
    name: 'Moonbeam Cushion',
    biome: 'twilight',
    subtitle: 'Catch your warp momentum on plush rooftop cushions',
    grid: ['S...#A...', '.O..#..#.', '.#A.#.O..', '....#....'],
    parMoves: 12,
  },
  {
    id: 25,
    name: 'Starlight Crest',
    biome: 'twilight',
    subtitle: 'Pillars, cushions, and dual portals — fill all 38 tiles!',
    grid: ['.S..#....', '.#A.#.B#.', '....#O...', '..B.#.A..', '....#....'],
    parMoves: 17,
  },
];

export interface CampaignLevelMeta {
  id: number;
  name: string;
  biome: BiomeId;
  subtitle: string;
  noUndo?: boolean;
  difficultyTag?: LevelDef['difficultyTag'];
  milestoneReward?: string;
}

const BIOME_CYCLE: BiomeId[] = ['peach', 'meadow', 'frost', 'sakura', 'twilight'];

const ADJECTIVES = [
  'Amber', 'Velvet', 'Crystal', 'Crimson', 'Silver',
  'Golden', 'Emerald', 'Cobalt', 'Lantern', 'Solar',
  'Lunar', 'Zenith', 'Jade', 'Saffron', 'Indigo',
];

const NOUNS = [
  'Corridor', 'Courtyard', 'Sanctum', 'Terrace', 'Maze',
  'Gallery', 'Bastion', 'Citadel', 'Pavilion', 'Cloister',
  'Labyrinth', 'Summit', 'Vault', 'Spire', 'Arcade',
];

export const CAMPAIGN_META: CampaignLevelMeta[] = Array.from(
  { length: TOTAL_CAMPAIGN_LEVELS },
  (_, idx) => {
    const id = idx + 1;
    const handcrafted = HANDCRAFTED_LEVELS.find((l) => l.id === id);
    if (handcrafted) {
      return {
        id: handcrafted.id,
        name: handcrafted.name,
        biome: handcrafted.biome,
        subtitle: handcrafted.subtitle ?? 'Fill every recessed tile without getting trapped',
      };
    }

    if (id === 50) {
      return {
        id: 50,
        name: 'Iron Paw Trial',
        biome: 'twilight',
        subtitle: 'HARD ROUND · NO UNDO! Plan every slide cleanly to earn the Iron Paw Crown.',
        noUndo: true,
        difficultyTag: 'HARD · NO UNDO',
        milestoneReward: 'Iron Paw Crown Face',
      };
    }

    if (id === 75) {
      return {
        id: 75,
        name: 'Obsidian Gauntlet',
        biome: 'frost',
        subtitle: 'VERY HARD · NO UNDO! Conquer this frozen cushion maze for the Cyber Visor.',
        noUndo: true,
        difficultyTag: 'VERY HARD · NO UNDO',
        milestoneReward: 'Cyber Visor Face',
      };
    }

    if (id === 100) {
      return {
        id: 100,
        name: 'Sovereign Grandmaster',
        biome: 'twilight',
        subtitle: 'LEVEL 100 FINALE · NO UNDO! Clear to unlock the Exclusive Sovereign Cat Skin & Halo.',
        noUndo: true,
        difficultyTag: 'FINALE · NO UNDO',
        milestoneReward: 'Exclusive Lv 100 Sovereign Skin & Halo',
      };
    }

    // Group 5 levels per biome across levels 26..100
    const biome = BIOME_CYCLE[Math.floor((id - 1) / 5) % BIOME_CYCLE.length];
    const adj = ADJECTIVES[(id * 3 + 7) % ADJECTIVES.length];
    const noun = NOUNS[(id * 5 + 2) % NOUNS.length];
    const tierNote =
      id >= 76
        ? 'Master-tier labyrinth — trace dead ends carefully'
        : id >= 51
          ? 'Expert-tier layout with tight stops'
          : 'Advanced multi-pillar stretch puzzle';

    return {
      id,
      name: `${adj} ${noun}`,
      biome,
      subtitle: tierNote,
    };
  },
);

const generatedLevelCache = new Map<number, LevelDef>();

/**
 * Returns the full solver-verified LevelDef for any campaign level 1..100.
 * Levels 1..25 are handcrafted; levels 26..100 are deterministically generated & cached on first load.
 */
export function getCampaignLevel(id: number): LevelDef {
  const clamped = Math.min(TOTAL_CAMPAIGN_LEVELS, Math.max(1, Math.floor(id)));
  const handcrafted = HANDCRAFTED_LEVELS.find((l) => l.id === clamped);
  if (handcrafted) return handcrafted;

  const cached = generatedLevelCache.get(clamped);
  if (cached) return cached;

  const meta = CAMPAIGN_META[clamped - 1];
  const level = generateSeededCampaignLevel(meta);
  generatedLevelCache.set(clamped, level);
  return level;
}

// Keep backwards-compatible export name for components that inspect handcrafted levels
export const CAMPAIGN_LEVELS = HANDCRAFTED_LEVELS;
