import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
  Flag,
  PackageCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { HoldStatus } from '../data/models/domain';
import { holdLogRepository } from '../data/repositories/holdLogRepository';
import {
  ConfirmModal,
  DemoDataBanner,
  DetailRow,
  EmptyStateCard,
  HoldStatusBadge,
  OutcomeBadge,
  StatusPill,
} from '../components/SharedUI';
import { toDisplayDateTime } from '../utils/dateFormat';

export const HoldLogPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings } = useApp();

  const records =
    useLiveQuery(() => db.holdRecords.orderBy('timestampMillis').reverse().toArray(), []) ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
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
            {strings.holdRecords}
          </h1>
          <p className="text-xs text-[#64748B] sm:text-sm">
            {records.length} quarantined item(s)
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <EmptyStateCard
          icon={<PackageCheck className="h-7 w-7" />}
          title="Hold log is empty"
          message="When a medicine check produces MATCH or NEAR MATCH, tap 'Add to Hold Log' to save a timestamped quarantine record here."
        />
      ) : (
        <div className="space-y-2.5">
          {records.map((record) => (
            <Link
              key={record.id}
              to={`/app/hold-log/${record.id}`}
              className="flex items-center gap-3 rounded-2xl border border-[#D8E1EC] bg-white p-4 shadow-xs transition hover:border-[#0F4C81]/40 hover:shadow-sm"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <OutcomeBadge outcome={record.verificationResult} />
                  <HoldStatusBadge status={record.status} />
                  {record.isDemoData && (
                    <StatusPill className="bg-[#EEF2FF] text-[#3730A3]">DEMO</StatusPill>
                  )}
                </div>
                <p className="text-base font-bold text-[#0F172A]">{record.medicineName}</p>
                <p className="text-xs text-[#475569] sm:text-sm">
                  Batch: <span className="font-mono font-semibold">{record.batchNumber}</span> •{' '}
                  {record.manufacturer}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Recorded: {toDisplayDateTime(record.timestampMillis)}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-[#64748B]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export const HoldDetailPage: React.FC = () => {
  const { holdId = '' } = useParams();
  const idNum = Number(holdId);
  const navigate = useNavigate();
  const { strings } = useApp();

  const record = useLiveQuery(
    () => (Number.isFinite(idNum) && idNum > 0 ? db.holdRecords.get(idNum) : undefined),
    [idNum]
  );

  const [pendingStatus, setPendingStatus] = useState<HoldStatus | null>(null);

  const handleConfirmStatus = async () => {
    if (!pendingStatus || !record?.id) return;
    await holdLogRepository.updateStatus(record.id, pendingStatus);
    setPendingStatus(null);
  };

  const modalCopy: Record<
    HoldStatus,
    { title: string; message: string; variant: 'amber' | 'red' | 'slate' }
  > = {
    ON_HOLD: {
      title: 'Set Status to On Hold?',
      message: 'Keep this stock marked as quarantined / on hold pending review.',
      variant: 'amber',
    },
    REPORTED: {
      title: 'Mark as Reported?',
      message:
        'Confirm that this batch has been reported through your pharmacy or drug-control reporting procedure.',
      variant: 'red',
    },
    RELEASED_AFTER_VERIFICATION: {
      title: 'Release After Manual Verification?',
      message:
        'Only release if you have personally verified the physical pack against the official alert source. Releasing a record does not certify medicine safety.',
      variant: 'slate',
    },
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/hold-log')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-[#0F4C81] hover:bg-[#E3EFFB]"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-[#0A3358] sm:text-2xl">
            Hold Record Details
          </h1>
          <p className="text-xs text-[#64748B]">Quarantine Entry #{holdId}</p>
        </div>
      </div>

      {record === undefined ? (
        <EmptyStateCard
          icon={<PackageCheck className="h-7 w-7" />}
          title="Record not found"
          message="This hold log record could not be loaded."
        />
      ) : (
        <>
          {record.isDemoData && <DemoDataBanner text={strings.demoAlertBanner} />}

          <div className="rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3">
              <OutcomeBadge outcome={record.verificationResult} />
              <HoldStatusBadge status={record.status} />
            </div>
            <h2 className="mb-3 text-xl font-extrabold text-[#0F172A]">{record.medicineName}</h2>
            <DetailRow label={strings.batchNumberLabel} value={record.batchNumber} mono />
            <DetailRow label={strings.manufacturerLabel} value={record.manufacturer} />
            <DetailRow label={strings.expiryDateLabel} value={record.expiryDate} />
            <DetailRow label={strings.alertTypeLabel} value={record.alertType} />
            <DetailRow label="Held At" value={toDisplayDateTime(record.timestampMillis)} />
            <DetailRow
              label="Status Updated"
              value={toDisplayDateTime(record.statusUpdatedMillis)}
            />
            <DetailRow label={strings.sourceRefLabel} value={record.sourceReference} />

            <div className="mt-4 rounded-2xl bg-[#F4F7FB] p-4">
              <p className="text-xs font-bold tracking-wide text-[#64748B] uppercase">
                Reason for Holding
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#0F172A]">
                {record.reasonForHolding}
              </p>
            </div>
          </div>

          {record.matchedAlertId && (
            <button
              type="button"
              onClick={() =>
                navigate(`/app/database/${encodeURIComponent(record.matchedAlertId!)}`)
              }
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E1EC] bg-white text-sm font-bold text-[#0F4C81] hover:bg-[#E3EFFB]"
            >
              <Eye className="h-4.5 w-4.5" />
              {strings.viewAlertDetails}
            </button>
          )}

          {/* Status Transitions — all require explicit confirmation */}
          <div className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
            <h3 className="text-base font-extrabold text-[#0F172A]">Update Quarantine Status</h3>
            <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">
              Every status change requires confirmation. Records are never automatically released or
              marked safe.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={record.status === 'ON_HOLD'}
                onClick={() => setPendingStatus('ON_HOLD')}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-3 text-xs font-bold text-white transition hover:bg-[#92400E] disabled:opacity-40"
              >
                <PackageCheck className="h-4 w-4" />
                {strings.statusOnHold}
              </button>
              <button
                type="button"
                disabled={record.status === 'REPORTED'}
                onClick={() => setPendingStatus('REPORTED')}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#B91C1C] px-3 text-xs font-bold text-white transition hover:bg-[#991B1B] disabled:opacity-40"
              >
                <Flag className="h-4 w-4" />
                {strings.statusReported}
              </button>
              <button
                type="button"
                disabled={record.status === 'RELEASED_AFTER_VERIFICATION'}
                onClick={() => setPendingStatus('RELEASED_AFTER_VERIFICATION')}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#334155] bg-white px-3 text-xs font-bold text-[#334155] transition hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" />
                Release…
              </button>
            </div>
          </div>
        </>
      )}

      {pendingStatus && (
        <ConfirmModal
          open
          title={modalCopy[pendingStatus].title}
          message={modalCopy[pendingStatus].message}
          confirmLabel="Confirm"
          confirmVariant={modalCopy[pendingStatus].variant}
          onConfirm={() => void handleConfirmStatus()}
          onDismiss={() => setPendingStatus(null)}
        />
      )}
    </div>
  );
};
