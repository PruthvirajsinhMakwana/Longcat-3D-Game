export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface CellPos {
  r: number;
  c: number;
}

export type TileKind = 'WALL' | 'FLOOR' | 'START' | 'CUSHION' | 'PORTAL_A' | 'PORTAL_B';

export type BiomeId = 'peach' | 'meadow' | 'frost' | 'sakura' | 'twilight';

export type CatSkinId =
  | 'golden'
  | 'calico'
  | 'tuxedo'
  | 'mochi'
  | 'matcha'
  | 'sakura_bloom'
  | 'midnight_star'
  | 'aurora_prism'
  | 'frost_crystal'
  | 'solar_ember'
  | 'cyber_pulse'
  | 'golden_lotus'
  | 'top_rank_emperor'
  | 'sovereign';

export type SkinAnimationType =
  | 'aurora'
  | 'ember'
  | 'cyber'
  | 'crystal'
  | 'lotus_shimmer'
  | 'champion'
  | 'sovereign_shimmer';

export type CatFaceId =
  | 'classic'
  | 'shades'
  | 'blush_bow'
  | 'starry'
  | 'ninja'
  | 'wizard_hat'
  | 'royal_monocle'
  | 'iron_crown'
  | 'cyber_visor'
  | 'angel_wings'
  | 'flame_crest'
  | 'champion_laurel'
  | 'sovereign_halo';

export type VoxelThemeId = 'biome' | 'wood' | 'ice' | 'neon' | 'marble' | 'obsidian';

export type CameraViewMode = 'classic' | 'diorama';

export type SwipeSensitivity = 'sensitive' | 'balanced' | 'firm';

export type GamePhase = 'TITLE' | 'PLAYING' | 'VICTORY' | 'TRAPPED';

export interface LevelDef {
  id: number;
  name: string;
  biome: BiomeId;
  /**
   * Grid notation:
   * '#' = solid wall / raised obstacle block
   * '.' = empty recessed floor tile to fill
   * 'S' = cat starting tile (filled at start)
   * 'O' = soft cushion stopper (halts slide right on this tile)
   * 'A' = paired portal A (must appear exactly twice)
   * 'B' = paired portal B (must appear exactly twice)
   */
  grid: string[];
  parMoves?: number;
  subtitle?: string;
  isProcedural?: boolean;
  isDaily?: boolean;
  dailyDateKey?: string;
  /** When true (e.g., Level 50, 75, 100 Iron Paw Trials), Undo is locked! */
  noUndo?: boolean;
  difficultyTag?: 'HARD · NO UNDO' | 'VERY HARD · NO UNDO' | 'FINALE · NO UNDO';
  milestoneReward?: string;
}

export interface ParsedLevel {
  def: LevelDef;
  rows: number;
  cols: number;
  tiles: TileKind[][];
  start: CellPos;
  playableCount: number;
  portals: {
    A: CellPos[];
    B: CellPos[];
  };
}

export interface SlideSegment {
  cells: CellPos[];
  teleportedFrom?: CellPos;
  teleportedTo?: CellPos;
  stoppedByCushion?: boolean;
}

export interface MoveRecord {
  direction: Direction;
  addedCells: CellPos[];
  segments: SlideSegment[];
  prevHead: CellPos;
  newHead: CellPos;
  stoppedByCushion: boolean;
  usedPortal: boolean;
}

export interface PuzzleState {
  path: CellPos[];
  /**
   * Breaks in visual continuity when a portal warp happens:
   * index `k` in `portalBreaks` means `path[k]` warped to `path[k+1]` (do not draw bridge between them).
   */
  portalBreaks: number[];
  occupied: Set<string>;
  head: CellPos;
  moves: MoveRecord[];
  status: 'PLAYING' | 'VICTORY' | 'TRAPPED';
  remainingGaps: number;
}

export interface HintResult {
  solvableFromCurrent: boolean;
  nextDirection?: Direction;
  solutionLength?: number;
  undoCountNeeded?: number;
  message: string;
}

export interface LevelProgress {
  completed: boolean;
  bestMoves: number;
  stars: number; // 1 to 3
}

export interface SavedData {
  unlockedLevel: number;
  currentLevelId: number;
  progress: Record<number, LevelProgress>;
  dailyProgress: Record<string, LevelProgress>;
  skin: CatSkinId;
  catFace: CatFaceId;
  voxelTheme: VoxelThemeId;
  cameraMode: CameraViewMode;
  swipeSensitivity: SwipeSensitivity;
  pawCoins: number;
  purchasedSkins: CatSkinId[];
  purchasedFaces: CatFaceId[];
  lastLoginClaimDate: string | null;
  loginStreakDay: number;
  totalLoginDays: number;
  unlockedLoginLotus: boolean;
  unlockedRankChampion: boolean;
  bestIndiaRank: number | null;
  bestStateRank: number | null;
  homePreviewBiome: BiomeId | null;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  weatherEnabled: boolean;
  endlessSolved: number;
  hasSeenDemo: boolean;
  showDpad: boolean;
  playerName: string;
  playerState: string;
}
