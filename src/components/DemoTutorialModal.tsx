import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Crown,
  FastForward,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { applyMove, cellKey, createInitialState, parseLevel } from '../game/engine';
import { Direction, LevelDef } from '../game/types';
import { ModalShell } from './ModalShell';

interface DemoTutorialModalProps {
  isFirstVisit: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const DEMO_MINI_LEVEL: LevelDef = {
  id: 0,
  name: 'Mini Practice',
  biome: 'peach',
  grid: ['....', '.##.', 'S...'],
  parMoves: 4,
};

const STEP_TITLES = [
  'Slide to Stretch Your Cat',
  'Fill Every Recessed Tile',
  'Special Tiles & Boss Trials',
  'Studio Cosmetics & Ranks',
] as const;

export const DemoTutorialModal: React.FC<DemoTutorialModalProps> = ({
  isFirstVisit,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState(0);
  const parsedDemo = useMemo(() => parseLevel(DEMO_MINI_LEVEL), []);
  const [demoState, setDemoState] = useState(() => createInitialState(parsedDemo));
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const totalSteps = STEP_TITLES.length;

  const handleDemoSlide = (dir: Direction) => {
    setDemoState((prev) => {
      if (prev.status !== 'PLAYING') return prev;
      const { nextState, move } = applyMove(parsedDemo, prev, dir);
      return move ? nextState : prev;
    });
  };

  const handleResetDemo = () => {
    setDemoState(createInitialState(parsedDemo));
  };

  const handleTouchStart = (e: React.PointerEvent) => {
    touchStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleTouchUp = (e: React.PointerEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.hypot(dx, dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      handleDemoSlide(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      handleDemoSlide(dy > 0 ? 'DOWN' : 'UP');
    }
  };

  const filledCount = parsedDemo.playableCount - demoState.remainingGaps;

  return (
    <ModalShell
      title={STEP_TITLES[step]}
      subtitle={
        <span className="font-mono-num">
          {isFirstVisit ? 'Quick Guide' : 'How to Play'} · Step {step + 1} of {totalSteps}
        </span>
      }
      icon={<HelpCircle className="h-5 w-5" />}
      showCloseButton={false}
      headerRight={
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#2A2438]/15 bg-white px-3.5 py-1.5 text-xs font-bold text-[#2A2438] transition-colors hover:bg-[#F7F4EE] whitespace-nowrap"
        >
          <FastForward className="h-3.5 w-3.5 shrink-0" />
          <span>Skip</span>
        </button>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl border border-[#2A2438]/15 bg-white px-5 py-2 text-sm font-bold text-[#2A2438] transition-colors hover:bg-[#F7F4EE] whitespace-nowrap"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-[#5C546E] hover:text-[#2A2438] whitespace-nowrap"
            >
              Skip Tutorial
            </button>
          )}

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="lc-btn-primary inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-2 font-display text-base font-bold whitespace-nowrap"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="lc-btn-primary inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-2 font-display text-base font-bold whitespace-nowrap"
            >
              <Crown className="h-4 w-4 shrink-0" />
              <span>Start Playing</span>
            </button>
          )}
        </div>
      }
      maxWidthClass="sm:max-w-lg"
      zIndexClass="z-50"
      closeLabel="Skip tutorial"
      onClose={onSkip}
    >
      {/* Interactive Step Progress Segments */}
      <div className="flex gap-2 bg-[#FFF8EB] px-4 py-2.5 sm:px-6">
        {STEP_TITLES.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            aria-label={`Step ${idx + 1}: ${label}`}
            className={`h-2 flex-1 cursor-pointer rounded-full transition-colors ${
              idx <= step ? 'bg-[#EAB308]' : 'bg-[#2A2438]/14'
            }`}
          />
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="scroll-touch-y flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        {step === 0 && (
          <div className="flex flex-col items-center text-center">
            <p className="text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
              Swipe the mini board or tap an arrow. Your cat slides in a straight line until it hits
              a wall, stretching its body behind it.
            </p>

            {/* Interactive Playable Mini-Board */}
            <div
              onPointerDown={handleTouchStart}
              onPointerUp={handleTouchUp}
              className="mt-4 touch-none select-none rounded-2xl border-2 border-[#2A2438] bg-[#FBB68B] p-3 shadow-[0_4px_0_#2A2438]"
            >
              <div className="grid grid-cols-4 gap-1 rounded-xl border-2 border-white bg-[#B64B33] p-1.5">
                {parsedDemo.tiles.map((row, r) =>
                  row.map((kind, c) => {
                    const isHead = demoState.head.r === r && demoState.head.c === c;
                    const isBody = !isHead && demoState.occupied.has(cellKey(r, c));
                    const isWall = kind === 'WALL';

                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg transition-all duration-150 ${
                          isWall
                            ? 'border-2 border-[#C87E56] bg-[#FBB68B] shadow-inner'
                            : isHead
                              ? 'border-2 border-[#2A2438] bg-[#FFE014] shadow-[0_2px_0_#2A2438]'
                              : isBody
                                ? 'border border-[#F29F05] bg-[#FFE014]'
                                : 'bg-[#E57A5E]/90 ring-1 ring-inset ring-black/15'
                        }`}
                      >
                        {isHead && (
                          <div className="flex flex-col items-center">
                            <div className="flex gap-2">
                              <span className="h-2 w-1 rounded-sm bg-[#23202B]" />
                              <span className="h-2 w-1 rounded-sm bg-[#23202B]" />
                            </div>
                            <span className="mt-0.5 h-1.5 w-2.5 rounded-sm bg-[#FF8AB8]" />
                          </div>
                        )}
                        {!isWall && !isHead && !isBody && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
                        )}
                      </div>
                    );
                  }),
                )}
              </div>

              <div className="mt-2 flex items-center justify-between text-xs font-bold text-[#3A231E]">
                <span className="font-mono-num">
                  {filledCount}/{parsedDemo.playableCount} tiles
                </span>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-bold text-[#2A2438]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {demoState.status === 'VICTORY' ? (
              <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-800">
                <Check className="h-4 w-4 stroke-[2.8]" />
                <span>Perfect! Every tile is filled.</span>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDemoSlide('UP');
                  }}
                  aria-label="Slide Up"
                  className="lc-btn-primary flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDemoSlide('LEFT');
                  }}
                  aria-label="Slide Left"
                  className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDemoSlide('DOWN');
                  }}
                  aria-label="Slide Down"
                  className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl"
                >
                  <ArrowDown className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDemoSlide('RIGHT');
                  }}
                  aria-label="Slide Right"
                  className="lc-btn-primary flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#2A2438]/12 bg-[#FFF8EB] p-4">
              <p className="font-display text-base font-bold text-[#2A2438]">
                Your Stretched Body Is Solid
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
                Stop against your own body to turn into new corridors — just avoid boxing yourself
                in while empty recessed tiles remain behind.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="font-display text-base font-bold text-[#2A2438]">
                Controls &amp; Smart Solver Hint
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
                Swipe on the board, use Arrow/WASD keys, or enable the on-screen D-Pad in Settings.
                Tap the yellow Hint button anytime for an exact 3D move arrow.
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-3.5">
                <p className="font-display text-sm font-bold text-pink-950">Plush Cushions</p>
                <p className="mt-1 text-xs font-medium text-[#5C546E] leading-relaxed">
                  Soft pillows halt your slide right on top of them so you can pivot mid-board.
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5">
                <p className="font-display text-sm font-bold text-indigo-950">Warp Portals</p>
                <p className="mt-1 text-xs font-medium text-[#5C546E] leading-relaxed">
                  Paired portal rings teleport your head across gaps while keeping your momentum.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-4">
              <div className="flex items-center gap-2 text-rose-800">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <p className="font-display text-base font-bold">
                  Boss Trials: Levels 50, 75 &amp; 100
                </p>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
                On these three milestone trials, Undo is locked. Clear Level 50, Level 75, and Level
                100 to unlock the Iron Crown, Cyber Visor, and exclusive Sovereign 100 skin.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-amber-200 bg-[#FFF8EB] p-4">
              <div className="flex items-center gap-2 text-amber-800">
                <Sparkles className="h-5 w-5 shrink-0" />
                <p className="font-display text-base font-bold">Cat Studio &amp; Daily Rewards</p>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
                Earn Paw Coins from every level clear and 7-day Daily Login check-ins to unlock 3D
                faces, animated cat coats, and custom voxel board materials.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-200 bg-violet-50/65 p-4">
              <div className="flex items-center gap-2 text-violet-900">
                <Trophy className="h-5 w-5 shrink-0" />
                <p className="font-display text-base font-bold">India &amp; State Leaderboards</p>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#5C546E] leading-relaxed">
                Choose your Indian State, sign in with Google to sync cloud saves, and reach Top 3
                India or #1 in your State for the limited Champion Skin &amp; Laurel Crown.
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
