import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  title: string;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  dismissOnBackdrop?: boolean;
  showCloseButton?: boolean;
  closeLabel?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Shared Longcat 3D modal system:
 * - Bottom sheet with grab handle & safe-area insets on mobile
 * - Centered, balanced elevated dialog on tablet/desktop
 * - Accessible dialog semantics, clean header/body/footer rhythm
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  footer,
  maxWidthClass = 'sm:max-w-xl',
  zIndexClass = 'z-40',
  dismissOnBackdrop = true,
  showCloseButton = true,
  closeLabel = 'Close dialog',
  onClose,
  children,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Move keyboard focus cleanly into the modal on open so screen readers & Tab navigation work naturally
    const prevActive = document.activeElement as HTMLElement | null;
    const el = dialogRef.current;
    if (el) {
      el.focus({ preventScroll: true });
    }
    return () => {
      if (prevActive && typeof prevActive.focus === 'function') {
        prevActive.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <div
      onClick={dismissOnBackdrop ? onClose : undefined}
      className={`animate-backdrop-fade fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center bg-[#1A1626]/65 backdrop-blur-[3px] p-0 sm:p-5`}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`animate-sheet-up flex max-h-[90dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-[28px] sm:rounded-[24px] border-t-2 sm:border-2 border-[#2A2438] bg-[#FFFDF9] text-[#2A2438] shadow-[0_-12px_36px_rgba(26,22,38,0.24)] sm:shadow-[0_12px_36px_rgba(26,22,38,0.28),0_4px_0_#2A2438] outline-none`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="flex justify-center pt-2.5 pb-0.5 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#2A2438]/18" />
        </div>

        {/* Unified Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2A2438]/10 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#2A2438] bg-[#FFE014] text-[#2A2438] shadow-[0_2px_0_#2A2438]">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display text-lg sm:text-xl font-bold leading-tight text-[#2A2438] truncate"
              >
                {title}
              </h2>
              {subtitle && (
                <div className="mt-0.5 text-xs font-medium text-[#5C546E] truncate">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#2A2438]/15 bg-white text-[#2A2438] transition-colors hover:bg-[#F7F4EE] active:scale-95"
              >
                <X className="h-5 w-5 stroke-[2.2]" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        {children}

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="safe-area-bottom border-t border-[#2A2438]/10 bg-[#FFFDF9] px-4 pt-3 sm:px-6 sm:py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
