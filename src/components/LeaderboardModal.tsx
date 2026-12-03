import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Crown,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Shield,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { CAT_SKINS } from '../game/biomes';
import {
  computeLeaderboardScore,
  FEATURED_STATES,
  INDIAN_STATES,
  LeaderboardEntry,
  STARTER_INDIA_PLAYERS,
} from '../game/indiaStates';
import { PlayerProgressStats } from '../game/themes';
import { CatFaceId, CatSkinId } from '../game/types';
import { ModalShell } from './ModalShell';

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface LeaderboardModalProps {
  authUser: AuthUserSummary | null;
  authLoading: boolean;
  authActionBusy: boolean;
  authError: string | null;
  syncing: boolean;
  syncError: string | null;
  lastSyncedAt: number | null;
  playerName: string;
  playerState: string;
  skin: CatSkinId;
  catFace: CatFaceId;
  unlockedRankChampion: boolean;
  stats: PlayerProgressStats;
  onRankEvaluated: (indiaRank: number | null, stateRank: number | null) => void;
  onEquipChampionBundle: () => void;
  onUpdateProfile: (name: string, state: string) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onForceSync: () => void;
  onClearAuthError: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  authUser,
  authLoading,
  authActionBusy,
  authError,
  syncing,
  syncError,
  lastSyncedAt,
  playerName,
  playerState,
  skin,
  catFace,
  unlockedRankChampion,
  stats,
  onRankEvaluated,
  onEquipChampionBundle,
  onUpdateProfile,
  onSignInGoogle,
  onSignOut,
  onForceSync,
  onClearAuthError,
  onClose,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [allIndiaEntries, setAllIndiaEntries] = useState<LeaderboardEntry[]>(STARTER_INDIA_PLAYERS);
  const [entries, setEntries] = useState<LeaderboardEntry[]>(STARTER_INDIA_PLAYERS);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [draftName, setDraftName] = useState(playerName || authUser?.displayName || '');
  const [draftState, setDraftState] = useState(playerState || 'Gujarat');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDraftName(playerName || authUser?.displayName || '');
  }, [playerName, authUser?.displayName]);

  useEffect(() => {
    setDraftState(playerState || 'Gujarat');
  }, [playerState]);

  const fetchBoard = async (stateFilter: string) => {
    setLoadingList(true);
    setListError(null);
    try {
      const qs = new URLSearchParams({ state: stateFilter, limit: '60' });
      const res = await fetch(`/api/leaderboard?${qs.toString()}`);
      if (!res.ok) {
        throw new Error('Could not load rankings');
      }
      const data = (await res.json()) as { entries?: LeaderboardEntry[] };
      const resolved =
        Array.isArray(data.entries) && data.entries.length > 0
          ? data.entries
          : stateFilter === 'ALL'
            ? STARTER_INDIA_PLAYERS
            : STARTER_INDIA_PLAYERS.filter((p) => p.state === stateFilter);
      setEntries(resolved);
      if (stateFilter === 'ALL') {
        setAllIndiaEntries(resolved);
      }
    } catch {
      const fallback =
        stateFilter === 'ALL'
          ? STARTER_INDIA_PLAYERS
          : STARTER_INDIA_PLAYERS.filter((p) => p.state === stateFilter);
      setEntries(fallback);
      if (stateFilter === 'ALL') {
        setAllIndiaEntries(fallback);
      }
      setListError('Live server unavailable — showing regional rankings. Tap Refresh to retry.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void fetchBoard(selectedFilter);
  }, [selectedFilter]);

  const localScore = useMemo(
    () =>
      computeLeaderboardScore({
        totalSolved: stats.totalSolved,
        totalStars: stats.totalStars,
        highestLevel: Math.max(1, stats.highestLevelCleared),
        dailyStreak: stats.dailyStreak,
        clearedLv50: stats.clearedLv50,
        clearedLv100: stats.clearedLv100,
      }),
    [stats],
  );

  const selfEntry: LeaderboardEntry = useMemo(
    () => ({
      uid: authUser?.uid ?? 'local_you',
      displayName: (draftName || playerName || authUser?.displayName || 'You').trim(),
      country: 'India',
      state: draftState || playerState || 'Gujarat',
      skin,
      catFace,
      highestLevel: Math.max(1, stats.highestLevelCleared),
      totalSolved: stats.totalSolved,
      totalStars: stats.totalStars,
      dailyStreak: stats.dailyStreak,
      score: localScore,
      clearedLv50: stats.clearedLv50,
      clearedLv100: stats.clearedLv100,
      isCurrentUser: true,
    }),
    [
      authUser?.displayName,
      authUser?.uid,
      catFace,
      draftName,
      draftState,
      localScore,
      playerName,
      playerState,
      skin,
      stats,
    ],
  );

  const rankedRows = useMemo(() => {
    const cleanList = entries.filter((e) => e.uid !== selfEntry.uid);
    const shouldIncludeSelf = selectedFilter === 'ALL' || selectedFilter === selfEntry.state;
    const combined = shouldIncludeSelf ? [...cleanList, selfEntry] : cleanList;
    combined.sort(
      (a, b) =>
        b.score - a.score ||
        b.totalSolved - a.totalSolved ||
        b.highestLevel - a.highestLevel,
    );
    return combined;
  }, [entries, selectedFilter, selfEntry]);

  const { liveIndiaRank, liveStateRank } = useMemo(() => {
    const cleanAll = allIndiaEntries.filter((e) => e.uid !== selfEntry.uid);
    const mergedIndia = [...cleanAll, selfEntry].sort(
      (a, b) =>
        b.score - a.score ||
        b.totalSolved - a.totalSolved ||
        b.highestLevel - a.highestLevel,
    );
    const iIdx = mergedIndia.findIndex((r) => r.uid === selfEntry.uid || r.isCurrentUser);
    const mergedState = mergedIndia.filter((r) => r.state === selfEntry.state);
    const sIdx = mergedState.findIndex((r) => r.uid === selfEntry.uid || r.isCurrentUser);
    return {
      liveIndiaRank: iIdx >= 0 ? iIdx + 1 : null,
      liveStateRank: sIdx >= 0 ? sIdx + 1 : null,
    };
  }, [allIndiaEntries, selfEntry]);

  useEffect(() => {
    if (!loadingList) {
      onRankEvaluated(liveIndiaRank, liveStateRank);
    }
  }, [liveIndiaRank, liveStateRank, loadingList, onRankEvaluated]);

  const myRankIndex = rankedRows.findIndex((r) => r.isCurrentUser || r.uid === authUser?.uid);
  const championSkin = CAT_SKINS.top_rank_emperor;
  const wearingChampionBundle = skin === 'top_rank_emperor' && catFace === 'champion_laurel';
  const isStateMode = selectedFilter !== 'ALL';

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 28) || 'Cat Player';
    onUpdateProfile(cleaned, draftState);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
    window.setTimeout(() => {
      void fetchBoard(selectedFilter);
    }, 450);
  };

  const syncStatusText = syncing
    ? 'Syncing cloud save...'
    : syncError
      ? syncError
      : lastSyncedAt
        ? 'Cloud save up to date'
        : 'Signed in · Cloud sync ready';

  return (
    <ModalShell
      title="Leaderboard"
      subtitle={
        <span>
          {selectedFilter === 'ALL' ? 'All India Rankings' : `${selectedFilter} State Rankings`}
          {myRankIndex >= 0 && (
            <span className="ml-1.5 font-mono-num font-bold text-amber-700">
              · Rank #{myRankIndex + 1}
            </span>
          )}
        </span>
      }
      icon={<Trophy className="h-5 w-5" />}
      headerRight={
        <button
          type="button"
          onClick={() => void fetchBoard(selectedFilter)}
          aria-label="Refresh leaderboard"
          title="Refresh rankings"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#2A2438]/15 bg-white text-[#2A2438] transition-colors hover:bg-[#F7F4EE]"
        >
          <RefreshCw className={`h-4.5 w-4.5 ${loadingList ? 'animate-spin' : ''}`} />
        </button>
      }
      footer={
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#2A2438]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-mono-num text-amber-800 shrink-0">
              {myRankIndex >= 0 ? `#${myRankIndex + 1}` : '—'}
            </span>
            <span aria-hidden="true" className="text-[#2A2438]/30">
              ·
            </span>
            <span className="truncate">
              {(draftName || playerName || authUser?.displayName || 'You').trim()} ({draftState})
            </span>
          </div>
          <span className="font-mono-num shrink-0">{localScore.toLocaleString()} pts</span>
        </div>
      }
      maxWidthClass="sm:max-w-3xl"
      closeLabel="Close leaderboard"
      onClose={onClose}
    >
      {/* Top Segmented Switch: All India vs State Rankings */}
      <div className="grid grid-cols-2 gap-2 border-b border-[#2A2438]/10 bg-[#FFF8EB] px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => setSelectedFilter('ALL')}
          className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs sm:text-sm font-bold transition-colors ${
            !isStateMode
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          All India
        </button>
        <button
          type="button"
          onClick={() => setSelectedFilter(draftState || 'Gujarat')}
          className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs sm:text-sm font-bold transition-colors truncate ${
            isStateMode
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          State · {isStateMode ? selectedFilter : draftState}
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
        {/* Top-Rank Exclusive Limited Champion Set Banner */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="animate-skin-shimmer relative flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#2A2438] shadow-sm"
              style={{ backgroundImage: championSkin.previewGradient }}
            >
              <div className="flex gap-1.5">
                <span className="h-2 w-1.5 rounded-sm bg-[#064E3B]" />
                <span className="h-2 w-1.5 rounded-sm bg-[#064E3B]" />
              </div>
              <span className="mt-1 h-1.5 w-2.5 rounded-sm bg-[#FDE047]" />
              <Crown className="absolute -top-2.5 -right-2 h-4.5 w-4.5 fill-[#FFE014] text-[#2A2438]" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold text-emerald-800">
                Top-Rank Limited Reward {unlockedRankChampion ? '· Unlocked' : ''}
              </p>
              <p className="font-display text-sm sm:text-base font-bold text-[#2A2438] truncate">
                India Champion Skin &amp; Laurel Crown
              </p>
              <p className="text-xs font-medium text-[#5C546E]">
                {unlockedRankChampion
                  ? 'Permanently unlocked in your Cat Studio.'
                  : `Reach Top 3 India or #1 in ${draftState} (1+ clear) to unlock.`}
              </p>
            </div>
          </div>

          {unlockedRankChampion ? (
            <button
              type="button"
              onClick={onEquipChampionBundle}
              className="lc-btn-primary inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
            >
              {wearingChampionBundle ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.8]" />
                  <span>Equipped</span>
                </>
              ) : (
                <>
                  <Crown className="h-4 w-4" />
                  <span>Equip Set</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2 sm:flex-col sm:items-end text-xs font-bold font-mono-num text-emerald-900 shrink-0">
              <span>India {liveIndiaRank ? `#${liveIndiaRank}` : '—'}</span>
              <span className="sm:hidden opacity-40">·</span>
              <span>
                {draftState} {liveStateRank ? `#${liveStateRank}` : '—'}
              </span>
            </div>
          )}
        </section>

        {/* Player Profile, Google Auth & Cloud Sync Status */}
        <section className="rounded-2xl border border-[#2A2438]/14 bg-[#FFF8EB] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#2A2438]"
                style={{
                  backgroundImage: CAT_SKINS[skin]?.previewGradient,
                  backgroundColor: CAT_SKINS[skin]?.swatchHex ?? '#FFE014',
                }}
              >
                <UserIcon className="h-4.5 w-4.5 text-[#2A2438]" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2A2438] truncate">
                  {authUser ? authUser.email || authUser.displayName : 'Guest Profile (Local)'}
                </p>
                <p className="text-xs font-medium text-[#5C546E] truncate">
                  {authUser ? syncStatusText : 'Sign in with Google to save progress & post live rank'}
                </p>
              </div>
            </div>

            {authUser ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onForceSync();
                    window.setTimeout(() => void fetchBoard(selectedFilter), 550);
                  }}
                  disabled={syncing}
                  className="inline-flex min-h-[42px] flex-1 sm:flex-none cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authActionBusy}
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-white px-3 py-2 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#F7F4EE] disabled:opacity-60 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{authActionBusy ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoading || authActionBusy}
                className="lc-btn-primary inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 font-display text-sm font-bold whitespace-nowrap shrink-0"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span>
                  {authActionBusy
                    ? 'Opening Google...'
                    : authLoading
                      ? 'Checking account...'
                      : 'Sign in with Google'}
                </span>
              </button>
            )}
          </div>

          {/* Honest Auth / Cloud Sync Error Alert */}
          {(authError || syncError) && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{authError || syncError}</span>
              </div>
              <button
                type="button"
                onClick={onClearAuthError}
                className="shrink-0 cursor-pointer text-xs font-bold text-rose-700 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Profile Name & Indian State Form */}
          <form
            onSubmit={handleSaveProfile}
            className="grid grid-cols-1 gap-2 border-t border-[#2A2438]/10 pt-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={28}
              placeholder="Your Player Name"
              aria-label="Player Name"
              className="min-h-[44px] w-full rounded-xl border border-[#2A2438]/20 bg-white px-3.5 text-base sm:text-sm font-semibold text-[#2A2438]"
            />
            <select
              value={draftState}
              onChange={(e) => setDraftState(e.target.value)}
              aria-label="Your Indian State"
              className="min-h-[44px] w-full rounded-xl border border-[#2A2438]/20 bg-white px-3 text-base sm:text-sm font-semibold text-[#2A2438]"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}, India
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#2A2438]/20 bg-white px-4 text-xs sm:text-sm font-bold text-[#2A2438] transition-colors hover:border-[#2A2438] hover:bg-[#FFE014] whitespace-nowrap shrink-0"
            >
              {savedToast ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700 stroke-[2.8]" />
                  <span>Saved</span>
                </>
              ) : (
                <span>Save Profile</span>
              )}
            </button>
          </form>
        </section>

        {/* Region Filter Selector */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5C546E]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>Filter by Region</span>
            </div>
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value)}
              aria-label="Filter leaderboard by Indian state"
              className="min-h-[40px] rounded-xl border border-[#2A2438]/20 bg-white px-3 text-base sm:text-xs font-bold text-[#2A2438]"
            >
              <option value="ALL">All India</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="scroll-touch-x -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            <button
              type="button"
              onClick={() => setSelectedFilter('ALL')}
              className={`min-h-[38px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                selectedFilter === 'ALL'
                  ? 'bg-[#2A2438] text-white'
                  : 'bg-[#F7F4EE] text-[#5C546E] hover:text-[#2A2438]'
              }`}
            >
              All India
            </button>
            {FEATURED_STATES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedFilter(st)}
                className={`min-h-[38px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedFilter === st
                    ? 'bg-[#2A2438] text-white'
                    : 'bg-[#F7F4EE] text-[#5C546E] hover:text-[#2A2438]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </section>

        {listError && (
          <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
            {listError}
          </p>
        )}

        {/* Rankings List */}
        <div className="space-y-2">
          {rankedRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#2A2438]/20 bg-white p-6 text-center">
              <p className="font-display text-base font-bold text-[#2A2438]">
                No players from {selectedFilter} yet
              </p>
              <p className="mt-1 text-xs font-medium text-[#5C546E]">
                Set your state to {selectedFilter} above to claim the #1 spot.
              </p>
            </div>
          ) : (
            rankedRows.map((entry, idx) => {
              const rank = idx + 1;
              const isMe = Boolean(entry.isCurrentUser || entry.uid === authUser?.uid);
              const skinObj = CAT_SKINS[entry.skin as CatSkinId];
              const swatch = skinObj?.swatchHex ?? '#FFE014';

              return (
                <div
                  key={`${entry.uid}-${idx}`}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 sm:px-4 ${
                    isMe
                      ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_2px_0_#2A2438]'
                      : 'border-[#2A2438]/12 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border font-mono-num text-xs sm:text-sm font-bold ${
                        rank === 1
                          ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438]'
                          : rank === 2
                            ? 'border-slate-300 bg-slate-100 text-[#2A2438]'
                            : rank === 3
                              ? 'border-amber-300 bg-amber-100 text-[#2A2438]'
                              : 'border-[#2A2438]/10 bg-[#F7F4EE] text-[#5C546E]'
                      }`}
                    >
                      #{rank}
                    </span>

                    <span
                      className="relative flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl border border-[#2A2438]/75"
                      style={{
                        backgroundImage: skinObj?.previewGradient,
                        backgroundColor: swatch,
                      }}
                    >
                      <span className="flex gap-1.5">
                        <span className="h-1.5 w-1 rounded-sm bg-[#23202B]" />
                        <span className="h-1.5 w-1 rounded-sm bg-[#23202B]" />
                      </span>
                      <span className="mt-0.5 h-1 w-2 rounded-sm bg-[#FF8AB8]" />
                      {(entry.clearedLv100 || rank === 1) && (
                        <Crown className="absolute -top-2.5 -right-1.5 h-4 w-4 fill-[#FFE014] text-[#2A2438]" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-sm sm:text-base font-bold text-[#2A2438] truncate">
                          {entry.displayName}
                        </span>
                        {isMe && (
                          <span className="text-xs font-bold text-amber-700 shrink-0">(You)</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-[#5C546E]">
                        <span>{entry.state}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">Lv {entry.highestLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{entry.totalStars} ★</span>
                        {entry.clearedLv50 && !entry.clearedLv100 && (
                          <span className="inline-flex items-center gap-0.5 text-rose-700">
                            · <Shield className="h-3 w-3" /> Lv50
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-sm sm:text-base font-bold text-[#2A2438]">
                      {entry.score.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-medium text-[#5C546E] font-mono-num">
                      {entry.totalSolved} cleared
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
};
