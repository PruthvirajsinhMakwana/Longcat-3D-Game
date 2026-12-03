import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-[max(4.4rem,calc(env(safe-area-inset-top)+3.75rem))] left-1/2 z-50 -translate-x-1/2 flex items-center gap-1.5 rounded-full border border-[#2A2438] bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#2A2438] shadow-md whitespace-nowrap"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700 shrink-0" />
      <span>Offline Mode — Playing locally</span>
    </div>
  );
};
