import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Camera,
  Database,
  Download,
  ExternalLink,
  History,
  Home,
  Info,
  PackageCheck,
  RefreshCw,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { METADATA_SINGLETON_ID } from '../data/models/domain';
import { BrandLogo, OfflineStatusPill } from '../components/SharedUI';
import { usePwaInstall } from '../services/offline/usePwaInstall';
import { toDisplayDate } from '../utils/dateFormat';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  badge?: number;
}

export const AppLayout: React.FC = () => {
  const { strings } = useApp();
  const location = useLocation();
  const pwa = usePwaInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const metadata = useLiveQuery(() => db.databaseMetadata.get(METADATA_SINGLETON_ID), []);
  const holdCount = useLiveQuery(() => db.holdRecords.count(), []) ?? 0;

  const isScannerFullBleed = location.pathname === '/app/scan';

  const primaryNav: NavItem[] = [
    { to: '/app', label: 'Dashboard', icon: Home, end: true },
    { to: '/app/scan', label: strings.scanMedicine, icon: Camera },
    { to: '/app/manual', label: strings.manualSearch, icon: Search },
    { to: '/app/database', label: strings.alertDatabase, icon: Database },
    {
      to: '/app/hold-log',
      label: strings.holdRecords,
      icon: PackageCheck,
      badge: holdCount > 0 ? holdCount : undefined,
    },
    { to: '/app/history', label: strings.scanHistory, icon: History },
    { to: '/app/db-management', label: strings.dbManagement, icon: RefreshCw },
    { to: '/app/settings', label: strings.settings, icon: Settings },
    { to: '/app/about', label: strings.aboutTitle, icon: Info },
  ];

  const mobileTabs: NavItem[] = [
    { to: '/app', label: strings.navHome, icon: Home, end: true },
    { to: '/app/manual', label: strings.navSearch, icon: Search },
    { to: '/app/scan', label: strings.navScan, icon: Camera },
    {
      to: '/app/hold-log',
      label: strings.navHold,
      icon: PackageCheck,
      badge: holdCount > 0 ? holdCount : undefined,
    },
    { to: '/app/settings', label: strings.navMore, icon: Settings },
  ];

  const handleInstallClick = () => {
    if (pwa.canInstall) {
      void pwa.install();
    } else if (pwa.isIosSafari && !pwa.isInstalled) {
      setIosGuideOpen(true);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F7FB] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#D8E1EC] lg:bg-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="border-b border-[#EEF3F8] bg-gradient-to-br from-[#0A3358] to-[#0F4C81] px-5 py-5 text-white">
          <Link to="/app" className="flex items-center gap-3">
            <BrandLogo size={42} className="shadow-md ring-1 ring-white/25" />
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight">{strings.appName}</p>
              <p className="truncate text-[11px] font-medium text-white/80">
                {strings.appSubtitle}
              </p>
            </div>
          </Link>
          <div className="mt-4 flex items-center justify-between gap-2">
            <OfflineStatusPill />
            <span className="truncate font-mono text-[10px] font-semibold text-[#99F6E4]">
              {metadata?.versionName ?? 'Init...'}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#E3EFFB] text-[#0F4C81] shadow-xs'
                      : 'text-[#475569] hover:bg-[#F4F7FB] hover:text-[#0F172A]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        isActive ? 'text-[#0F4C81]' : 'text-[#64748B] group-hover:text-[#0F4C81]'
                      }`}
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#EEF3F8] p-4 space-y-2.5">
          {(pwa.canInstall || (pwa.isIosSafari && !pwa.isInstalled)) && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0F766E]"
            >
              <Download className="h-4 w-4" />
              Install BatchCheck App
            </button>
          )}
          <div className="rounded-xl bg-[#F4F7FB] px-3 py-2 text-[11px] text-[#64748B]">
            <p className="font-semibold text-[#334155]">
              DB Updated: {metadata ? toDisplayDate(metadata.lastUpdatedMillis) : '—'}
            </p>
            <p className="mt-0.5 text-[10.5px]">
              Source: {metadata?.sourceType === 'VERIFIED_OFFICIAL' ? 'Verified Official' : 'DEMO (Synthetic)'}
            </p>
          </div>
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0F4C81] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Project Overview Page
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top Header (hidden on full-bleed scanner) */}
        {!isScannerFullBleed && (
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-r from-[#0A3358] to-[#0F4C81] px-4 py-3 text-white shadow-sm lg:hidden">
            <Link to="/app" className="flex min-w-0 items-center gap-2.5">
              <BrandLogo size={34} className="ring-1 ring-white/25" />
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold leading-tight">{strings.appName}</p>
                <p className="truncate text-[10.5px] text-white/80">
                  {metadata?.versionName ?? 'Initializing…'}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              {pwa.canInstall && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0D9488] px-2.5 py-1 text-[11px] font-bold text-white"
                  aria-label="Install app"
                >
                  <Download className="h-3 w-3" />
                  Install
                </button>
              )}
              <OfflineStatusPill />
            </div>
          </header>
        )}

        <main
          className={`flex-1 ${
            isScannerFullBleed ? 'pb-0' : 'pb-20 lg:pb-8'
          }`}
        >
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        {!isScannerFullBleed && (
          <nav
            className="safe-bottom fixed right-0 bottom-0 left-0 z-30 border-t border-[#D8E1EC] bg-white/95 backdrop-blur-md lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1 pt-1.5">
              {mobileTabs.map((item) => {
                const Icon = item.icon;
                const isScan = item.to === '/app/scan';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10.5px] font-semibold transition ${
                        isScan
                          ? 'text-[#0F766E]'
                          : isActive
                            ? 'text-[#0F4C81]'
                            : 'text-[#64748B]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isScan ? (
                          <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D9488] text-white shadow-lg ring-4 ring-white">
                            <Icon className="h-6 w-6" />
                          </span>
                        ) : (
                          <span
                            className={`relative flex h-7 w-10 items-center justify-center rounded-full transition ${
                              isActive ? 'bg-[#E3EFFB]' : ''
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                            {item.badge !== undefined && (
                              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B45309] px-1 text-[9px] font-bold text-white">
                                {item.badge > 99 ? '99+' : item.badge}
                              </span>
                            )}
                          </span>
                        )}
                        <span className={isScan ? 'mt-0.5 font-bold' : ''}>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* iOS Safari Add-to-Home-Screen Guidance */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-[#0F172A]">Install on iPhone / iPad</h3>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                className="rounded-lg p-1 text-[#64748B]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#475569]">
              <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> to launch BatchCheck offline like an app.</li>
            </ol>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="mt-5 w-full rounded-xl bg-[#0F4C81] py-2.5 text-sm font-bold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
