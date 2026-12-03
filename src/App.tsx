import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { DailyLoginModal } from './components/DailyLoginModal';
import { DemoTutorialModal } from './components/DemoTutorialModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseMenuModal } from './components/PauseMenuModal';
import { SettingsModal } from './components/SettingsModal';
import { StudioTab, ThemeModal } from './components/ThemeModal';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { audioEngine } from './game/audio';
import { BIOMES, CatSkinPalette } from './game/biomes';
import {
  CAT_FACE_ORDER,
  CatFaceDef,
  computeVictoryCoinReward,
  CosmeticUnlockContext,
  getCatFaceUnlockStatus,
  getNewlyUnlockedFaces,
  getNewlyUnlockedSkins,
  getSkinUnlockStatus,
  getUnlockedFaceIds,
} from './game/cosmetics';
import {
  applyDailyLoginClaim,
  DailyLoginRewardDay,
  getDailyLoginStatus,
} from './game/dailyLogin';
import {
  applyMove,
  createInitialState,
  generateDailyChallengeLevel,
  generateVerifiedLevel,
  getDailyPuzzleNumber,
  getRemainingGapCells,
  getSmartHint,
  getTodayDateKey,
  parseLevel,
  undoLastMove,
} from './game/engine';
import {
  computeLeaderboardScore,
  LeaderboardEntry,
  sanitizeIndianState,
  STARTER_INDIA_PLAYERS,
} from './game/indiaStates';
import { getCampaignLevel, TOTAL_CAMPAIGN_LEVELS } from './game/levels';
import { LongcatScene, ViewportInsets } from './game/scene/LongcatScene';
import { resolveAtmosphereProfile } from './game/scene/weatherSystem';
import {
  computeDailyStreak,
  loadSavedData,
  mergeSavedData,
  saveGameData,
} from './game/storage';
import {
  computePlayerStats,
  getNewlyUnlockedThemes,
  getThemeUnlockStatus,
  resolveEffectiveBoardVisuals,
  VoxelThemeDef,
} from './game/themes';
import {
  BiomeId,
  CameraViewMode,
  CatFaceId,
  CatSkinId,
  Direction,
  GamePhase,
  HintResult,
  LevelDef,
  ParsedLevel,
  PuzzleState,
  SavedData,
  SwipeSensitivity,
  VoxelThemeId,
} from './game/types';
import { auth, googleAuthProvider } from './lib/firebase';

type ActiveOverlay =
  | 'none'
  | 'pause'
  | 'settings'
  | 'levels'
  | 'studio'
  | 'rewards'
  | 'leaderboard'
  | 'tutorial';

function computeStars(moves: number, par?: number): number {
  if (!par) return 3;
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}

function isOrthogonal(a: Direction, b: Direction): boolean {
  const aHoriz = a === 'LEFT' || a === 'RIGHT';
  const bHoriz = b === 'LEFT' || b === 'RIGHT';
  return aHoriz !== bHoriz;
}

function buildCosmeticCtx(data: SavedData): CosmeticUnlockContext {
  return {
    purchasedSkins: data.purchasedSkins,
    purchasedFaces: data.purchasedFaces,
    unlockedRankChampion: data.unlockedRankChampion,
    unlockedLoginLotus: data.unlockedLoginLotus,
    bestIndiaRank: data.bestIndiaRank,
    bestStateRank: data.bestStateRank,
    loginStreakDay: data.loginStreakDay,
  };
}

function describeAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during Google sign-in. Check your connection and retry.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Google sign-in is not authorized for this domain yet.';
  }
  return 'Could not complete Google sign-in. Please try again.';
}

export default function App() {
  const [saved, setSaved] = useState<SavedData>(() => loadSavedData());
  const [phase, setPhase] = useState<GamePhase>('TITLE');

  // Single unified overlay state prevents conflicting/overlapping modals & blocks all gameplay input cleanly
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(() =>
    loadSavedData().hasSeenDemo ? 'none' : 'tutorial',
  );
  const [studioTab, setStudioTab] = useState<StudioTab>('faces');
  const [webglLost, setWebglLost] = useState(false);

  // Live UTC date key that automatically updates when UTC midnight rolls over (even if tab stays open)
  const [todayDateKey, setTodayDateKey] = useState<string>(() => getTodayDateKey());

  // Firebase Auth & Cloud Sync feedback state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authActionBusy, setAuthActionBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  // Active level definition (100 campaign levels, daily, or endless procedural)
  const initialLevelDef = useMemo(() => {
    const id = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, saved.currentLevelId || 1));
    return getCampaignLevel(id);
  }, []);

  const [levelDef, setLevelDef] = useState<LevelDef>(initialLevelDef);
  const [endlessDifficulty, setEndlessDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const endlessCounterRef = useRef(0);

  const parsedLevel: ParsedLevel = useMemo(() => parseLevel(levelDef), [levelDef]);
  const [puzzleState, setPuzzleState] = useState<PuzzleState>(() => createInitialState(parsedLevel));
  const [hint, setHint] = useState<HintResult | null>(null);
  const [lastStars, setLastStars] = useState(3);
  const [lastCoinsEarned, setLastCoinsEarned] = useState(0);
  const [newlyUnlockedThemes, setNewlyUnlockedThemes] = useState<VoxelThemeDef[]>([]);
  const [newlyUnlockedFaces, setNewlyUnlockedFaces] = useState<CatFaceDef[]>([]);
  const [newlyUnlockedSkins, setNewlyUnlockedSkins] = useState<CatSkinPalette[]>([]);

  // Refs so Three.js & keyboard listeners never tear down or see stale closures
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<LongcatScene | null>(null);
  const parsedLevelRef = useRef<ParsedLevel>(parsedLevel);
  const puzzleStateRef = useRef<PuzzleState>(puzzleState);
  const phaseRef = useRef<GamePhase>(phase);
  const activeOverlayRef = useRef<ActiveOverlay>(activeOverlay);
  const savedRef = useRef<SavedData>(saved);
  const authUserRef = useRef<User | null>(authUser);
  const todayDateKeyRef = useRef<string>(todayDateKey);
  const activeSlideDirRef = useRef<Direction | null>(null);
  const queuedDirectionRef = useRef<Direction | null>(null);

  parsedLevelRef.current = parsedLevel;
  puzzleStateRef.current = puzzleState;
  phaseRef.current = phase;
  activeOverlayRef.current = activeOverlay;
  savedRef.current = saved;
  authUserRef.current = authUser;
  todayDateKeyRef.current = todayDateKey;

  // Monitor UTC day rollover automatically (every 30s + on tab visibility/focus)
  useEffect(() => {
    const checkUtcDay = () => {
      const freshKey = getTodayDateKey();
      setTodayDateKey((prev) => (prev === freshKey ? prev : freshKey));
    };

    const intervalId = window.setInterval(checkUtcDay, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkUtcDay();
      }
    };
    window.addEventListener('focus', checkUtcDay);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkUtcDay);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const dailyPuzzleNumber = useMemo(() => getDailyPuzzleNumber(todayDateKey), [todayDateKey]);
  const dailyStreak = useMemo(
    () => computeDailyStreak(saved.dailyProgress, todayDateKey),
    [saved.dailyProgress, todayDateKey],
  );
  const dailyCompletedToday = Boolean(saved.dailyProgress[todayDateKey]?.completed);
  const dailyLoginStatus = useMemo(
    () => getDailyLoginStatus(saved, todayDateKey),
    [saved, todayDateKey],
  );

  const playerStats = useMemo(
    () => computePlayerStats(saved, dailyStreak),
    [saved, dailyStreak],
  );
  const cosmeticCtx = useMemo(() => buildCosmeticCtx(saved), [saved]);
  const unlockedFaceIds = useMemo(
    () => getUnlockedFaceIds(playerStats, cosmeticCtx),
    [playerStats, cosmeticCtx],
  );

  // Guard active cosmetics against locked states cleanly
  const activeVoxelTheme: VoxelThemeId = getThemeUnlockStatus(saved.voxelTheme, playerStats)
    .unlocked
    ? saved.voxelTheme
    : 'biome';

  const activeCatFace: CatFaceId = getCatFaceUnlockStatus(
    saved.catFace,
    playerStats,
    cosmeticCtx,
  ).unlocked
    ? saved.catFace
    : 'classic';

  const activeSkin: CatSkinId = getSkinUnlockStatus(
    saved.skin,
    playerStats,
    cosmeticCtx,
  ).unlocked
    ? saved.skin
    : 'golden';

  const activeVisualBiomeId: BiomeId =
    phase === 'TITLE' && saved.homePreviewBiome ? saved.homePreviewBiome : levelDef.biome;
  const currentBiome = BIOMES[activeVisualBiomeId];
  const effectiveVisuals = useMemo(
    () => resolveEffectiveBoardVisuals(currentBiome, activeVoxelTheme),
    [currentBiome, activeVoxelTheme],
  );
  const currentAtmosphere = useMemo(
    () => resolveAtmosphereProfile(currentBiome.id, activeVoxelTheme),
    [currentBiome.id, activeVoxelTheme],
  );

  // Persist save changes locally
  useEffect(() => {
    saveGameData(saved);
  }, [saved]);

  // Block canvas swipes & clear queued moves whenever any overlay is open or not actively playing
  useEffect(() => {
    const blocked = activeOverlay !== 'none' || phase !== 'PLAYING';
    sceneRef.current?.setInputBlocked(blocked);
    if (blocked) {
      queuedDirectionRef.current = null;
    }
  }, [activeOverlay, phase]);

  // Cloud save sync helper with explicit error & success feedback
  const syncProgressToCloud = useCallback(async (user: User, data: SavedData) => {
    setSyncing(true);
    setSyncError(null);
    try {
      const token = await user.getIdToken();
      const dateKey = todayDateKeyRef.current;
      const streak = computeDailyStreak(data.dailyProgress, dateKey);
      const stats = computePlayerStats(data, streak);
      const ctx = buildCosmeticCtx(data);
      const safeFace: CatFaceId = getCatFaceUnlockStatus(data.catFace, stats, ctx).unlocked
        ? data.catFace
        : 'classic';
      const safeSkin: CatSkinId = getSkinUnlockStatus(data.skin, stats, ctx).unlocked
        ? data.skin
        : 'golden';

      const res = await fetch('/api/me/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName: (data.playerName || user.displayName || 'Cat Player').trim(),
          state: sanitizeIndianState(data.playerState),
          skin: safeSkin,
          catFace: safeFace,
          highestLevel: stats.highestLevelCleared,
          totalSolved: stats.totalSolved,
          totalStars: stats.totalStars,
          dailyStreak: streak,
          clearedLv50: stats.clearedLv50,
          clearedLv100: stats.clearedLv100,
          savePayload: data,
        }),
      });

      if (!res.ok) {
        throw new Error(`Sync failed (${res.status})`);
      }
      setLastSyncedAt(Date.now());
    } catch (err) {
      console.error('Cloud sync failed:', err);
      setSyncError('Cloud sync could not reach server. Your local progress is safe — tap Sync Now to retry.');
    } finally {
      setSyncing(false);
    }
  }, []);

  // Evaluate India & State ranks and permanently grant Top-Rank Limited Champion rewards when qualified
  const handleRankEvaluated = useCallback(
    (indiaRank: number | null, stateRank: number | null) => {
      const prev = savedRef.current;
      const streak = computeDailyStreak(prev.dailyProgress, todayDateKeyRef.current);
      const stats = computePlayerStats(prev, streak);

      const qualifies =
        stats.totalSolved >= 1 &&
        ((indiaRank !== null && indiaRank <= 3) || stateRank === 1);

      const nextBestIndia =
        indiaRank !== null
          ? prev.bestIndiaRank === null
            ? indiaRank
            : Math.min(prev.bestIndiaRank, indiaRank)
          : prev.bestIndiaRank;
      const nextBestState =
        stateRank !== null
          ? prev.bestStateRank === null
            ? stateRank
            : Math.min(prev.bestStateRank, stateRank)
          : prev.bestStateRank;
      const nextUnlockedChampion = prev.unlockedRankChampion || qualifies;

      if (
        nextBestIndia === prev.bestIndiaRank &&
        nextBestState === prev.bestStateRank &&
        nextUnlockedChampion === prev.unlockedRankChampion
      ) {
        return;
      }

      const nextSaved: SavedData = {
        ...prev,
        bestIndiaRank: nextBestIndia,
        bestStateRank: nextBestState,
        unlockedRankChampion: nextUnlockedChampion,
      };
      savedRef.current = nextSaved;
      setSaved(nextSaved);

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [syncProgressToCloud],
  );

  // Background rank check so Top-Rank Limited skin unlocks automatically after victories or profile updates
  useEffect(() => {
    if (playerStats.totalSolved < 1) return;
    let cancelled = false;

    const evaluateRank = async () => {
      let baseEntries: LeaderboardEntry[] = STARTER_INDIA_PLAYERS;
      try {
        const res = await fetch('/api/leaderboard?state=ALL&limit=60');
        if (res.ok) {
          const payload = (await res.json()) as { entries?: LeaderboardEntry[] };
          if (Array.isArray(payload.entries) && payload.entries.length > 0) {
            baseEntries = payload.entries;
          }
        }
      } catch {
        // Fallback to starter rankings seamlessly
      }
      if (cancelled) return;

      const uid = authUserRef.current?.uid ?? 'local_you';
      const curSaved = savedRef.current;
      const curState = sanitizeIndianState(curSaved.playerState);
      const score = computeLeaderboardScore({
        totalSolved: playerStats.totalSolved,
        totalStars: playerStats.totalStars,
        highestLevel: Math.max(1, playerStats.highestLevelCleared),
        dailyStreak: playerStats.dailyStreak,
        clearedLv50: playerStats.clearedLv50,
        clearedLv100: playerStats.clearedLv100,
      });

      const selfRow: LeaderboardEntry = {
        uid,
        displayName: curSaved.playerName || 'You',
        country: 'India',
        state: curState,
        skin: curSaved.skin,
        catFace: curSaved.catFace,
        highestLevel: Math.max(1, playerStats.highestLevelCleared),
        totalSolved: playerStats.totalSolved,
        totalStars: playerStats.totalStars,
        dailyStreak: playerStats.dailyStreak,
        score,
        clearedLv50: playerStats.clearedLv50,
        clearedLv100: playerStats.clearedLv100,
        isCurrentUser: true,
      };

      const merged = [...baseEntries.filter((e) => e.uid !== uid), selfRow].sort(
        (a, b) =>
          b.score - a.score ||
          b.totalSolved - a.totalSolved ||
          b.highestLevel - a.highestLevel,
      );
      const indiaIdx = merged.findIndex((r) => r.uid === uid || r.isCurrentUser);
      const stateMerged = merged.filter((r) => r.state === curState);
      const stateIdx = stateMerged.findIndex((r) => r.uid === uid || r.isCurrentUser);

      handleRankEvaluated(
        indiaIdx >= 0 ? indiaIdx + 1 : null,
        stateIdx >= 0 ? stateIdx + 1 : null,
      );
    };

    void evaluateRank();
    return () => {
      cancelled = true;
    };
  }, [
    handleRankEvaluated,
    playerStats.clearedLv50,
    playerStats.clearedLv100,
    playerStats.dailyStreak,
    playerStats.highestLevelCleared,
    playerStats.totalSolved,
    playerStats.totalStars,
    saved.playerState,
  ]);

  // Listen to Firebase Auth state & merge cloud save on login
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      authUserRef.current = user;
      setAuthLoading(false);

      if (!user) {
        setSyncError(null);
        setLastSyncedAt(null);
        return;
      }

      try {
        setSyncing(true);
        setSyncError(null);
        const token = await user.getIdToken();
        const res = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          throw new Error(`Profile fetch failed (${res.status})`);
        }
        const payload = (await res.json()) as {
          exists?: boolean;
          player?: { displayName?: string; state?: string } | null;
          savePayload?: Partial<SavedData> | null;
        };

        const local = savedRef.current;
        const mergedBase =
          payload.exists && payload.savePayload
            ? mergeSavedData(local, payload.savePayload)
            : local;

        const resolvedName =
          mergedBase.playerName ||
          payload.player?.displayName ||
          user.displayName ||
          '';
        const resolvedState = sanitizeIndianState(
          mergedBase.playerState || payload.player?.state || 'Gujarat',
        );

        const finalSaved: SavedData = {
          ...mergedBase,
          playerName: resolvedName,
          playerState: resolvedState,
        };

        savedRef.current = finalSaved;
        setSaved(finalSaved);

        const mergedStreak = computeDailyStreak(finalSaved.dailyProgress, todayDateKeyRef.current);
        const mergedStats = computePlayerStats(finalSaved, mergedStreak);
        const mergedCtx = buildCosmeticCtx(finalSaved);
        if (getSkinUnlockStatus(finalSaved.skin, mergedStats, mergedCtx).unlocked) {
          sceneRef.current?.setSkin(finalSaved.skin);
        }
        if (getCatFaceUnlockStatus(finalSaved.catFace, mergedStats, mergedCtx).unlocked) {
          sceneRef.current?.setCatFace(finalSaved.catFace);
        }
        if (getThemeUnlockStatus(finalSaved.voxelTheme, mergedStats).unlocked) {
          sceneRef.current?.setVoxelTheme(finalSaved.voxelTheme);
        }
        sceneRef.current?.setSwipeSensitivity(finalSaved.swipeSensitivity);
        if (phaseRef.current === 'TITLE' && finalSaved.homePreviewBiome) {
          sceneRef.current?.setPreviewBiome(finalSaved.homePreviewBiome);
        }

        await syncProgressToCloud(user, finalSaved);
      } catch (err) {
        console.error('Failed to fetch cloud profile:', err);
        setSyncError('Signed in, but cloud profile sync failed. Tap Sync Now to retry.');
      } finally {
        setSyncing(false);
      }
    });

    return () => unsubscribe();
  }, [syncProgressToCloud]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthActionBusy(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        console.error('Google sign-in error:', err);
        setAuthError(describeAuthError(err));
      }
    } finally {
      setAuthActionBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthActionBusy(true);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign out error:', err);
      setAuthError('Could not sign out right now. Please try again.');
    } finally {
      setAuthActionBusy(false);
    }
  }, []);

  const handleUpdateProfile = useCallback(
    (name: string, state: string) => {
      const cleanName = name.trim().slice(0, 28);
      const cleanState = sanitizeIndianState(state);
      const nextSaved: SavedData = {
        ...savedRef.current,
        playerName: cleanName,
        playerState: cleanState,
      };
      savedRef.current = nextSaved;
      setSaved(nextSaved);

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [syncProgressToCloud],
  );

  const handleForceSync = useCallback(() => {
    if (authUserRef.current) {
      void syncProgressToCloud(authUserRef.current, savedRef.current);
    }
  }, [syncProgressToCloud]);

  const handleClearAuthError = useCallback(() => {
    setAuthError(null);
    setSyncError(null);
  }, []);

  const handleInsetsChange = useCallback((insets: ViewportInsets) => {
    sceneRef.current?.setPlayableViewportInsets(insets);
  }, []);

  // Sync audio biome & toggles
  useEffect(() => {
    audioEngine.setBiome(activeVisualBiomeId);
  }, [activeVisualBiomeId]);

  useEffect(() => {
    audioEngine.setMusicEnabled(saved.musicEnabled);
  }, [saved.musicEnabled]);

  useEffect(() => {
    audioEngine.setSfxEnabled(saved.sfxEnabled);
  }, [saved.sfxEnabled]);

  // Sync body background color to match active theme / biome seamlessly
  useEffect(() => {
    document.body.style.backgroundColor = effectiveVisuals.palette.groundHex;
  }, [effectiveVisuals.palette.groundHex]);

  const recordVictory = useCallback(
    (lvl: LevelDef, movesTaken: number) => {
      const stars = computeStars(movesTaken, lvl.parMoves);
      setLastStars(stars);

      const dateKey = todayDateKeyRef.current;
      const prev = savedRef.current;
      const beforeStreak = computeDailyStreak(prev.dailyProgress, dateKey);
      const beforeStats = computePlayerStats(prev, beforeStreak);

      let nextSaved: SavedData;
      let isFirstClear = true;
      if (lvl.isDaily && lvl.dailyDateKey) {
        const key = lvl.dailyDateKey;
        const existing = prev.dailyProgress[key];
        isFirstClear = !existing?.completed;
        const bestMoves = existing ? Math.min(existing.bestMoves, movesTaken) : movesTaken;
        const bestStars = existing ? Math.max(existing.stars, stars) : stars;
        nextSaved = {
          ...prev,
          dailyProgress: {
            ...prev.dailyProgress,
            [key]: {
              completed: true,
              bestMoves,
              stars: bestStars,
            },
          },
        };
      } else if (lvl.isProcedural) {
        isFirstClear = true;
        nextSaved = {
          ...prev,
          endlessSolved: prev.endlessSolved + 1,
        };
      } else {
        const existing = prev.progress[lvl.id];
        isFirstClear = !existing?.completed;
        const bestMoves = existing ? Math.min(existing.bestMoves, movesTaken) : movesTaken;
        const bestStars = existing ? Math.max(existing.stars, stars) : stars;
        const nextId = Math.min(TOTAL_CAMPAIGN_LEVELS, lvl.id + 1);
        nextSaved = {
          ...prev,
          unlockedLevel: Math.max(prev.unlockedLevel, nextId),
          currentLevelId: lvl.id,
          progress: {
            ...prev.progress,
            [lvl.id]: {
              completed: true,
              bestMoves,
              stars: bestStars,
            },
          },
        };
      }

      const afterStreak = computeDailyStreak(nextSaved.dailyProgress, dateKey);
      const coinsEarned = computeVictoryCoinReward(lvl, stars, isFirstClear, afterStreak);
      nextSaved = {
        ...nextSaved,
        pawCoins: prev.pawCoins + coinsEarned,
      };
      setLastCoinsEarned(coinsEarned);

      const afterStats = computePlayerStats(nextSaved, afterStreak);
      const nextCtx = buildCosmeticCtx(nextSaved);
      const unlockedThemesNow = getNewlyUnlockedThemes(beforeStats, afterStats);
      const unlockedFacesNow = getNewlyUnlockedFaces(beforeStats, afterStats, nextCtx);
      const unlockedSkinsNow = getNewlyUnlockedSkins(beforeStats, afterStats, nextCtx);

      savedRef.current = nextSaved;
      setSaved(nextSaved);
      setNewlyUnlockedThemes(unlockedThemesNow);
      setNewlyUnlockedFaces(unlockedFacesNow);
      setNewlyUnlockedSkins(unlockedSkinsNow);

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [syncProgressToCloud],
  );

  // Core slide executor: prevents accidental duplicate inputs during animations while still allowing crisp orthogonal L-turn buffering
  const attemptSlide = useCallback(
    (dir: Direction) => {
      if (phaseRef.current !== 'PLAYING' || activeOverlayRef.current !== 'none') {
        return;
      }
      const scene = sceneRef.current;
      if (!scene) return;

      audioEngine.unlock();

      if (scene.isAnimatingSlide()) {
        // Ignore duplicate same-direction taps/repeats; allow buffering a single deliberate orthogonal turn
        const activeDir = activeSlideDirRef.current;
        if (activeDir && isOrthogonal(activeDir, dir)) {
          queuedDirectionRef.current = dir;
        }
        return;
      }

      const level = parsedLevelRef.current;
      const state = puzzleStateRef.current;
      if (state.status !== 'PLAYING') return;

      const { nextState, move } = applyMove(level, state, dir);
      if (!move) {
        scene.triggerBump(dir);
        audioEngine.playBlockedBump();
        return;
      }

      setHint(null);
      scene.clearHint();
      activeSlideDirRef.current = dir;
      queuedDirectionRef.current = null;

      scene.animateSlide(state, move, () => {
        activeSlideDirRef.current = null;
        puzzleStateRef.current = nextState;
        setPuzzleState(nextState);

        if (nextState.status === 'VICTORY') {
          queuedDirectionRef.current = null;
          scene.syncPuzzleStateImmediate(nextState);
          scene.triggerVictoryConfetti();
          audioEngine.playVictory();
          recordVictory(level.def, nextState.moves.length);
          setPhase('VICTORY');
        } else if (nextState.status === 'TRAPPED') {
          queuedDirectionRef.current = null;
          scene.syncPuzzleStateImmediate(nextState);
          scene.showRemainingGaps(getRemainingGapCells(level, nextState));
          audioEngine.playTrapped();
          setPhase('TRAPPED');
        } else if (activeOverlayRef.current === 'none') {
          const buffered = queuedDirectionRef.current;
          queuedDirectionRef.current = null;
          if (buffered) {
            attemptSlide(buffered);
          }
        }
      });
    },
    [recordVictory],
  );

  // Mount Three.js WebGL scene ONCE inside isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const scene = new LongcatScene(
      mountEl,
      {
        onSwipe: (dir) => attemptSlide(dir),
        onTileStep: (count) => audioEngine.playSlideStep(count),
        onPortalWarp: () => audioEngine.playPortalWarp(),
        onSlideImpact: (isCushion, count) => {
          if (isCushion) audioEngine.playCushionBoing();
          else audioEngine.playWallThud(Math.min(1.2, 0.7 + count * 0.08));
        },
        onContextLostChange: (lost) => setWebglLost(lost),
      },
      activeSkin,
      activeVoxelTheme,
      saved.weatherEnabled,
      activeCatFace,
      saved.swipeSensitivity,
    );

    scene.setCameraMode(saved.cameraMode);
    scene.setTitleShowcase(true);
    scene.setInputBlocked(true);
    scene.loadLevel(parsedLevelRef.current, puzzleStateRef.current);
    if (saved.homePreviewBiome) {
      scene.setPreviewBiome(saved.homePreviewBiome);
    }
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // Mount strictly once!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load new level into scene whenever `levelDef` changes
  const isFirstLevelEffect = useRef(true);
  useEffect(() => {
    if (isFirstLevelEffect.current) {
      isFirstLevelEffect.current = false;
      return;
    }
    const fresh = createInitialState(parsedLevel);
    puzzleStateRef.current = fresh;
    setPuzzleState(fresh);
    setHint(null);
    setNewlyUnlockedThemes([]);
    setNewlyUnlockedFaces([]);
    setNewlyUnlockedSkins([]);
    activeSlideDirRef.current = null;
    queuedDirectionRef.current = null;
    if (phaseRef.current !== 'TITLE') {
      setPhase('PLAYING');
    }
    sceneRef.current?.loadLevel(parsedLevel, fresh);
  }, [parsedLevel]);

  // Sync title showcase camera state & Home 3D biome preview
  useEffect(() => {
    const isTitle = phase === 'TITLE';
    sceneRef.current?.setTitleShowcase(isTitle);
    if (isTitle && savedRef.current.homePreviewBiome) {
      sceneRef.current?.setPreviewBiome(savedRef.current.homePreviewBiome);
    }
  }, [phase]);

  // Overlay Navigation Helpers (clean, conflict-free modal transitions)
  const openOverlay = useCallback((overlay: ActiveOverlay) => {
    audioEngine.unlock();
    queuedDirectionRef.current = null;
    setActiveOverlay(overlay);
  }, []);

  const closeOverlay = useCallback(() => {
    setActiveOverlay('none');
  }, []);

  const handleOpenStudio = useCallback((tab: StudioTab = 'faces') => {
    audioEngine.unlock();
    queuedDirectionRef.current = null;
    setStudioTab(tab);
    setActiveOverlay('studio');
  }, []);

  const handleStartPlay = useCallback(() => {
    audioEngine.unlock();
    setActiveOverlay('none');
    setPhase('PLAYING');
    if (puzzleStateRef.current.status !== 'PLAYING') {
      const fresh = createInitialState(parsedLevelRef.current);
      puzzleStateRef.current = fresh;
      setPuzzleState(fresh);
      sceneRef.current?.loadLevel(parsedLevelRef.current, fresh);
    }
  }, []);

  const handleFinishDemo = useCallback((startPlaying: boolean) => {
    audioEngine.unlock();
    setActiveOverlay('none');
    setSaved((prev) => (prev.hasSeenDemo ? prev : { ...prev, hasSeenDemo: true }));
    if (startPlaying && phaseRef.current === 'TITLE') {
      setPhase('PLAYING');
    }
  }, []);

  const handleSelectHomeBiome = useCallback((biomeId: BiomeId) => {
    audioEngine.unlock();
    sceneRef.current?.setPreviewBiome(biomeId);
    audioEngine.playSlideStep(3);
    setSaved((prev) => ({ ...prev, homePreviewBiome: biomeId }));
  }, []);

  const handleClaimDailyLogin = useCallback((): DailyLoginRewardDay | null => {
    const prev = savedRef.current;
    const { nextSaved, claimedReward } = applyDailyLoginClaim(prev, todayDateKeyRef.current);
    if (!claimedReward) return null;

    audioEngine.unlock();
    audioEngine.playVictory();
    savedRef.current = nextSaved;
    setSaved(nextSaved);

    if (authUserRef.current) {
      void syncProgressToCloud(authUserRef.current, nextSaved);
    }
    return claimedReward;
  }, [syncProgressToCloud]);

  const handleEquipLotusSkin = useCallback(() => {
    const prev = savedRef.current;
    if (!prev.unlockedLoginLotus) {
      audioEngine.playBlockedBump();
      return;
    }
    audioEngine.unlock();
    const nextSaved: SavedData = { ...prev, skin: 'golden_lotus' };
    savedRef.current = nextSaved;
    setSaved(nextSaved);
    sceneRef.current?.setSkin('golden_lotus');
    audioEngine.playSlideStep(5);
    if (authUserRef.current) {
      void syncProgressToCloud(authUserRef.current, nextSaved);
    }
  }, [syncProgressToCloud]);

  const handleEquipChampionBundle = useCallback(() => {
    const prev = savedRef.current;
    if (!prev.unlockedRankChampion) {
      audioEngine.playBlockedBump();
      return;
    }
    audioEngine.unlock();
    const nextSaved: SavedData = {
      ...prev,
      skin: 'top_rank_emperor',
      catFace: 'champion_laurel',
    };
    savedRef.current = nextSaved;
    setSaved(nextSaved);
    sceneRef.current?.setSkin('top_rank_emperor');
    sceneRef.current?.setCatFace('champion_laurel');
    audioEngine.playVictory();
    if (authUserRef.current) {
      void syncProgressToCloud(authUserRef.current, nextSaved);
    }
  }, [syncProgressToCloud]);

  const handleSelectCampaignLevel = useCallback(
    (levelId: number) => {
      audioEngine.unlock();
      const clampedId = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, levelId));
      const target = getCampaignLevel(clampedId);
      setActiveOverlay('none');
      setPhase('PLAYING');
      setSaved((prev) => ({ ...prev, currentLevelId: clampedId }));

      if (target.id === levelDef.id && !levelDef.isProcedural && !levelDef.isDaily) {
        const parsed = parseLevel(target);
        const fresh = createInitialState(parsed);
        puzzleStateRef.current = fresh;
        setPuzzleState(fresh);
        setHint(null);
        sceneRef.current?.loadLevel(parsed, fresh);
      } else {
        setLevelDef(target);
      }
    },
    [levelDef.id, levelDef.isDaily, levelDef.isProcedural],
  );

  const handleStartDaily = useCallback(
    (dateKey?: string) => {
      const targetKey = dateKey ?? todayDateKeyRef.current;
      audioEngine.unlock();
      const dailyLevel = generateDailyChallengeLevel(targetKey);
      setActiveOverlay('none');
      setPhase('PLAYING');

      if (levelDef.isDaily && levelDef.dailyDateKey === targetKey) {
        const parsed = parseLevel(dailyLevel);
        const fresh = createInitialState(parsed);
        puzzleStateRef.current = fresh;
        setPuzzleState(fresh);
        setHint(null);
        sceneRef.current?.loadLevel(parsed, fresh);
      } else {
        setLevelDef(dailyLevel);
      }
    },
    [levelDef.dailyDateKey, levelDef.isDaily],
  );

  const handleStartEndless = useCallback(
    (difficulty: 'easy' | 'medium' | 'hard' = endlessDifficulty) => {
      audioEngine.unlock();
      setEndlessDifficulty(difficulty);
      endlessCounterRef.current += 1;
      const generated = generateVerifiedLevel(difficulty, endlessCounterRef.current);
      setActiveOverlay('none');
      setPhase('PLAYING');
      setLevelDef(generated);
    },
    [endlessDifficulty],
  );

  const handleRestart = useCallback(() => {
    audioEngine.unlock();
    activeSlideDirRef.current = null;
    queuedDirectionRef.current = null;
    setActiveOverlay('none');
    const fresh = createInitialState(parsedLevelRef.current);
    puzzleStateRef.current = fresh;
    setPuzzleState(fresh);
    setHint(null);
    setNewlyUnlockedThemes([]);
    setNewlyUnlockedFaces([]);
    setNewlyUnlockedSkins([]);
    setPhase('PLAYING');
    sceneRef.current?.clearGapHighlights();
    sceneRef.current?.syncPuzzleStateImmediate(fresh);
    audioEngine.playUndo();
  }, []);

  const handleReturnHome = useCallback(() => {
    audioEngine.unlock();
    activeSlideDirRef.current = null;
    queuedDirectionRef.current = null;
    setActiveOverlay('none');
    setPhase('TITLE');
  }, []);

  // Strict No-Undo enforcement for Boss Trials (Level 50, Level 75, Level 100)
  const handleUndoMultiple = useCallback((count: number) => {
    audioEngine.unlock();
    activeSlideDirRef.current = null;
    queuedDirectionRef.current = null;
    const level = parsedLevelRef.current;

    if (level.def.noUndo) {
      audioEngine.playBlockedBump();
      return;
    }

    let cur = puzzleStateRef.current;
    if (cur.moves.length === 0) return;

    const steps = Math.min(count, cur.moves.length);
    for (let i = 0; i < steps; i++) {
      cur = undoLastMove(level, cur);
    }

    puzzleStateRef.current = cur;
    setPuzzleState(cur);
    setHint(null);
    setPhase('PLAYING');
    sceneRef.current?.clearGapHighlights();
    sceneRef.current?.syncPuzzleStateImmediate(cur);
    audioEngine.playUndo();
  }, []);

  const handleUndo = useCallback(() => {
    handleUndoMultiple(1);
  }, [handleUndoMultiple]);

  const handleRequestHint = useCallback(() => {
    audioEngine.unlock();
    const level = parsedLevelRef.current;
    const state = puzzleStateRef.current;
    if (state.status !== 'PLAYING') return;

    const res = getSmartHint(level, state);
    setHint(res);

    if (res.solvableFromCurrent && res.nextDirection) {
      sceneRef.current?.showHintDirection(state.head, res.nextDirection);
      audioEngine.playSlideStep(4);
    } else {
      sceneRef.current?.clearHint();
      audioEngine.playBlockedBump();
    }
  }, []);

  const handleNextAfterVictory = useCallback(() => {
    audioEngine.unlock();
    if (levelDef.isDaily || levelDef.isProcedural) {
      handleStartEndless(endlessDifficulty);
      return;
    }
    if (levelDef.id < TOTAL_CAMPAIGN_LEVELS) {
      handleSelectCampaignLevel(levelDef.id + 1);
    } else {
      handleStartEndless('hard');
    }
  }, [endlessDifficulty, handleSelectCampaignLevel, handleStartEndless, levelDef]);

  const handleChangeSkin = useCallback(
    (skin: CatSkinId) => {
      if (!getSkinUnlockStatus(skin, playerStats, buildCosmeticCtx(savedRef.current)).unlocked) {
        audioEngine.playBlockedBump();
        return;
      }
      audioEngine.unlock();
      const nextSaved: SavedData = { ...savedRef.current, skin };
      savedRef.current = nextSaved;
      setSaved(nextSaved);
      sceneRef.current?.setSkin(skin);
      audioEngine.playSlideStep(2);

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [playerStats, syncProgressToCloud],
  );

  const handleChangeCatFace = useCallback(
    (faceId: CatFaceId) => {
      if (
        !getCatFaceUnlockStatus(faceId, playerStats, buildCosmeticCtx(savedRef.current)).unlocked
      ) {
        audioEngine.playBlockedBump();
        return;
      }
      audioEngine.unlock();
      const nextSaved: SavedData = { ...savedRef.current, catFace: faceId };
      savedRef.current = nextSaved;
      setSaved(nextSaved);
      sceneRef.current?.setCatFace(faceId);
      audioEngine.playSlideStep(4);

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [playerStats, syncProgressToCloud],
  );

  const handlePurchaseSkin = useCallback(
    (skinId: CatSkinId) => {
      const prev = savedRef.current;
      const status = getSkinUnlockStatus(skinId, playerStats, buildCosmeticCtx(prev));
      const price = status.coinPrice ?? 0;
      if (status.unlocked || price <= 0 || prev.pawCoins < price) {
        audioEngine.playBlockedBump();
        return;
      }
      audioEngine.unlock();
      const nextSaved: SavedData = {
        ...prev,
        pawCoins: prev.pawCoins - price,
        purchasedSkins: Array.from(new Set([...prev.purchasedSkins, skinId])),
        skin: skinId,
      };
      savedRef.current = nextSaved;
      setSaved(nextSaved);
      sceneRef.current?.setSkin(skinId);
      audioEngine.playVictory();

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [playerStats, syncProgressToCloud],
  );

  const handlePurchaseFace = useCallback(
    (faceId: CatFaceId) => {
      const prev = savedRef.current;
      const status = getCatFaceUnlockStatus(faceId, playerStats, buildCosmeticCtx(prev));
      const price = status.coinPrice ?? 0;
      if (status.unlocked || price <= 0 || prev.pawCoins < price) {
        audioEngine.playBlockedBump();
        return;
      }
      audioEngine.unlock();
      const nextSaved: SavedData = {
        ...prev,
        pawCoins: prev.pawCoins - price,
        purchasedFaces: Array.from(new Set([...prev.purchasedFaces, faceId])),
        catFace: faceId,
      };
      savedRef.current = nextSaved;
      setSaved(nextSaved);
      sceneRef.current?.setCatFace(faceId);
      audioEngine.playVictory();

      if (authUserRef.current) {
        void syncProgressToCloud(authUserRef.current, nextSaved);
      }
    },
    [playerStats, syncProgressToCloud],
  );

  const handleChangeSwipeSensitivity = useCallback((mode: SwipeSensitivity) => {
    audioEngine.unlock();
    sceneRef.current?.setSwipeSensitivity(mode);
    setSaved((prev) => ({ ...prev, swipeSensitivity: mode }));
    audioEngine.playSlideStep(3);
  }, []);

  const handleChangeVoxelTheme = useCallback(
    (themeId: VoxelThemeId) => {
      if (!getThemeUnlockStatus(themeId, playerStats).unlocked) {
        audioEngine.playBlockedBump();
        return;
      }
      audioEngine.unlock();
      setSaved((prev) => ({ ...prev, voxelTheme: themeId }));
      sceneRef.current?.setVoxelTheme(themeId);
      audioEngine.playSlideStep(5);
    },
    [playerStats],
  );

  const handleToggleCamera = useCallback(() => {
    setSaved((prev) => {
      const nextMode: CameraViewMode = prev.cameraMode === 'classic' ? 'diorama' : 'classic';
      sceneRef.current?.setCameraMode(nextMode);
      return { ...prev, cameraMode: nextMode };
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    audioEngine.unlock();
    setSaved((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  }, []);

  const handleToggleSfx = useCallback(() => {
    audioEngine.unlock();
    setSaved((prev) => ({ ...prev, sfxEnabled: !prev.sfxEnabled }));
  }, []);

  const handleToggleWeather = useCallback(() => {
    setSaved((prev) => {
      const next = !prev.weatherEnabled;
      sceneRef.current?.setWeatherEnabled(next);
      return { ...prev, weatherEnabled: next };
    });
  }, []);

  const handleToggleDpad = useCallback(() => {
    audioEngine.unlock();
    setSaved((prev) => ({ ...prev, showDpad: !prev.showDpad }));
  }, []);

  // Unified Keyboard Controls: strictly blocks ALL gameplay controls whenever ANY menu/settings/modal is open!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      const key = e.key.toLowerCase();

      // Any open overlay intercepts Escape and blocks all gameplay keys
      if (activeOverlayRef.current !== 'none') {
        if (key === 'escape') {
          e.preventDefault();
          if (activeOverlayRef.current === 'tutorial') {
            handleFinishDemo(false);
          } else {
            setActiveOverlay('none');
          }
        }
        return;
      }

      if (phaseRef.current === 'TITLE') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          handleStartPlay();
        }
        return;
      }

      if (phaseRef.current === 'VICTORY') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          handleNextAfterVictory();
        } else if (key === 'r') {
          e.preventDefault();
          handleRestart();
        } else if (key === 'escape') {
          e.preventDefault();
          setActiveOverlay('pause');
        }
        return;
      }

      // Gameplay shortcuts (only when PLAYING or TRAPPED and no overlay is open)
      if (key === 'escape') {
        e.preventDefault();
        setActiveOverlay('pause');
        return;
      }

      if (key === 'z' || key === 'backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        handleRestart();
        return;
      }
      if (key === 'h') {
        e.preventDefault();
        handleRequestHint();
        return;
      }
      if (key === 'v') {
        e.preventDefault();
        handleToggleCamera();
        return;
      }
      if (key === 'm') {
        e.preventDefault();
        handleToggleMusic();
        return;
      }

      // Prevent key-repeat from flooding slides while holding an arrow/WASD key
      if (e.repeat) return;

      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        attemptSlide('UP');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        attemptSlide('DOWN');
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        attemptSlide('LEFT');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        attemptSlide('RIGHT');
      }
    };

    const handleBlur = () => {
      queuedDirectionRef.current = null;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleBlur);
    };
  }, [
    attemptSlide,
    handleFinishDemo,
    handleNextAfterVictory,
    handleRequestHint,
    handleRestart,
    handleStartPlay,
    handleToggleCamera,
    handleToggleMusic,
    handleUndo,
  ]);

  const completedCampaignCount = useMemo(
    () => Object.values(saved.progress).filter((p) => p.completed).length,
    [saved.progress],
  );

  const authUserSummary = useMemo(
    () =>
      authUser
        ? {
            uid: authUser.uid,
            email: authUser.email,
            displayName: authUser.displayName,
          }
        : null,
    [authUser],
  );

  const filledCount = parsedLevel.playableCount - puzzleState.remainingGaps;

  return (
    <div className="app-viewport-root fixed inset-0 h-[100dvh] w-full overflow-hidden">
      {/* Isolated full-bleed Three.js WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-[100dvh] w-full" />

      {/* Graceful WebGL Context Loss Fallback */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2438]/90 p-6 text-center text-white">
          <div className="max-w-sm rounded-2xl border border-white/20 bg-[#3B3350] p-6">
            <h2 className="font-display text-xl font-bold">Restoring 3D View</h2>
            <p className="mt-2 text-sm text-white/80">
              WebGL graphics context paused. Reload or wait a moment to resume your puzzle.
            </p>
          </div>
        </div>
      )}

      {/* Home Screen Overlay */}
      {phase === 'TITLE' && activeOverlay === 'none' && (
        <TitleScreen
          palette={effectiveVisuals.palette}
          activeBiomeId={activeVisualBiomeId}
          biomeLabel={currentBiome.label}
          atmosphereLabel={currentAtmosphere.label}
          completedCount={completedCampaignCount}
          totalLevels={TOTAL_CAMPAIGN_LEVELS}
          totalStars={playerStats.totalStars}
          pawCoins={saved.pawCoins}
          resumeLevelId={saved.currentLevelId}
          dailyPuzzleNumber={dailyPuzzleNumber}
          dailyCompletedToday={dailyCompletedToday}
          dailyStreak={dailyStreak}
          dailyLoginCanClaim={dailyLoginStatus.canClaimToday}
          dailyLoginDay={dailyLoginStatus.activeDay}
          unlockedFacesCount={unlockedFaceIds.length}
          totalFacesCount={CAT_FACE_ORDER.length}
          unlockedRankChampion={saved.unlockedRankChampion}
          bestIndiaRank={saved.bestIndiaRank}
          bestStateRank={saved.bestStateRank}
          playerState={saved.playerState}
          musicEnabled={saved.musicEnabled}
          sfxEnabled={saved.sfxEnabled}
          weatherEnabled={saved.weatherEnabled}
          onSelectHomeBiome={handleSelectHomeBiome}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onToggleWeather={handleToggleWeather}
          onStartPlay={handleStartPlay}
          onStartDaily={() => handleStartDaily(todayDateKey)}
          onOpenDailyLogin={() => openOverlay('rewards')}
          onOpenLevels={() => openOverlay('levels')}
          onOpenStudio={() => handleOpenStudio('faces')}
          onOpenLeaderboard={() => openOverlay('leaderboard')}
          onOpenDemo={() => openOverlay('tutorial')}
          onStartEndless={() => handleStartEndless('medium')}
          onInsetsChange={handleInsetsChange}
        />
      )}

      {/* Active Gameplay HUD */}
      {phase !== 'TITLE' && (
        <GameHud
          levelDef={levelDef}
          visuals={effectiveVisuals}
          puzzleState={puzzleState}
          totalTiles={parsedLevel.playableCount}
          hint={hint}
          cameraMode={saved.cameraMode}
          showDpad={saved.showDpad}
          dailyLoginCanClaim={dailyLoginStatus.canClaimToday}
          onSwipeDirection={attemptSlide}
          onOpenPause={() => openOverlay('pause')}
          onOpenSettings={() => openOverlay('settings')}
          onToggleCamera={handleToggleCamera}
          onUndo={handleUndo}
          onUndoMultiple={handleUndoMultiple}
          onRestart={handleRestart}
          onRequestHint={handleRequestHint}
          onInsetsChange={handleInsetsChange}
        />
      )}

      {/* Victory Card (only shown when no modal is stacked above it) */}
      {phase === 'VICTORY' && activeOverlay === 'none' && (
        <VictoryModal
          levelDef={levelDef}
          movesCount={puzzleState.moves.length}
          totalTiles={parsedLevel.playableCount}
          starsEarned={lastStars}
          coinsEarned={lastCoinsEarned}
          pawCoinsTotal={saved.pawCoins}
          dailyStreak={dailyStreak}
          hasNextCampaignLevel={
            !levelDef.isDaily && !levelDef.isProcedural && levelDef.id < TOTAL_CAMPAIGN_LEVELS
          }
          newlyUnlockedThemes={newlyUnlockedThemes}
          newlyUnlockedFaces={newlyUnlockedFaces}
          newlyUnlockedSkins={newlyUnlockedSkins}
          activeTheme={activeVoxelTheme}
          activeCatFace={activeCatFace}
          activeSkin={activeSkin}
          onEquipTheme={handleChangeVoxelTheme}
          onEquipFace={handleChangeCatFace}
          onEquipSkin={handleChangeSkin}
          onNext={handleNextAfterVictory}
          onReplay={handleRestart}
          onOpenLevels={() => openOverlay('levels')}
          onOpenLeaderboard={() => openOverlay('leaderboard')}
        />
      )}

      {/* Unified Pause Menu */}
      {activeOverlay === 'pause' && (
        <PauseMenuModal
          levelDef={levelDef}
          movesCount={puzzleState.moves.length}
          filledCount={filledCount}
          totalTiles={parsedLevel.playableCount}
          dailyLoginCanClaim={dailyLoginStatus.canClaimToday}
          onResume={closeOverlay}
          onRestart={handleRestart}
          onOpenLevels={() => openOverlay('levels')}
          onOpenStudio={() => handleOpenStudio('faces')}
          onOpenSettings={() => openOverlay('settings')}
          onOpenRewards={() => openOverlay('rewards')}
          onOpenLeaderboard={() => openOverlay('leaderboard')}
          onOpenTutorial={() => openOverlay('tutorial')}
          onReturnHome={handleReturnHome}
        />
      )}

      {/* Dedicated Settings & Quick Style Modal */}
      {activeOverlay === 'settings' && (
        <SettingsModal
          levelDef={levelDef}
          visuals={effectiveVisuals}
          atmosphereLabel={currentAtmosphere.label}
          skin={activeSkin}
          voxelTheme={activeVoxelTheme}
          pawCoins={saved.pawCoins}
          cosmeticCtx={cosmeticCtx}
          stats={playerStats}
          cameraMode={saved.cameraMode}
          swipeSensitivity={saved.swipeSensitivity}
          musicEnabled={saved.musicEnabled}
          sfxEnabled={saved.sfxEnabled}
          weatherEnabled={saved.weatherEnabled}
          showDpad={saved.showDpad}
          onChangeSkin={handleChangeSkin}
          onChangeTheme={handleChangeVoxelTheme}
          onChangeSwipeSensitivity={handleChangeSwipeSensitivity}
          onToggleCamera={handleToggleCamera}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onToggleWeather={handleToggleWeather}
          onToggleDpad={handleToggleDpad}
          onOpenStudio={handleOpenStudio}
          onStartDaily={() => handleStartDaily(todayDateKey)}
          onNewEndless={() => handleStartEndless(endlessDifficulty)}
          onClose={closeOverlay}
        />
      )}

      {/* 7-Day Daily Rewards Calendar */}
      {activeOverlay === 'rewards' && (
        <DailyLoginModal
          status={dailyLoginStatus}
          pawCoins={saved.pawCoins}
          unlockedLoginLotus={saved.unlockedLoginLotus}
          activeSkin={activeSkin}
          onClaimToday={handleClaimDailyLogin}
          onEquipLotusSkin={handleEquipLotusSkin}
          onOpenStudio={() => handleOpenStudio('skins')}
          onClose={closeOverlay}
        />
      )}

      {/* 100-Level Selector, Boss Trials (50/75/100), Daily & Endless */}
      {activeOverlay === 'levels' && (
        <LevelSelectModal
          currentLevelId={levelDef.id}
          currentDailyKey={levelDef.isDaily ? levelDef.dailyDateKey : undefined}
          todayDateKey={todayDateKey}
          dailyStreak={dailyStreak}
          progress={saved.progress}
          dailyProgress={saved.dailyProgress}
          endlessSolved={saved.endlessSolved}
          onSelectLevel={handleSelectCampaignLevel}
          onSelectDaily={handleStartDaily}
          onStartEndless={handleStartEndless}
          onOpenDemo={() => openOverlay('tutorial')}
          onReturnTitle={handleReturnHome}
          onClose={closeOverlay}
        />
      )}

      {/* Cat Studio (Faces, Skins, Boards) */}
      {activeOverlay === 'studio' && (
        <ThemeModal
          initialTab={studioTab}
          activeTheme={activeVoxelTheme}
          activeSkin={activeSkin}
          activeCatFace={activeCatFace}
          pawCoins={saved.pawCoins}
          cosmeticCtx={cosmeticCtx}
          stats={playerStats}
          onSelectTheme={handleChangeVoxelTheme}
          onSelectSkin={handleChangeSkin}
          onSelectCatFace={handleChangeCatFace}
          onPurchaseSkin={handlePurchaseSkin}
          onPurchaseFace={handlePurchaseFace}
          onOpenLeaderboard={() => openOverlay('leaderboard')}
          onOpenDailyLogin={() => openOverlay('rewards')}
          onClose={closeOverlay}
        />
      )}

      {/* All-India & State Leaderboard */}
      {activeOverlay === 'leaderboard' && (
        <LeaderboardModal
          authUser={authUserSummary}
          authLoading={authLoading}
          authActionBusy={authActionBusy}
          authError={authError}
          syncing={syncing}
          syncError={syncError}
          lastSyncedAt={lastSyncedAt}
          playerName={saved.playerName}
          playerState={saved.playerState}
          skin={activeSkin}
          catFace={activeCatFace}
          unlockedRankChampion={saved.unlockedRankChampion}
          stats={playerStats}
          onRankEvaluated={handleRankEvaluated}
          onEquipChampionBundle={handleEquipChampionBundle}
          onUpdateProfile={handleUpdateProfile}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onForceSync={handleForceSync}
          onClearAuthError={handleClearAuthError}
          onClose={closeOverlay}
        />
      )}

      {/* Interactive Playable Onboarding Tutorial */}
      {activeOverlay === 'tutorial' && (
        <DemoTutorialModal
          isFirstVisit={!saved.hasSeenDemo}
          onComplete={() => handleFinishDemo(true)}
          onSkip={() => handleFinishDemo(false)}
        />
      )}
      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
