import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Camera,
  ChevronRight,
  Database,
  FlaskConical,
  History,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  Settings,
  Shield,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { DEMO_SCENARIOS, DemoScenario, METADATA_SINGLETON_ID } from '../data/models/domain';
import { verifyMedicineOffline } from '../features/matching/verifyMedicine';
import {
  OfflineStatusPill,
  OutcomeBadge,
  SafetyDisclaimerBanner,
} from '../components/SharedUI';
import { toDisplayDate } from '../utils/dateFormat';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { strings, setLatestResult, dbInitError, retryInitDb } = useApp();
  const [runningScenarioId, setRunningScenarioId] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);

  const stats = useLiveQuery(async () => {
    const [totalAlerts, totalScanned, totalFlaggedMatches, totalHoldItems] = await Promise.all([
      db.medicineAlerts.count(),
      db.scanHistory.count(),
      db.scanHistory.where('verificationResult').anyOf(['MATCH', 'NEAR_MATCH']).count(),
      db.holdRecords.count(),
    ]);
    return { totalAlerts, totalScanned, totalFlaggedMatches, totalHoldItems };
  }, []);

  const metadata = useLiveQuery(() => db.databaseMetadata.get(METADATA_SINGLETON_ID), []);

  const handleRunDemo = async (scenario: DemoScenario) => {
    if (runningScenarioId) return;
    setRunningScenarioId(scenario.id);
    setDemoError(null);
    try {
      const result = await verifyMedicineOffline(
        {
          medicineName: scenario.medicineName,
          strength: scenario.strength,
          batchNumber: scenario.batchNumber,
          manufacturingDate: scenario.manufacturingDate,
          expiryDate: scenario.expiryDate,
          manufacturer: scenario.manufacturer,
          inputSource: 'DEMO',
        },
        true
      );
      if (result.kind === 'completed') {
        setLatestResult(result);
        navigate('/app/result');
      } else {
        setDemoError(result.message);
      }
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to execute demo scenario.');
    } finally {
      setRunningScenarioId(null);
    }
  };

  const statItems = [
    {
      value: stats?.totalAlerts ?? 0,
      label: strings.statAlerts,
      bar: 'bg-[#0F4C81]',
      text: 'text-[#0F4C81]',
      to: '/app/database',
    },
    {
      value: stats?.totalScanned ?? 0,
      label: strings.statScanned,
      bar: 'bg-[#0F766E]',
      text: 'text-[#0F766E]',
      to: '/app/history',
    },
    {
      value: stats?.totalFlaggedMatches ?? 0,
      label: strings.statFlagged,
      bar: 'bg-[#B91C1C]',
      text: 'text-[#B91C1C]',
      to: '/app/history',
    },
    {
      value: stats?.totalHoldItems ?? 0,
      label: strings.statHoldLog,
      bar: 'bg-[#B45309]',
      text: 'text-[#B45309]',
      to: '/app/hold-log',
    },
  ];

  const quickActions = [
    {
      title: strings.manualSearch,
      to: '/app/manual',
      icon: Search,
      tint: 'text-[#0F4C81]',
      bg: 'bg-[#E3EFFB]',
    },
    {
      title: strings.alertDatabase,
      to: '/app/database',
      icon: Database,
      tint: 'text-[#0F766E]',
      bg: 'bg-[#CCFBF1]',
    },
    {
      title: strings.holdRecords,
      to: '/app/hold-log',
      icon: PackageCheck,
      tint: 'text-[#B45309]',
      bg: 'bg-[#FFFBEB]',
    },
    {
      title: strings.scanHistory,
      to: '/app/history',
      icon: History,
      tint: 'text-[#334155]',
      bg: 'bg-[#F1F5F9]',
    },
    {
      title: strings.dbManagement,
      to: '/app/db-management',
      icon: RefreshCw,
      tint: 'text-[#1D6FA5]',
      bg: 'bg-[#E3EFFB]',
    },
    {
      title: strings.settings,
      to: '/app/settings',
      icon: Settings,
      tint: 'text-[#475569]',
      bg: 'bg-[#EEF3F8]',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A3358] via-[#0F4C81] to-[#1D6FA5] p-5 text-white shadow-md sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0D9488] shadow-inner">
              <Shield className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {strings.appName}
              </h1>
              <p className="text-xs font-medium text-white/85 sm:text-sm">
                {strings.appSubtitle}
              </p>
            </div>
          </div>
          <OfflineStatusPill />
        </div>

        <Link
          to="/app/db-management"
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 transition hover:bg-white/18"
        >
          <div className="flex min-w-0 items-center gap-3">
            <HardDrive className="h-4.5 w-4.5 shrink-0 text-[#99F6E4]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold sm:text-sm">
                DB: {metadata?.versionName ?? 'Initializing…'}
              </p>
              <p className="truncate text-[11px] text-white/80">
                Updated: {metadata ? toDisplayDate(metadata.lastUpdatedMillis) : '—'} •{' '}
                {metadata?.sourceType ?? 'DEMO'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 shrink-0 text-white/80" />
        </Link>
      </section>

      {dbInitError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          <span>Local database initialization issue: {dbInitError}</span>
          <button
            type="button"
            onClick={retryInitDb}
            className="rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Primary Scan Medicine CTA Card */}
      <section className="rounded-3xl border border-[#0D9488]/35 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#CCFBF1] text-[#0F766E]">
              <Camera className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#0A3358] sm:text-xl">
                {strings.scanMedicine}
              </h2>
              <p className="mt-0.5 max-w-lg text-sm text-[#475569]">
                {strings.scanMedicineDesc}
              </p>
            </div>
          </div>
          <Link
            to="/app/scan"
            className="inline-flex h-13 shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-[#0D9488] px-7 text-sm font-extrabold tracking-wide text-white shadow-sm transition hover:bg-[#0F766E] sm:text-base"
          >
            <Camera className="h-5 w-5" />
            {strings.scanMedicine}
          </Link>
        </div>
      </section>

      {/* Live Local Verification Summary */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">Local Verification Summary</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statItems.map((s) => (
            <Link
              key={s.label}
              to={s.to}
              className="flex items-center gap-3.5 rounded-2xl border border-[#D8E1EC] bg-white p-4 shadow-xs transition hover:border-[#0F4C81]/40 hover:shadow-sm"
            >
              <span className={`h-10 w-1.5 shrink-0 rounded-full ${s.bar}`} />
              <div className="min-w-0">
                <p className={`text-2xl font-extrabold leading-none ${s.text}`}>{s.value}</p>
                <p className="mt-1 truncate text-xs font-medium text-[#475569]">{s.label}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tools & Records Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">Tools & Records</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="flex h-26 flex-col justify-between rounded-2xl border border-[#D8E1EC] bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#0F4C81]/35 hover:shadow-sm"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${action.bg} ${action.tint}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="line-clamp-2 text-[13px] font-bold leading-snug text-[#0F172A]">
                  {action.title}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Demo Scenarios Card (uses real IndexedDB + MatchingEngine!) */}
      <section className="rounded-3xl border border-[#C7D2FE] bg-[#EEF2FF] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#3730A3]">
            <FlaskConical className="h-5 w-5" />
            <h2 className="text-base font-extrabold tracking-wide">{strings.tryDemoTitle}</h2>
          </div>
          {runningScenarioId && <Loader2 className="h-4.5 w-4.5 animate-spin text-[#3730A3]" />}
        </div>
        <p className="mt-1 text-xs text-[#475569] sm:text-sm">{strings.tryDemoSubtitle}</p>

        {demoError && (
          <p className="mt-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
            {demoError}
          </p>
        )}

        <div className="mt-4 space-y-2.5">
          {DEMO_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              disabled={runningScenarioId !== null}
              onClick={() => void handleRunDemo(scenario)}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#C7D2FE] bg-white px-3.5 py-3 text-left transition hover:border-[#3730A3] hover:shadow-xs disabled:opacity-60"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-extrabold text-[#3730A3]">
                {scenario.number}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0F172A]">
                    Demo {scenario.number}: {scenario.title}
                  </span>
                  <OutcomeBadge outcome={scenario.expectedOutcome} />
                </div>
                <p className="mt-0.5 truncate text-xs text-[#64748B]">{scenario.subtitle}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B]" />
            </button>
          ))}
        </div>
      </section>

      {/* Bottom Mandatory Safety Warning */}
      <SafetyDisclaimerBanner headline="NOT LISTED DOES NOT MEAN SAFE." body={strings.homeDisclaimer} />
    </div>
  );
};
