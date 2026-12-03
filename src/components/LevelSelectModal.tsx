import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Crown,
  Flame,
  Grid3X3,
  HelpCircle,
  Home,
  Infinity as InfinityIcon,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { BIOME_ORDER, BIOMES } from '../game/biomes';
import {
  formatDateKeyLabel,
  getDailyPuzzleNumber,
  getRecentDateKeys,
  hashDateSeed,
} from '../game/engine';
import { CAMPAIGN_META, TOTAL_CAMPAIGN_LEVELS } from '../game/levels';
import { LevelProgress } from '../game/types';
import { ModalShell } from './ModalShell';

interface LevelSelectModalProps {
  currentLevelId: number;
  currentDailyKey?: string;
  todayDateKey: string;
  dailyStreak: number;
  progress: Record<number, LevelProgress>;
  dailyProgress: Record<string, LevelProgress>;
  endlessSolved: number;
  onSelectLevel: (levelId: number) => void;
  onSelectDaily: (dateKey: string) => void;
  onStartEndless: (difficulty: 'easy' | 'medium' | 'hard') => void;
  onOpenDemo: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

type LevelModeTab = 'campaign' | 'daily' | 'endless';

const CHAPTER_RANGES = [
  { id: 0, label: '1–25', title: 'Classic Worlds', start: 1, end: 25 },
  { id: 1, label: '26–50', title: 'Lv 50 Boss', start: 26, end: 50 },
  { id: 2, label: '51–75', title: 'Lv 75 Boss', start: 51, end: 75 },
  { id: 3, label: '76–100', title: 'Lv 100 Finale', start: 76, end: 100 },
] as const;

const BOSS_TRIALS = [
  {
    id: 50,
    title: 'Level 50 · Iron Paw',
    reward: 'Iron Paw Crown',
    accentBg: 'bg-rose-50 hover:bg-rose-100/80 border-rose-200',
    iconBg: 'bg-rose-600 text-white',
    isCrown: false,
  },
  {
    id: 75,
    title: 'Level 75 · Gauntlet',
    reward: 'Cyber Visor Face',
    accentBg: 'bg-sky-50 hover:bg-sky-100/80 border-sky-200',
    iconBg: 'bg-sky-600 text-white',
    isCrown: false,
  },
  {
    id: 100,
    title: 'Level 100 · Finale',
    reward: 'Sovereign Skin',
    accentBg: 'bg-violet-50 hover:bg-violet-100/80 border-violet-200',
    iconBg: 'bg-[#FFE014] text-[#2A2438]',
    isCrown: true,
  },
] as const;

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  currentLevelId,
  currentDailyKey,
  todayDateKey,
  dailyStreak,
  progress,
  dailyProgress,
  endlessSolved,
  onSelectLevel,
  onSelectDaily,
  onStartEndless,
  onOpenDemo,
  onReturnTitle,
  onClose,
}) => {
  const [modeTab, setModeTab] = useState<LevelModeTab>(currentDailyKey ? 'daily' : 'campaign');
  const initialChapter = Math.min(3, Math.max(0, Math.floor((currentLevelId - 1) / 25)));
  const [chapterIdx, setChapterIdx] = useState(initialChapter);

  const totalCleared = useMemo(
    () => Object.values(progress).filter((p) => p.completed).length,
    [progress],
  );
  const totalStars = useMemo(
    () => Object.values(progress).reduce((sum, p) => sum + (p.stars || 0), 0),
    [progress],
  );

  const recentKeys = getRecentDateKeys(7, todayDateKey);
  const todayNum = getDailyPuzzleNumber(todayDateKey);
  const todayProg = dailyProgress[todayDateKey];
  const todayBiomeId = BIOME_ORDER[hashDateSeed(todayDateKey) % BIOME_ORDER.length];
  const todayBiome = BIOMES[todayBiomeId];

  const activeRange = CHAPTER_RANGES[chapterIdx];
  const visibleGroups = useMemo(() => {
    const slice = CAMPAIGN_META.filter((m) => m.id >= activeRange.start && m.id <= activeRange.end);
    const groups: { worldNum: number; biomeId: (typeof slice)[0]['biome']; levels: typeof slice }[] =
      [];
    for (let i = 0; i < slice.length; i += 5) {
      const chunk = slice.slice(i, i + 5);
      if (chunk.length > 0) {
        groups.push({
          worldNum: Math.floor((chunk[0].id - 1) / 5) + 1,
          biomeId: chunk[0].biome,
          levels: chunk,
        });
      }
    }
    return groups;
  }, [activeRange]);

  const chapterStats = useMemo(
    () =>
      CHAPTER_RANGES.map((ch) => {
        let cleared = 0;
        for (let id = ch.start; id <= ch.end; id++) {
          if (progress[id]?.completed) cleared++;
        }
        return cleared;
      }),
    [progress],
  );

  return (
    <ModalShell
      title="Select Level"
      subtitle={
        <span className="font-mono-num">
          {totalCleared}/{TOTAL_CAMPAIGN_LEVELS} cleared · {totalStars} ★ · {endlessSolved} endless
        </span>
      }
      icon={<Grid3X3 className="h-5 w-5" />}
      headerRight={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenDemo}
            aria-label="How to Play"
            title="How to Play"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#2A2438]/15 bg-white text-[#2A2438] transition-colors hover:bg-[#F7F4EE]"
          >
            <HelpCircle className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            aria-label="Return to Home"
            title="Home"
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-white px-3 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#F7F4EE] whitespace-nowrap"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Home</span>
          </button>
        </div>
      }
      maxWidthClass="sm:max-w-4xl"
      closeLabel="Close level selector"
      onClose={onClose}
    >
      {/* Top Mode Switcher Tabs */}
      <div className="grid grid-cols-3 gap-2 border-b border-[#2A2438]/10 bg-[#FFF8EB] px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => setModeTab('campaign')}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            modeTab === 'campaign'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <Grid3X3 className="h-4 w-4 shrink-0" />
          <span>Campaign</span>
        </button>

        <button
          type="button"
          onClick={() => setModeTab('daily')}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            modeTab === 'daily'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0" />
          <span>Daily #{todayNum}</span>
        </button>

        <button
          type="button"
          onClick={() => setModeTab('endless')}
          className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
            modeTab === 'endless'
              ? 'border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
              : 'border-[#2A2438]/12 bg-white text-[#5C546E] hover:text-[#2A2438]'
          }`}
        >
          <InfinityIcon className="h-4 w-4 shrink-0" />
          <span>Endless</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
        {modeTab === 'campaign' && (
          <div className="space-y-5">
            {/* Boss Trials Quick-Jump Strip: Levels 50, 75, 100 */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#5C546E]">
                  No-Undo Boss Trials
                </h3>
                <span className="text-xs font-medium text-[#5C546E]">
                  Special milestone rewards
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {BOSS_TRIALS.map((boss) => {
                  const done = Boolean(progress[boss.id]?.completed);
                  const isCurrent = !currentDailyKey && currentLevelId === boss.id;
                  return (
                    <button
                      key={boss.id}
                      type="button"
                      onClick={() => onSelectLevel(boss.id)}
                      className={`flex min-h-[64px] cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                        isCurrent
                          ? 'border-2 border-[#2A2438] bg-[#FFFBEB] shadow-[0_3px_0_#2A2438]'
                          : boss.accentBg
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2A2438]/20 ${boss.iconBg}`}
                        >
                          {boss.isCrown ? (
                            <Crown className="h-4.5 w-4.5" />
                          ) : (
                            <ShieldAlert className="h-4.5 w-4.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#2A2438] truncate">
                            {boss.title}
                          </p>
                          <p className="text-xs font-medium text-[#5C546E] truncate">
                            {boss.reward}
                          </p>
                        </div>
                      </div>
                      {done ? (
                        <Check className="h-5 w-5 shrink-0 text-emerald-600 stroke-[2.8]" />
                      ) : (
                        <span className="text-xs font-bold text-[#2A2438] shrink-0">Play</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Chapter Navigation */}
            <section className="space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {CHAPTER_RANGES.map((ch, idx) => {
                  const active = ch.id === chapterIdx;
                  const doneCount = chapterStats[idx];
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChapterIdx(ch.id)}
                      className={`flex min-h-[52px] cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors ${
                        active
                          ? 'border-2 border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]'
                          : 'border-[#2A2438]/14 bg-white text-[#2A2438] hover:bg-[#FFFBF2]'
                      }`}
                    >
                      <span className="font-display text-xs sm:text-sm font-bold font-mono-num leading-tight">
                        {ch.label}
                      </span>
                      <span className="mt-0.5 font-mono-num text-[11px] font-semibold text-[#5C546E]">
                        {doneCount}/25
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* World Biome Groups */}
              <div className="space-y-4">
                {visibleGroups.map((grp) => {
                  const biome = BIOMES[grp.biomeId];
                  return (
                    <div key={grp.worldNum}>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#2A2438]/30"
                            style={{ backgroundColor: biome.groundHex }}
                          />
                          <h4 className="font-display text-sm sm:text-base font-bold text-[#2A2438] truncate">
                            World {grp.worldNum} · {biome.label}
                          </h4>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#5C546E] whitespace-nowrap shrink-0">
                          Lv {grp.levels[0].id}–{grp.levels[grp.levels.length - 1].id}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {grp.levels.map((lvl) => {
                          const prog = progress[lvl.id];
                          const isCurrent = !currentDailyKey && lvl.id === currentLevelId;
                          const isBoss = Boolean(lvl.noUndo);
                          const isLv100 = lvl.id === 100;

                          return (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => onSelectLevel(lvl.id)}
                              className={`group relative flex min-h-[76px] cursor-pointer flex-col items-center justify-between rounded-2xl border p-2.5 text-center transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 ${
                                isCurrent
                                  ? 'border-2 border-[#2A2438] bg-[#FFE014] shadow-[0_3px_0_#2A2438]'
                                  : isLv100
                                    ? 'border-violet-300 bg-violet-50 hover:border-violet-500'
                                    : isBoss
                                      ? 'border-rose-300 bg-rose-50 hover:border-rose-500'
                                      : prog?.completed
                                        ? 'border-emerald-200 bg-emerald-50/75 hover:border-emerald-400'
                                        : 'border-[#2A2438]/14 bg-white hover:border-[#2A2438]/35'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between">
                                <span className="font-display text-base font-bold leading-none font-mono-num">
                                  {lvl.id}
                                </span>
                                {isLv100 ? (
                                  <Crown className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-[#2A2438]" />
                                ) : isBoss ? (
                                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                                ) : prog?.completed ? (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 stroke-[2.8]" />
                                ) : null}
                              </div>

                              <span className="mt-1 line-clamp-1 w-full text-[11px] font-semibold text-[#5C546E]">
                                {isBoss ? (isLv100 ? 'Finale' : 'No Undo') : lvl.name}
                              </span>

                              <div className="mt-1 flex items-center gap-0.5">
                                {[1, 2, 3].map((st) => (
                                  <Star
                                    key={st}
                                    className={`h-3 w-3 shrink-0 ${
                                      prog && prog.stars >= st
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-[#2A2438]/18'
                                    }`}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {modeTab === 'daily' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#2A2438]/14 bg-[#FFF8EB] p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#2A2438]"
                    style={{ backgroundColor: todayBiome.groundHex }}
                  >
                    <Calendar className="h-5 w-5 shrink-0 text-[#2A2438]" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#2A2438]">
                      Daily Challenge #{todayNum}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-[#5C546E]">
                      {formatDateKeyLabel(todayDateKey)} (UTC) · {todayBiome.label}
                      {dailyStreak > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 font-bold text-amber-700 whitespace-nowrap">
                          <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-600" />
                          <span className="font-mono-num">{dailyStreak}-day streak</span>
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDaily(todayDateKey)}
                  className="lc-btn-primary inline-flex min-h-[46px] w-full sm:w-auto cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm sm:text-base font-bold whitespace-nowrap shrink-0"
                >
                  {todayProg?.completed ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-700 stroke-[3]" />
                      <span>Replay ({todayProg.bestMoves} moves)</span>
                    </>
                  ) : (
                    <span>Play Today&apos;s Puzzle</span>
                  )}
                </button>
              </div>
            </section>

            <section>
              <h4 className="mb-2.5 text-xs font-bold text-[#5C546E]">Last 7 UTC Days</h4>
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                {recentKeys.map((dateKey, idx) => {
                  const prog = dailyProgress[dateKey];
                  const isActive = currentDailyKey === dateKey;
                  const dayLabel = idx === 0 ? 'Today' : formatDateKeyLabel(dateKey).split(',')[0];
                  const num = getDailyPuzzleNumber(dateKey);
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => onSelectDaily(dateKey)}
                      className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2.5 py-2 text-center transition-colors ${
                        isActive
                          ? 'border-2 border-[#2A2438] bg-[#FFE014] shadow-[0_2px_0_#2A2438]'
                          : prog?.completed
                            ? 'border-emerald-200 bg-emerald-50/80 hover:border-emerald-400'
                            : 'border-[#2A2438]/14 bg-white hover:bg-[#FFFBF2]'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-[#5C546E] whitespace-nowrap">
                        {dayLabel}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#2A2438]">#{num}</span>
                      <div className="flex items-center gap-0.5">
                        {prog?.completed ? (
                          [1, 2, 3].map((st) => (
                            <Star
                              key={st}
                              className={`h-3 w-3 shrink-0 ${
                                prog.stars >= st
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-[#2A2438]/18'
                              }`}
                            />
                          ))
                        ) : (
                          <span className="text-xs font-medium text-[#5C546E]/55">—</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {modeTab === 'endless' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#2A2438]/14 bg-[#F8F7FF] p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                  <InfinityIcon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#2A2438]">
                    Endless Verified Puzzles
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E]">
                    Every generated arena is verified 100% solvable by our exact BFS solver before
                    you take your first slide. You&apos;ve solved{' '}
                    <span className="font-mono-num font-bold text-[#2A2438]">{endlessSolved}</span>{' '}
                    endless puzzles so far.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    {
                      id: 'easy',
                      label: 'Easy',
                      desc: 'Compact grids · Relaxed flow',
                    },
                    {
                      id: 'medium',
                      label: 'Medium',
                      desc: 'Balanced corridors & stops',
                    },
                    {
                      id: 'hard',
                      label: 'Hard',
                      desc: 'Dense obstacles & tight turns',
                    },
                  ] as const
                ).map((diff) => (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => onStartEndless(diff.id)}
                    className="flex min-h-[72px] cursor-pointer flex-col items-start justify-center rounded-2xl border border-[#2A2438]/16 bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#2A2438] hover:bg-[#FFFBEB]"
                  >
                    <span className="font-display text-base font-bold text-[#2A2438]">
                      {diff.label}
                    </span>
                    <span className="mt-0.5 text-xs font-medium text-[#5C546E]">{diff.desc}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
