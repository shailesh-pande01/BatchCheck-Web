import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  Database,
  Eye,
  GitCompareArrows,
  HelpCircle,
  Info,
  MinusCircle,
  PackageCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getDisplayMedicineName,
  getSourceReferenceSummary,
  isAlertDemo,
} from '../data/models/domain';
import { holdLogRepository } from '../data/repositories/holdLogRepository';
import { FieldComparison } from '../features/matching/matchingEngine';
import { APP_LANGUAGES } from '../localization/strings';
import { audioAlertService, AudioStatus } from '../services/audio/audioAlertService';
import {
  ConfirmModal,
  DemoDataBanner,
  DetailRow,
  SafetyDisclaimerBanner,
  StatusPill,
} from '../components/SharedUI';
import { TextNormalizer } from '../utils/textNormalizer';
import { toDisplayDate } from '../utils/dateFormat';

export const ResultPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings, settings, latestResult } = useApp();

  const [audioStatus, setAudioStatus] = useState<AudioStatus>({ kind: 'idle' });
  const [savedHoldId, setSavedHoldId] = useState<number | null>(null);
  const [holdDialogOpen, setHoldDialogOpen] = useState(false);
  const [holdReason, setHoldReason] = useState('');

  useEffect(() => {
    const unsub = audioAlertService.subscribe(setAudioStatus);
    return () => {
      unsub();
      audioAlertService.stop();
    };
  }, []);

  // Auto-speak warning ONLY for MATCH when user enabled automatic audio alerts in Settings
  useEffect(() => {
    if (
      latestResult &&
      latestResult.outcome === 'MATCH' &&
      settings.autoAudioAlertOnMatch
    ) {
      void audioAlertService.playOutcomeAlert('MATCH', settings.language);
    }
  }, [latestResult?.verifiedAtMillis, settings.autoAudioAlertOnMatch, settings.language]);

  // Reset hold state whenever a new verification result arrives
  useEffect(() => {
    setSavedHoldId(null);
    setHoldReason(latestResult?.reasonSummary ?? '');
  }, [latestResult?.verifiedAtMillis]);

  if (!latestResult) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <div className="rounded-3xl border border-[#D8E1EC] bg-white p-8 shadow-xs">
          <p className="text-lg font-bold text-[#0F172A]">No active verification result.</p>
          <p className="mt-2 text-sm text-[#475569]">
            Scan a medicine pack, run a manual batch search, or tap a demo scenario from the
            dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => navigate('/app/scan')}
              className="rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white"
            >
              {strings.scanMedicine}
            </button>
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="rounded-xl border border-[#D8E1EC] px-5 py-2.5 text-sm font-semibold text-[#334155]"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const outcome = latestResult.outcome;
  const candidate = latestResult.primaryCandidate;
  const alert = candidate?.alert ?? null;
  const currentLangOption =
    APP_LANGUAGES.find((l) => l.code === settings.language) ?? APP_LANGUAGES[0];

  const handleConfirmHold = async () => {
    if (savedHoldId !== null) return;
    const id = await holdLogRepository.addToHoldLog({
      medicineName:
        latestResult.scannedInput.combinedDisplayName.trim() ||
        (alert ? getDisplayMedicineName(alert) : 'Unnamed Medicine'),
      batchNumber: latestResult.scannedInput.batchNumber,
      manufacturer:
        latestResult.scannedInput.manufacturer.trim() || alert?.manufacturer || '',
      expiryDate: TextNormalizer.formatYearMonthForDisplay(
        latestResult.scannedInput.expiryDate.trim() || alert?.expiryDate || ''
      ),
      verificationResult: outcome,
      alertType: alert?.alertType ?? 'UNCONFIRMED',
      reasonForHolding: holdReason.trim() || latestResult.reasonSummary,
      sourceReference: alert ? getSourceReferenceSummary(alert) : '',
      isDemoData: alert ? isAlertDemo(alert) : false,
      matchedAlertId: alert?.recordId ?? null,
    });
    setSavedHoldId(id);
    setHoldDialogOpen(false);
  };

  const pageTheme =
    outcome === 'MATCH'
      ? {
          bg: 'bg-[#FEF2F2]',
          accentBg: 'bg-[#B91C1C]',
          accentText: 'text-[#B91C1C]',
          border: 'border-[#FCA5A5]',
          confirmVariant: 'red' as const,
          headerTitle: 'Alert Verdict',
        }
      : outcome === 'NEAR_MATCH'
        ? {
            bg: 'bg-[#FFFBEB]',
            accentBg: 'bg-[#B45309]',
            accentText: 'text-[#B45309]',
            border: 'border-[#FCD34D]',
            confirmVariant: 'amber' as const,
            headerTitle: 'Verification Warning',
          }
        : {
            bg: 'bg-[#F1F5F9]',
            accentBg: 'bg-[#334155]',
            accentText: 'text-[#334155]',
            border: 'border-[#CBD5E1]',
            confirmVariant: 'slate' as const,
            headerTitle: 'Verification Status',
          };

  const isSpeaking = audioStatus.kind === 'speaking';

  return (
    <div className={`min-h-[calc(100dvh-4rem)] ${pageTheme.bg}`}>
      {/* Colored Status Header Bar */}
      <div className={`${pageTheme.accentBg} px-4 py-3.5 text-white shadow-sm sm:px-6`}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/app')}
              className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-white/15"
              aria-label={strings.back}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-extrabold sm:text-lg">{pageTheme.headerTitle}</h1>
              <p className="text-[11px] text-white/85">
                Offline • DB {latestResult.databaseVersionName}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase">
            {strings.offlineBadge}
          </span>
        </div>
      </div>

      <div className="animate-card-enter mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
        {/* Demo Classification Banner */}
        {alert && isAlertDemo(alert) && (
          <DemoDataBanner text={strings.demoAlertBanner} />
        )}

        {/* MATCH RESULT */}
        {outcome === 'MATCH' && alert && candidate && (
          <>
            <div className="rounded-3xl bg-[#B91C1C] p-6 text-center text-white shadow-lg">
              <div className="mx-auto flex h-15 w-15 items-center justify-center rounded-full bg-white/20">
                <AlertCircle className="h-9 w-9 text-white" />
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-wide sm:text-3xl">
                {strings.matchTitle}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-white/90 sm:text-base">
                {strings.matchSubtitle}
              </p>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-[#B91C1C] bg-white p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
              <p className="text-sm font-bold leading-relaxed text-[#B91C1C] sm:text-base">
                {strings.matchInstruction}
              </p>
            </div>

            <AudioControlCard
              accentBg="bg-[#B91C1C] hover:bg-[#991B1B]"
              accentText="text-[#B91C1C]"
              languageName={currentLangOption.nativeName}
              audioStatus={audioStatus}
              isSpeaking={isSpeaking}
              stopLabel={strings.stopAudio}
              onPlay={() => void audioAlertService.playOutcomeAlert('MATCH', settings.language)}
              onStop={() => audioAlertService.stop()}
            />

            <div className="rounded-2xl border border-[#FCA5A5] bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3">
                <h3 className="text-base font-extrabold text-[#B91C1C]">
                  {strings.matchedAlertLabel}
                </h3>
                <StatusPill className="bg-[#FEF2F2] text-[#B91C1C]">{alert.alertType}</StatusPill>
              </div>
              <DetailRow label={strings.medicineNameLabel} value={getDisplayMedicineName(alert)} />
              <DetailRow
                label={strings.batchNumberLabel}
                value={latestResult.scannedInput.batchNumber}
                mono
                valueClassName="text-[#B91C1C]"
              />
              <DetailRow label={strings.manufacturerLabel} value={alert.manufacturer} />
              <DetailRow
                label={strings.expiryDateLabel}
                value={TextNormalizer.formatYearMonthForDisplay(alert.expiryDate)}
              />
              <DetailRow label={strings.alertTypeLabel} value={alert.alertType} />
              <DetailRow label={strings.alertMonthLabel} value={alert.alertMonth} />
              <DetailRow label={strings.sourceRefLabel} value={getSourceReferenceSummary(alert)} />
              {alert.failureReason && (
                <div className="mt-3 rounded-xl bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#7F1D1D] sm:text-sm">
                  {alert.failureReason}
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  savedHoldId !== null ? navigate('/app/hold-log') : setHoldDialogOpen(true)
                }
                className={`flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold text-white shadow-sm transition sm:text-base ${
                  savedHoldId !== null
                    ? 'bg-[#0F4C81] hover:bg-[#0A3358]'
                    : 'bg-[#B91C1C] hover:bg-[#991B1B]'
                }`}
              >
                {savedHoldId !== null ? (
                  <>
                    <Check className="h-5 w-5" />
                    {strings.addedToHoldLog} — View Hold Log
                  </>
                ) : (
                  <>
                    <PackageCheck className="h-5 w-5" />
                    {strings.addToHoldLog}
                  </>
                )}
              </button>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => navigate(`/app/database/${encodeURIComponent(alert.recordId)}`)}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#FCA5A5] bg-white text-sm font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <Eye className="h-4.5 w-4.5" />
                  {strings.viewAlertDetails}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app/scan')}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#0F4C81] bg-white text-sm font-bold text-[#0F4C81] hover:bg-[#E3EFFB]"
                >
                  <Camera className="h-4.5 w-4.5" />
                  {strings.scanNextMedicine}
                </button>
              </div>
            </div>
          </>
        )}

        {/* NEAR MATCH RESULT */}
        {outcome === 'NEAR_MATCH' && alert && candidate && (
          <>
            <div className="rounded-3xl bg-[#B45309] p-6 text-center text-white shadow-lg">
              <div className="mx-auto flex h-15 w-15 items-center justify-center rounded-full bg-white/20">
                <HelpCircle className="h-9 w-9 text-white" />
              </div>
              <h2 className="mt-3 text-xl font-extrabold tracking-wide sm:text-2xl">
                {strings.nearMatchTitle}
              </h2>
              <p className="mt-1.5 text-sm text-white/95">{strings.nearMatchSubtitle}</p>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-[#B45309] bg-white p-4">
              <GitCompareArrows className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A] sm:text-base">
                  {strings.nearMatchInstruction}
                </p>
                <p className="text-xs font-medium text-[#B45309] sm:text-sm">
                  {latestResult.reasonSummary}
                </p>
              </div>
            </div>

            <AudioControlCard
              accentBg="bg-[#B45309] hover:bg-[#92400E]"
              accentText="text-[#B45309]"
              languageName={currentLangOption.nativeName}
              audioStatus={audioStatus}
              isSpeaking={isSpeaking}
              stopLabel={strings.stopAudio}
              onPlay={() =>
                void audioAlertService.playOutcomeAlert('NEAR_MATCH', settings.language)
              }
              onStop={() => audioAlertService.stop()}
            />

            {/* Field-by-field comparison */}
            <div className="space-y-3 rounded-2xl border border-[#FCD34D] bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                {strings.fieldComparisonLabel}
              </h3>
              <div className="space-y-2.5">
                {candidate.fieldComparisons.map((cmp) => (
                  <ComparisonRow key={cmp.fieldName} cmp={cmp} />
                ))}
              </div>
            </div>

            {/* Differences list */}
            {candidate.differences.length > 0 && (
              <div className="rounded-2xl border border-[#FCD34D] bg-white p-5">
                <h3 className="text-sm font-extrabold text-[#B45309] uppercase tracking-wide">
                  {strings.differencesLabel}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm text-[#0F172A]">
                  {candidate.differences.map((diff, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]" />
                      <span>{diff}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-[#D8E1EC] bg-white p-5">
              <DetailRow label={strings.possibleMatchLabel} value={getDisplayMedicineName(alert)} />
              <DetailRow label={strings.alertTypeLabel} value={alert.alertType} />
              <DetailRow label={strings.alertMonthLabel} value={alert.alertMonth} />
              <DetailRow label={strings.sourceRefLabel} value={getSourceReferenceSummary(alert)} />
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate(`/app/database/${encodeURIComponent(alert.recordId)}`)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#B45309] text-sm font-bold text-white shadow-sm hover:bg-[#92400E]"
              >
                <Eye className="h-4.5 w-4.5" />
                {strings.viewAlertDetails}
              </button>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    savedHoldId !== null ? navigate('/app/hold-log') : setHoldDialogOpen(true)
                  }
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#0F4C81] text-sm font-bold text-white hover:bg-[#0A3358]"
                >
                  {savedHoldId !== null ? (
                    <>
                      <Check className="h-4.5 w-4.5" />
                      {strings.addedToHoldLog} — View
                    </>
                  ) : (
                    <>
                      <PackageCheck className="h-4.5 w-4.5" />
                      {strings.addToHoldLog}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app/scan')}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#334155] bg-white text-sm font-bold text-[#334155] hover:bg-[#F1F5F9]"
                >
                  <Camera className="h-4.5 w-4.5" />
                  {strings.scanNextMedicine}
                </button>
              </div>
            </div>
          </>
        )}

        {/* NOT LISTED RESULT — neutral slate blue-grey, NEVER green, NEVER says SAFE! */}
        {outcome === 'NOT_LISTED' && (
          <>
            <div className="rounded-3xl bg-[#334155] p-6 text-center text-white shadow-md">
              <div className="mx-auto flex h-15 w-15 items-center justify-center rounded-full bg-white/15">
                <MinusCircle className="h-9 w-9 text-white" />
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-wide sm:text-3xl">
                {strings.notListedTitle}
              </h2>
              <p className="mt-1.5 text-sm text-white/90 sm:text-base">
                {strings.notListedSubtitle}
              </p>
            </div>

            <SafetyDisclaimerBanner
              headline={strings.notListedWarningHeadline}
              body={strings.notListedWarningBody}
            />

            <AudioControlCard
              accentBg="bg-[#334155] hover:bg-[#1E293B]"
              accentText="text-[#334155]"
              languageName={currentLangOption.nativeName}
              audioStatus={audioStatus}
              isSpeaking={isSpeaking}
              stopLabel={strings.stopAudio}
              onPlay={() =>
                void audioAlertService.playOutcomeAlert('NOT_LISTED', settings.language)
              }
              onStop={() => audioAlertService.stop()}
            />

            <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5">
              <div className="mb-2 flex items-center gap-2 border-b border-[#EEF3F8] pb-3 text-[#334155]">
                <Info className="h-4.5 w-4.5" />
                <h3 className="text-base font-bold">{strings.scannedDetailsLabel}</h3>
              </div>
              <DetailRow
                label={strings.medicineNameLabel}
                value={latestResult.scannedInput.combinedDisplayName}
              />
              <DetailRow
                label={strings.batchNumberLabel}
                value={latestResult.scannedInput.batchNumber}
                mono
              />
              <DetailRow
                label={strings.manufacturerLabel}
                value={latestResult.scannedInput.manufacturer}
              />
              <DetailRow
                label={strings.expiryDateLabel}
                value={
                  latestResult.scannedInput.expiryDate
                    ? TextNormalizer.formatYearMonthForDisplay(latestResult.scannedInput.expiryDate)
                    : '—'
                }
              />
              <div className="my-2 border-t border-[#D8E1EC]" />
              <DetailRow label="Database Version" value={latestResult.databaseVersionName} />
              <DetailRow
                label="Last Updated"
                value={toDisplayDate(latestResult.databaseLastUpdatedMillis)}
              />
            </div>

            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate('/app/scan')}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#0F4C81] text-sm font-bold text-white hover:bg-[#0A3358]"
              >
                <Camera className="h-4.5 w-4.5" />
                {strings.scanNextMedicine}
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/db-management')}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#334155] bg-white text-sm font-bold text-[#334155] hover:bg-[#F1F5F9]"
              >
                <Database className="h-4.5 w-4.5" />
                {strings.viewDatabaseInfo}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Add to Hold Log Dialog */}
      <ConfirmModal
        open={holdDialogOpen}
        title={strings.addToHoldLog}
        message={`Record this pack in the local quarantine/hold log with batch ${latestResult.scannedInput.batchNumber}?`}
        confirmLabel="Save Record"
        confirmVariant={pageTheme.confirmVariant}
        onConfirm={() => void handleConfirmHold()}
        onDismiss={() => setHoldDialogOpen(false)}
      >
        <label className="mb-1 block text-xs font-bold text-[#334155]" htmlFor="holdReason">
          Reason for Holding
        </label>
        <textarea
          id="holdReason"
          rows={3}
          value={holdReason}
          onChange={(e) => setHoldReason(e.target.value)}
          className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-sm text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none"
        />
      </ConfirmModal>
    </div>
  );
};

const ComparisonRow: React.FC<{ cmp: FieldComparison }> = ({ cmp }) => {
  const pillStyle = {
    MATCHES: { bg: 'bg-[#E0F2FE] text-[#0A3358]', tag: 'AGREES' },
    CONFLICTS: { bg: 'bg-[#FEF2F2] text-[#B91C1C]', tag: 'DIFFERS' },
    SIMILAR_OCR_CONFUSION: { bg: 'bg-[#FFFBEB] text-[#B45309]', tag: '0/O/1/I/5/S/8/B' },
    SIMILAR_FUZZY: { bg: 'bg-[#FFFBEB] text-[#B45309]', tag: 'SIMILAR' },
    MISSING: { bg: 'bg-[#F1F5F9] text-[#64748B]', tag: 'MISSING' },
    UNCERTAIN: { bg: 'bg-[#FFFBEB] text-[#B45309]', tag: 'CHECK' },
  }[cmp.status];

  const isBatch = cmp.fieldName.includes('Batch');

  return (
    <div className="rounded-xl bg-[#EEF3F8] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#0F172A] sm:text-sm">{cmp.fieldName}</span>
        <StatusPill className={pillStyle.bg}>{pillStyle.tag}</StatusPill>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-3 text-xs sm:text-sm">
        <div>
          <p className="text-[11px] text-[#64748B]">Scanned</p>
          <p className={`mt-0.5 font-semibold text-[#0F172A] break-words ${isBatch ? 'font-mono' : ''}`}>
            {cmp.scannedValue}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#64748B]">Alert Record</p>
          <p className={`mt-0.5 font-semibold text-[#0F172A] break-words ${isBatch ? 'font-mono' : ''}`}>
            {cmp.alertValue}
          </p>
        </div>
      </div>
      {cmp.note && (
        <p className={`mt-2 text-[11px] font-semibold ${pillStyle.bg.split(' ')[1]}`}>
          {cmp.note}
        </p>
      )}
    </div>
  );
};

const AudioControlCard: React.FC<{
  accentBg: string;
  accentText: string;
  languageName: string;
  audioStatus: AudioStatus;
  isSpeaking: boolean;
  stopLabel: string;
  onPlay: () => void;
  onStop: () => void;
}> = ({ accentBg, accentText, languageName, audioStatus, isSpeaking, stopLabel, onPlay, onStop }) => (
  <div className="rounded-2xl border border-[#D8E1EC] bg-white p-4">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Volume2 className={`h-5 w-5 shrink-0 ${accentText}`} />
        <div>
          <p className="text-sm font-bold text-[#0F172A]">Voice Alert • {languageName}</p>
          <p className="text-[11px] text-[#64748B]">
            Offline bundled audio clip / Web Speech API
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={isSpeaking ? onStop : onPlay}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition sm:text-sm ${accentBg}`}
      >
        {isSpeaking ? (
          <>
            <Square className="h-3.5 w-3.5 fill-current" />
            {stopLabel}
          </>
        ) : (
          <>
            <Volume2 className="h-4 w-4" />
            Play
          </>
        )}
      </button>
    </div>

    {audioStatus.kind === 'fallback' && (
      <p className="mt-2.5 rounded-lg bg-[#FFFBEB] px-3 py-1.5 text-[11px] font-medium text-[#B45309]">
        {audioStatus.message}
      </p>
    )}
    {audioStatus.kind === 'unavailable' && (
      <p className="mt-2.5 rounded-lg bg-[#FEF2F2] px-3 py-1.5 text-[11px] font-medium text-[#B91C1C]">
        {audioStatus.message}
      </p>
    )}
  </div>
);
