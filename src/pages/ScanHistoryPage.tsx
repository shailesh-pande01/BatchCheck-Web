import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Eye, History, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { ScanHistoryEntity, VerificationOutcome } from '../data/models/domain';
import { scanHistoryRepository } from '../data/repositories/scanHistoryRepository';
import {
  ConfirmModal,
  DetailRow,
  EmptyStateCard,
  OutcomeBadge,
  StatusPill,
} from '../components/SharedUI';
import { TextNormalizer } from '../utils/textNormalizer';
import { toDisplayDateTime } from '../utils/dateFormat';

export const ScanHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings } = useApp();

  const [filter, setFilter] = useState<VerificationOutcome | null>(null);
  const [selected, setSelected] = useState<ScanHistoryEntity | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const entries =
    useLiveQuery(async () => {
      if (!filter) {
        return db.scanHistory.orderBy('timestampMillis').reverse().toArray();
      }
      const list = await db.scanHistory
        .where('verificationResult')
        .equals(filter)
        .toArray();
      return list.sort((a, b) => b.timestampMillis - a.timestampMillis);
    }, [filter]) ?? [];

  const handleClearAll = async () => {
    await scanHistoryRepository.clearAll();
    setClearConfirmOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              {strings.scanHistory}
            </h1>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {entries.length} check(s) recorded
            </p>
          </div>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {strings.clearHistory}
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#D8E1EC] bg-white p-3">
        {(
          [
            [null, strings.filterAll],
            ['MATCH', 'MATCH'],
            ['NEAR_MATCH', 'NEAR MATCH'],
            ['NOT_LISTED', 'NOT LISTED'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={label}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
              filter === key
                ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                : 'border-[#D8E1EC] bg-[#F4F7FB] text-[#475569] hover:border-[#0F4C81]/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Entries */}
      {entries.length === 0 ? (
        <EmptyStateCard
          icon={<History className="h-7 w-7" />}
          title="No scan history yet"
          message="Completed camera scans, manual checks, and demo verifications are saved here automatically."
        />
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelected(entry)}
              className="block w-full rounded-2xl border border-[#D8E1EC] bg-white p-4 text-left shadow-xs transition hover:border-[#0F4C81]/40 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <OutcomeBadge outcome={entry.verificationResult} />
                  <StatusPill className="bg-[#EEF3F8] text-[#475569]">
                    {entry.inputSource === 'CAMERA_OCR'
                      ? 'OCR'
                      : entry.inputSource === 'DEMO'
                        ? 'DEMO'
                        : 'MANUAL'}
                  </StatusPill>
                </div>
                <span className="font-mono text-[11px] font-medium text-[#64748B]">
                  {entry.databaseVersionUsed}
                </span>
              </div>
              <p className="mt-2 text-base font-bold text-[#0F172A]">
                {TextNormalizer.combineMedicineDisplay(entry.medicineName, entry.strength)}
              </p>
              <p className="mt-0.5 text-xs text-[#475569] sm:text-sm">
                Batch: <span className="font-mono font-semibold">{entry.batchNumber}</span> •{' '}
                {toDisplayDateTime(entry.timestampMillis)}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="animate-card-enter w-full max-w-md rounded-2xl border border-[#D8E1EC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <OutcomeBadge outcome={selected.verificationResult} />
                <h2 className="text-lg font-bold text-[#0F172A]">Scan Details</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#EEF3F8]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4">
              <DetailRow
                label={strings.medicineNameLabel}
                value={TextNormalizer.combineMedicineDisplay(
                  selected.medicineName,
                  selected.strength
                )}
              />
              <DetailRow label={strings.batchNumberLabel} value={selected.batchNumber} mono />
              <DetailRow label={strings.manufacturerLabel} value={selected.manufacturer} />
              <DetailRow label={strings.expiryDateLabel} value={selected.expiryDate} />
              <DetailRow label="Input Mode" value={selected.inputSource} />
              <DetailRow label="Checked At" value={toDisplayDateTime(selected.timestampMillis)} />
              <DetailRow label="DB Version" value={selected.databaseVersionUsed} />
              {selected.sourceReference && (
                <DetailRow label={strings.sourceRefLabel} value={selected.sourceReference} />
              )}
              <p className="mt-3 rounded-xl bg-[#F4F7FB] p-3 text-xs leading-relaxed text-[#475569]">
                {selected.reasonSummary}
              </p>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-[#D8E1EC] px-4 py-2 text-sm font-semibold text-[#475569]"
              >
                Close
              </button>
              {selected.matchedAlertId && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selected.matchedAlertId!;
                    setSelected(null);
                    navigate(`/app/database/${encodeURIComponent(id)}`);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F4C81] px-4 py-2 text-sm font-bold text-white"
                >
                  <Eye className="h-4 w-4" />
                  {strings.viewAlertDetails}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={clearConfirmOpen}
        title="Clear Scan History?"
        message="This will permanently delete all saved scan history entries on this device. Alert records and hold/quarantine records will not be affected."
        confirmLabel="Clear All"
        confirmVariant="red"
        onConfirm={() => void handleClearAll()}
        onDismiss={() => setClearConfirmOpen(false)}
      />
    </div>
  );
};
