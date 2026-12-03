import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Lightbulb,
  Lock,
  Pause,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import { formatDateKeyLabel } from '../game/engine';
import { ViewportInsets } from '../game/scene/LongcatScene';
import { EffectiveBoardVisuals } from '../game/themes';
import {
  CameraViewMode,
  Direction,
  HintResult,
  LevelDef,
  PuzzleState,
} from '../game/types';

interface GameHudProps {
  levelDef: LevelDef;
  visuals: EffectiveBoardVisuals;
  puzzleState: PuzzleState;
  totalTiles: number;
  hint: HintResult | null;
  cameraMode: CameraViewMode;
  showDpad: boolean;
  dailyLoginCanClaim: boolean;
  onSwipeDirection: (dir: Direction) => void;
  onOpenPause: () => void;
  onOpenSettings: () => void;
  onToggleCamera: () => void;
  onUndo: () => void;
  onUndoMultiple: (count: number) => void;
  onRestart: () => void;
  onRequestHint: () => void;
  onInsetsChange: (insets: ViewportInsets) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  levelDef,
  puzzleState,
  totalTiles,
  hint,
  cameraMode,
  showDpad,
  dailyLoginCanClaim,
  onSwipeDirection,
  onOpenPause,
  onOpenSettings,
  onToggleCamera,
  onUndo,
  onUndoMultiple,
  onRestart,
  onRequestHint,
  onInsetsChange,
}) => {
  const topBarRef = useRef<HTMLElement | null>(null);
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
  const sideDpadRef = useRef<HTMLDivElement | null>(null);

  const filledCount = totalTiles - puzzleState.remainingGaps;
  const fillPercent = Math.round((filledCount / Math.max(1, totalTiles)) * 100);
  const isNoUndo = Boolean(levelDef.noUndo);
  const canUndo = !isNoUndo && puzzleState.moves.length > 0 && puzzleState.status !== 'VICTORY';
  const canHint = puzzleState.status === 'PLAYING';
  const canRestart = puzzleState.moves.length > 0 || puzzleState.status === 'TRAPPED';

  const primaryTitle = levelDef.isDaily
    ? levelDef.name
    : levelDef.isProcedural
      ? levelDef.name
      : `Level ${levelDef.id}`;

  const secondaryTitle =
    levelDef.isDaily && levelDef.dailyDateKey
      ? formatDateKeyLabel(levelDef.dailyDateKey)
      : !levelDef.isProcedural
        ? levelDef.name
        : null;

  // Report live HUD bounds to LongcatScene so the 3D board always sits cleanly inside the unobstructed playfield
  useEffect(() => {
    const report = () => {
      const topRect = topBarRef.current?.getBoundingClientRect();
      const bottomRect = bottomBarRef.current?.getBoundingClientRect();
      const sideRect = sideDpadRef.current?.getBoundingClientRect();
      const sideVisible = sideRect && sideRect.width > 0 && sideRect.height > 0;

      onInsetsChange({
        top: (topRect?.bottom ?? 72) + 14,
        bottom: bottomRect ? Math.max(0, window.innerHeight - bottomRect.top) + 14 : 92,
        left: 14,
        right: sideVisible ? Math.max(14, window.innerWidth - sideRect.left + 12) : 14,
      });
    };

    report();
    const ro = new ResizeObserver(report);
    if (topBarRef.current) ro.observe(topBarRef.current);
    if (bottomBarRef.current) ro.observe(bottomBarRef.current);
    if (sideDpadRef.current) ro.observe(sideDpadRef.current);
    window.addEventListener('resize', report);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', report);
    };
  }, [onInsetsChange, showDpad, hint, puzzleState.status, puzzleState.moves.length]);

  const handleDpadPress = (e: React.PointerEvent, dir: Direction) => {
    e.preventDefault();
    e.stopPropagation();
    onSwipeDirection(dir);
  };

  return (
    <div className="safe-viewport-pad pointer-events-none fixed inset-0 z-10 flex h-[100dvh] flex-col justify-between">
      {/* TOP HUD BAR: [Pause/Menu] — [Level Progress Card] — [Camera View] */}
      <header ref={topBarRef} className="flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Top-Left: Unified Pause / Menu Button */}
        <button
          type="button"
          onClick={onOpenPause}
          aria-label="Pause and open menu"
          title="Pause / Menu (Esc)"
          className="lc-btn-secondary pointer-events-auto flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl"
        >
          <Pause className="h-5 w-5 shrink-0 stroke-[2.4]" />
        </button>

        {/* Top-Center: Clean Level Title, Tile Progress, Moves & Subtle Progress Bar */}
        <div className="lc-surface pointer-events-auto relative flex min-w-0 flex-1 max-w-[260px] sm:max-w-md flex-col items-center overflow-hidden rounded-2xl px-3.5 sm:px-5 pt-1.5 pb-2.5">
          <div className="flex w-full items-center justify-center gap-1.5 text-xs sm:text-sm font-bold leading-tight text-[#2A2438]">
            <span className="font-display truncate">{primaryTitle}</span>
            {isNoUndo ? (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white whitespace-nowrap shrink-0">
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>No Undo</span>
              </span>
            ) : (
              secondaryTitle && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-[#2A2438]/30 shrink-0">
                    ·
                  </span>
                  <span className="hidden sm:inline font-semibold text-[#5C546E] truncate">
                    {secondaryTitle}
                  </span>
                </>
              )
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-2 text-xs font-semibold text-[#5C546E] whitespace-nowrap">
            <span className="font-mono-num text-[#2A2438]">
              {filledCount}/{totalTiles}
            </span>
            <span aria-hidden="true" className="text-[#2A2438]/30">
              ·
            </span>
            <span className="font-mono-num">
              {puzzleState.moves.length}
              {levelDef.parMoves ? `/${levelDef.parMoves}` : ''} moves
            </span>
          </div>

          {/* Subtle Live Tile Completion Progress Bar */}
          <div
            role="progressbar"
            aria-label="Level completion"
            aria-valuenow={fillPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="absolute inset-x-0 bottom-0 h-1 bg-[#2A2438]/10"
          >
            <div
              className="h-full transition-[width] duration-200 ease-out"
              style={{
                width: `${fillPercent}%`,
                backgroundColor: isNoUndo ? '#E11D48' : '#EAB308',
              }}
            />
          </div>
        </div>

        {/* Top-Right: Quick Camera Toggle (Classic vs Diorama 3D) */}
        <button
          type="button"
          onClick={onToggleCamera}
          aria-label={`Switch camera angle (currently ${cameraMode})`}
          title={`Camera: ${cameraMode === 'classic' ? 'Classic Overhead' : '3D Diorama'} (V)`}
          className="lc-btn-secondary pointer-events-auto inline-flex h-11 sm:h-12 min-w-[44px] sm:px-3.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl text-xs font-bold whitespace-nowrap"
        >
          <Camera className="h-4.5 w-4.5 shrink-0 stroke-[2.3]" />
          <span className="hidden sm:inline">
            {cameraMode === 'classic' ? 'Classic' : 'Diorama'}
          </span>
        </button>
      </header>

      {/* LANDSCAPE SIDE D-PAD (Docked cleanly to the right on short landscape screens so vertical board height stays huge) */}
      {showDpad && puzzleState.status === 'PLAYING' && (
        <div
          ref={sideDpadRef}
          className="safe-area-right-offset pointer-events-auto fixed top-1/2 hidden -translate-y-1/2 short-landscape:grid grid-cols-3 gap-1.5"
        >
          <div />
          <button
            type="button"
            onPointerDown={(e) => handleDpadPress(e, 'UP')}
            aria-label="Slide Up"
            className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl"
          >
            <ArrowUp className="h-5 w-5 stroke-[2.5]" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => handleDpadPress(e, 'LEFT')}
            aria-label="Slide Left"
            className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl"
          >
            <ArrowLeft className="h-5 w-5 stroke-[2.5]" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => handleDpadPress(e, 'DOWN')}
            aria-label="Slide Down"
            className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl"
          >
            <ArrowDown className="h-5 w-5 stroke-[2.5]" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => handleDpadPress(e, 'RIGHT')}
            aria-label="Slide Right"
            className="lc-btn-secondary flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl"
          >
            <ArrowRight className="h-5 w-5 stroke-[2.5]" />
          </button>
        </div>
      )}

      {/* BOTTOM THUMB ZONE: Optional Portrait D-Pad + Contextual Helper + 4-Button Ergonomic Action Bar */}
      <div ref={bottomBarRef} className="flex flex-col items-center gap-2.5">
        {/* Optional Portrait / Standard Touch D-Pad (Camera automatically shifts board above this!) */}
        {showDpad && puzzleState.status === 'PLAYING' && (
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 sm:gap-2 short-landscape:hidden">
            <div />
            <button
              type="button"
              onPointerDown={(e) => handleDpadPress(e, 'UP')}
              aria-label="Slide Up"
              className="lc-btn-secondary flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer items-center justify-center rounded-2xl"
            >
              <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={(e) => handleDpadPress(e, 'LEFT')}
              aria-label="Slide Left"
              className="lc-btn-secondary flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer items-center justify-center rounded-2xl"
            >
              <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => handleDpadPress(e, 'DOWN')}
              aria-label="Slide Down"
              className="lc-btn-secondary flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer items-center justify-center rounded-2xl"
            >
              <ArrowDown className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => handleDpadPress(e, 'RIGHT')}
              aria-label="Slide Right"
              className="lc-btn-secondary flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer items-center justify-center rounded-2xl"
            >
              <ArrowRight className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Subtle Level / Boss Trial Intro Hint (disappears after first move) */}
        {puzzleState.moves.length === 0 &&
          puzzleState.status === 'PLAYING' &&
          !hint &&
          levelDef.subtitle && (
            <div
              className={`max-w-[92vw] sm:max-w-lg rounded-2xl px-4 py-2 text-center text-xs font-semibold shadow-sm ${
                isNoUndo
                  ? 'border border-rose-300 bg-rose-50/95 text-rose-900'
                  : 'lc-surface text-[#2A2438]'
              }`}
            >
              {levelDef.subtitle}
            </div>
          )}

        {/* Smart Hint Guidance Banner */}
        {hint && puzzleState.status === 'PLAYING' && (
          <div className="pointer-events-auto flex max-w-[92vw] sm:max-w-lg flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-[#2A2438] bg-[#FFFBEB] px-4 py-2 text-xs sm:text-sm font-bold text-[#2A2438] shadow-[0_4px_14px_rgba(26,22,38,0.16)]">
            <span className="text-center">{hint.message}</span>
            {!isNoUndo &&
              !hint.solvableFromCurrent &&
              hint.undoCountNeeded &&
              hint.undoCountNeeded > 0 && (
                <button
                  type="button"
                  onClick={() => onUndoMultiple(hint.undoCountNeeded!)}
                  className="lc-btn-primary min-h-[38px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0"
                >
                  Rewind {hint.undoCountNeeded} Move{hint.undoCountNeeded === 1 ? '' : 's'}
                </button>
              )}
            {isNoUndo && !hint.solvableFromCurrent && (
              <button
                type="button"
                onClick={onRestart}
                className="lc-btn-primary min-h-[38px] cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Restart Trial
              </button>
            )}
          </div>
        )}

        {/* Non-blocking Trapped Recovery Banner */}
        {puzzleState.status === 'TRAPPED' && (
          <div className="pointer-events-auto flex max-w-[92vw] sm:max-w-lg flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-rose-600 bg-[#FFF1F2] px-4 py-2 text-xs sm:text-sm font-bold text-rose-950 shadow-[0_6px_18px_rgba(159,18,57,0.18)]">
            <span>
              Trapped with {puzzleState.remainingGaps} empty tile
              {puzzleState.remainingGaps === 1 ? '' : 's'} left.
            </span>
            <div className="flex items-center gap-2">
              {!isNoUndo && (
                <button
                  type="button"
                  onClick={onUndo}
                  className="lc-btn-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0"
                >
                  <Undo2 className="h-4 w-4 shrink-0" />
                  <span>Undo</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="lc-btn-secondary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>{isNoUndo ? 'Restart Trial' : 'Restart'}</span>
              </button>
            </div>
          </div>
        )}

        {/* COMPACT, ERGONOMIC 4-BUTTON BOTTOM ACTION BAR: Undo · Hint · Restart · Settings */}
        <nav
          aria-label="Gameplay actions"
          className="lc-surface pointer-events-auto grid w-full max-w-[368px] sm:w-auto sm:max-w-none grid-cols-4 sm:flex items-center gap-1.5 sm:gap-2 rounded-2xl p-1.5"
        >
          {/* 1. Undo (Secondary, clearly disabled when 0 moves or locked on Boss Trials) */}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label={isNoUndo ? 'Undo locked on Boss Trial' : 'Undo last move'}
            title={isNoUndo ? 'Undo is locked on this Boss Trial' : 'Undo Move (Z)'}
            className={`flex min-h-[48px] sm:min-h-[46px] sm:min-w-[92px] sm:px-4 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl border transition-all duration-150 ${
              isNoUndo
                ? 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-700'
                : canUndo
                  ? 'cursor-pointer border-[#2A2438]/18 bg-white text-[#2A2438] shadow-[0_2px_0_rgba(42,36,56,0.14)] hover:bg-[#FFFBF2] active:translate-y-0.5'
                  : 'cursor-not-allowed border-transparent bg-[#F7F4EE] text-[#2A2438]/38'
            }`}
          >
            {isNoUndo ? (
              <Lock className="h-4 w-4 shrink-0 stroke-[2.3]" />
            ) : (
              <Undo2 className="h-4 w-4 shrink-0 stroke-[2.3]" />
            )}
            <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">
              {isNoUndo ? 'Locked' : 'Undo'}
            </span>
          </button>

          {/* 2. Hint (Primary highlighted yellow action — easiest to find) */}
          <button
            type="button"
            onClick={onRequestHint}
            disabled={!canHint}
            aria-label="Show Smart Solver Hint"
            title="Smart Hint (H)"
            className="lc-btn-primary flex min-h-[48px] sm:min-h-[46px] sm:min-w-[96px] sm:px-4 cursor-pointer flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl"
          >
            <Lightbulb className="h-4 w-4 shrink-0 stroke-[2.4]" />
            <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">
              Hint
            </span>
          </button>

          {/* 3. Restart (Visually distinct soft-rose outline so players never press it by mistake) */}
          <button
            type="button"
            onClick={onRestart}
            disabled={!canRestart}
            aria-label="Restart level"
            title="Restart Level (R)"
            className={`flex min-h-[48px] sm:min-h-[46px] sm:min-w-[92px] sm:px-4 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl border transition-all duration-150 ${
              canRestart
                ? 'cursor-pointer border-rose-200 bg-rose-50/75 text-rose-900 hover:bg-rose-100/80 active:translate-y-0.5'
                : 'cursor-not-allowed border-transparent bg-[#F7F4EE] text-[#2A2438]/38'
            }`}
          >
            <RotateCcw className="h-4 w-4 shrink-0 stroke-[2.3]" />
            <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">
              Restart
            </span>
          </button>

          {/* 4. Settings (Opens Settings bottom sheet/dialog cleanly) */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings and Quick Style"
            title="Settings & Quick Style"
            className="relative flex min-h-[48px] sm:min-h-[46px] sm:min-w-[96px] sm:px-4 cursor-pointer flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl border border-[#2A2438]/18 bg-white text-[#2A2438] shadow-[0_2px_0_rgba(42,36,56,0.14)] transition-all duration-150 hover:bg-[#FFFBF2] active:translate-y-0.5"
          >
            {dailyLoginCanClaim && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-rose-500"
              />
            )}
            <SlidersHorizontal className="h-4 w-4 shrink-0 stroke-[2.3]" />
            <span className="text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap">
              Settings
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
};
