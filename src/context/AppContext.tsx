import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguage, AppSettings } from '../data/models/domain';
import { ensureDatabaseSeeded } from '../data/repositories/databaseSeeder';
import { settingsRepository } from '../data/repositories/settingsRepository';
import { VerificationResult } from '../features/matching/matchingEngine';
import { BatchCheckStrings, getStrings } from '../localization/strings';

export interface PendingMedicineDraft {
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  manufacturer: string;
  rawOcrText: string;
  inputSource: 'CAMERA_OCR' | 'MANUAL';
}

const EMPTY_DRAFT: PendingMedicineDraft = {
  medicineName: '',
  strength: '',
  batchNumber: '',
  manufacturingDate: '',
  expiryDate: '',
  manufacturer: '',
  rawOcrText: '',
  inputSource: 'MANUAL',
};

type CompletedResult = Extract<VerificationResult, { kind: 'completed' }>;

interface AppContextValue {
  settings: AppSettings;
  strings: BatchCheckStrings;
  dbReady: boolean;
  dbInitError: string | null;
  pendingDraft: PendingMedicineDraft;
  latestResult: CompletedResult | null;
  setLanguage: (lang: AppLanguage) => void;
  setAutoAudioAlertOnMatch: (enabled: boolean) => void;
  setPendingDraft: (draft: PendingMedicineDraft) => void;
  clearPendingDraft: () => void;
  setLatestResult: (result: CompletedResult | null) => void;
  retryInitDb: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LATEST_RESULT_STORAGE_KEY = 'batchcheck_latest_result_session';

function loadSessionResult(): CompletedResult | null {
  try {
    const raw = sessionStorage.getItem(LATEST_RESULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompletedResult;
    if (parsed && parsed.kind === 'completed' && parsed.outcome && parsed.scannedInput) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => settingsRepository.load());
  const [dbReady, setDbReady] = useState(false);
  const [dbInitError, setDbInitError] = useState<string | null>(null);
  const [pendingDraft, setPendingDraftState] = useState<PendingMedicineDraft>(EMPTY_DRAFT);
  const [latestResult, setLatestResultState] = useState<CompletedResult | null>(() =>
    loadSessionResult()
  );
  const [initAttempt, setInitAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setDbInitError(null);
    ensureDatabaseSeeded()
      .then(() => {
        if (active) setDbReady(true);
      })
      .catch((err) => {
        if (active) {
          setDbInitError(
            err instanceof Error ? err.message : 'Unable to initialize offline IndexedDB database.'
          );
          setDbReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [initAttempt]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    settingsRepository.setLanguage(lang);
    setSettings((prev) => ({ ...prev, language: lang }));
  }, []);

  const setAutoAudioAlertOnMatch = useCallback((enabled: boolean) => {
    settingsRepository.setAutoAudioAlertOnMatch(enabled);
    setSettings((prev) => ({ ...prev, autoAudioAlertOnMatch: enabled }));
  }, []);

  const setPendingDraft = useCallback((draft: PendingMedicineDraft) => {
    setPendingDraftState(draft);
  }, []);

  const clearPendingDraft = useCallback(() => {
    setPendingDraftState(EMPTY_DRAFT);
  }, []);

  const setLatestResult = useCallback((result: CompletedResult | null) => {
    setLatestResultState(result);
    try {
      if (result) {
        sessionStorage.setItem(LATEST_RESULT_STORAGE_KEY, JSON.stringify(result));
      } else {
        sessionStorage.removeItem(LATEST_RESULT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, []);

  const retryInitDb = useCallback(() => {
    setInitAttempt((n) => n + 1);
  }, []);

  const strings = useMemo(() => getStrings(settings.language), [settings.language]);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      strings,
      dbReady,
      dbInitError,
      pendingDraft,
      latestResult,
      setLanguage,
      setAutoAudioAlertOnMatch,
      setPendingDraft,
      clearPendingDraft,
      setLatestResult,
      retryInitDb,
    }),
    [
      settings,
      strings,
      dbReady,
      dbInitError,
      pendingDraft,
      latestResult,
      setLanguage,
      setAutoAudioAlertOnMatch,
      setPendingDraft,
      clearPendingDraft,
      setLatestResult,
      retryInitDb,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
