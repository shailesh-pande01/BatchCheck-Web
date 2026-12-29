import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Displays non-destructive PWA update & offline-ready notifications.
 * Never deletes IndexedDB user data (alerts, history, or hold records).
 */
export const PwaUpdatePrompt: React.FC = () => {
  const [dismissedReady, setDismissedReady] = useState(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(err) {
      console.warn('Service worker registration skipped:', err);
    },
  });

  useEffect(() => {
    if (!offlineReady || dismissedReady) return;
    const timer = window.setTimeout(() => {
      setDismissedReady(true);
      setOfflineReady(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [offlineReady, dismissedReady, setOfflineReady]);

  if (needRefresh) {
    return (
      <div
        className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-[#0F4C81]/30 bg-white p-4 shadow-2xl lg:bottom-5"
        role="status"
      >
        <RefreshCw className="h-5 w-5 shrink-0 text-[#0F4C81]" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#0F172A]">App update ready</p>
          <p className="text-[11px] text-[#64748B]">
            Reload to apply the latest version. Your saved data stays intact.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="rounded-lg bg-[#0F4C81] px-3 py-1.5 text-xs font-bold text-white"
        >
          Update
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="p-1 text-[#64748B]"
          aria-label="Dismiss update notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (offlineReady && !dismissedReady) {
    return (
      <div
        className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-[#0D9488]/40 bg-[#CCFBF1] px-4 py-3 text-[#0F766E] shadow-xl lg:bottom-5"
        role="status"
      >
        <WifiOff className="h-4.5 w-4.5 shrink-0" />
        <p className="text-xs font-bold">
          Core app &amp; OCR engine cached — ready for offline use.
        </p>
        <button
          type="button"
          onClick={() => {
            setDismissedReady(true);
            setOfflineReady(false);
          }}
          className="p-1 text-[#0F766E]"
          aria-label="Dismiss offline ready notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return null;
};
