import {WifiOff} from 'lucide-react';
import React from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed left-1/2 top-16 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl border border-[#e5e5e5] bg-white px-3.5 py-2 text-xs font-medium text-[#3a3a3a] shadow-sm dark:border-[#1c2d45] dark:bg-[#101c2d] dark:text-[#e8eef6]"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#0c3f80] dark:text-[#6ec1e4]" />
      Tryb offline — zapisane alarmy działają lokalnie
    </div>
  );
};
