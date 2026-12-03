import React, { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ModalShell } from './ModalShell';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'pill' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="lc-btn-primary flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold"
        >
          <Download className="h-4 w-4 shrink-0 stroke-[2.4]" />
          <span>Install Longcat 3D App</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-50 whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 text-emerald-700 shrink-0 stroke-[2.4]" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'card' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="lc-btn-secondary flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold"
          >
            <Smartphone className="h-4 w-4 shrink-0 stroke-[2.3]" />
            <span>Install on iPhone / iPad</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-50 whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5 text-emerald-700 shrink-0 stroke-[2.3]" />
            <span>Install App</span>
          </button>
        )}

        {showIOSGuide && (
          <ModalShell
            title="Install Longcat 3D"
            subtitle="Play fullscreen & offline from your Home Screen"
            icon={<Smartphone className="h-5 w-5 stroke-[2.3]" />}
            maxWidthClass="sm:max-w-sm"
            zIndexClass="z-50"
            onClose={() => setShowIOSGuide(false)}
            footer={
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="lc-btn-primary min-h-[46px] w-full cursor-pointer rounded-2xl text-sm font-bold"
              >
                Got it
              </button>
            }
          >
            <div className="space-y-3 px-5 py-4 text-sm text-[#2A2438]">
              <div className="flex items-start gap-3 rounded-2xl border border-[#2A2438]/12 bg-[#FFF8EB] p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFE014] font-display text-xs font-bold">
                  1
                </span>
                <p className="leading-snug">
                  Tap the <strong className="inline-flex items-center gap-1"><Share className="h-3.5 w-3.5" /> Share</strong> button in your Safari toolbar.
                </p>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[#2A2438]/12 bg-[#FFF8EB] p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFE014] font-display text-xs font-bold">
                  2
                </span>
                <p className="leading-snug">
                  Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </p>
              </div>
            </div>
          </ModalShell>
        )}
      </>
    );
  }

  return null;
};
