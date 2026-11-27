import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-5 z-50 flex items-center gap-2.5 rounded-xl border border-amber-400/25 bg-[#17171A]/95 px-4 py-2.5 text-xs font-medium text-amber-300 shadow-2xl backdrop-blur-md"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
      <span>Офлайн-режим — задания и оценки сохраняются на устройстве</span>
    </div>
  );
};
