import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  HardDrive,
  Info,
  Languages,
  ShieldCheck,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { METADATA_SINGLETON_ID } from '../data/models/domain';
import { scanHistoryRepository } from '../data/repositories/scanHistoryRepository';
import { APP_LANGUAGES } from '../localization/strings';
import { audioAlertService, AudioStatus } from '../services/audio/audioAlertService';
import { usePwaInstall } from '../services/offline/usePwaInstall';
import { ConfirmModal, DetailRow } from '../components/SharedUI';
import { toDisplayDate } from '../utils/dateFormat';

export const APP_VERSION = '1.0.0';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings, settings, setLanguage, setAutoAudioAlertOnMatch } = useApp();
  const pwa = usePwaInstall();

  const metadata = useLiveQuery(() => db.databaseMetadata.get(METADATA_SINGLETON_ID), []);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>({ kind: 'idle' });
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [historyCleared, setHistoryCleared] = useState(false);

  useEffect(() => {
    const unsub = audioAlertService.subscribe(setAudioStatus);
    return () => {
      unsub();
      audioAlertService.stop();
    };
  }, []);

  const handleClearHistory = async () => {
    await scanHistoryRepository.clearAll();
    setHistoryCleared(true);
    setClearConfirmOpen(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/app')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-[#0F4C81] hover:bg-[#E3EFFB]"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-[#0A3358] sm:text-2xl">
            {strings.settings}
          </h1>
          <p className="text-xs text-[#64748B] sm:text-sm">
            Language, audio alerts, offline app &amp; privacy
          </p>
        </div>
      </div>

      {/* Language Selection */}
      <section className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-[#0F4C81]">
          <Languages className="h-5 w-5" />
          <h2 className="text-base font-extrabold text-[#0F172A]">{strings.languageTitle}</h2>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {APP_LANGUAGES.map((lang) => {
            const selected = settings.language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-[#0F4C81] bg-[#E3EFFB]'
                    : 'border-transparent bg-[#EEF3F8] hover:border-[#CBD5E1]'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{lang.nativeName}</p>
                  <p className="text-[11px] text-[#64748B]">{lang.displayName}</p>
                </div>
                <span
                  className={`h-4.5 w-4.5 rounded-full border-2 ${
                    selected
                      ? 'border-[#0F4C81] bg-[#0F4C81] ring-2 ring-inset ring-white'
                      : 'border-[#94A3B8] bg-white'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio Alerts */}
      <section className="space-y-4 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">{strings.autoAudioTitle}</h2>
            <p className="mt-0.5 text-xs text-[#475569] sm:text-sm">{strings.autoAudioDesc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoAudioAlertOnMatch}
            onClick={() => setAutoAudioAlertOnMatch(!settings.autoAudioAlertOnMatch)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${
              settings.autoAudioAlertOnMatch ? 'bg-[#0D9488]' : 'bg-[#CBD5E1]'
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                settings.autoAudioAlertOnMatch ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => void audioAlertService.playOutcomeAlert('MATCH', settings.language)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C81] text-sm font-bold text-white hover:bg-[#0A3358]"
        >
          <Volume2 className="h-4.5 w-4.5" />
          {strings.testAudioButton}
        </button>

        {audioStatus.kind === 'fallback' && (
          <p className="rounded-xl bg-[#FFFBEB] px-3 py-2 text-xs font-medium text-[#B45309]">
            {audioStatus.message}
          </p>
        )}
        {audioStatus.kind === 'unavailable' && (
          <p className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
            {audioStatus.message}
          </p>
        )}
      </section>

      {/* PWA Installation */}
      <section className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-[#0F766E]">
          <Download className="h-5 w-5" />
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Offline App Installation (PWA)
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">
          {pwa.isInstalled
            ? 'BatchCheck is installed on this device and configured for offline shell and database access.'
            : pwa.canInstall
              ? 'Install BatchCheck directly to your home screen or desktop for faster offline launch.'
              : pwa.isIosSafari
                ? 'On iPhone / iPad Safari, tap Share → Add to Home Screen to install BatchCheck.'
                : 'Open in Chrome, Edge, or Android Chrome over HTTPS (or localhost) to install as a standalone Progressive Web App. Essential resources cache automatically after first load.'}
        </p>
        {pwa.canInstall && (
          <button
            type="button"
            onClick={() => void pwa.install()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] text-sm font-bold text-white hover:bg-[#0F766E]"
          >
            <Download className="h-4 w-4" />
            Install BatchCheck
          </button>
        )}
      </section>

      {/* Database & History */}
      <section className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <Link
          to="/app/db-management"
          className="flex items-center justify-between gap-3 rounded-xl p-2 hover:bg-[#F4F7FB]"
        >
          <div className="flex items-center gap-3">
            <HardDrive className="h-5 w-5 text-[#0F4C81]" />
            <div>
              <p className="text-sm font-bold text-[#0F172A]">Database Information</p>
              <p className="text-xs text-[#64748B]">
                {metadata?.versionName ?? '—'} • Updated{' '}
                {metadata ? toDisplayDate(metadata.lastUpdatedMillis) : '—'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 text-[#64748B]" />
        </Link>
        <div className="border-t border-[#EEF3F8] pt-3">
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-white text-sm font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
          >
            <Trash2 className="h-4 w-4" />
            {strings.clearHistory}
          </button>
          {historyCleared && (
            <p className="mt-2 text-center text-xs font-semibold text-[#0F766E]">
              Scan history cleared.
            </p>
          )}
        </div>
      </section>

      {/* Privacy & App Info */}
      <section className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-[#0F766E]">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-base font-extrabold text-[#0F172A]">Privacy Information</h2>
        </div>
        <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">
          All camera OCR (Tesseract.js WASM), batch lookups, scan history, and quarantine logs stay
          strictly inside your browser on this device. No medicine photos are uploaded, no analytics
          trackers run, and no backend account is required.
        </p>
        <div className="border-t border-[#EEF3F8] pt-2">
          <DetailRow label="Application Version" value={APP_VERSION} mono />
        </div>
        <Link
          to="/app/about"
          className="flex items-center justify-between rounded-xl border-t border-[#EEF3F8] pt-3 text-sm font-bold text-[#0F4C81] hover:underline"
        >
          <span className="inline-flex items-center gap-2">
            <Info className="h-4.5 w-4.5" />
            {strings.aboutTitle}
          </span>
          <ChevronRight className="h-4.5 w-4.5" />
        </Link>
      </section>

      <ConfirmModal
        open={clearConfirmOpen}
        title="Clear Scan History?"
        message="Delete all saved scan history records from this device? Hold/quarantine records and alert records will remain intact."
        confirmLabel="Clear History"
        confirmVariant="red"
        onConfirm={() => void handleClearHistory()}
        onDismiss={() => setClearConfirmOpen(false)}
      />
    </div>
  );
};
