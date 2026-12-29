import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Database } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import { getDisplayMedicineName, isAlertDemo } from '../data/models/domain';
import {
  DemoDataBanner,
  DetailRow,
  EmptyStateCard,
  StatusPill,
} from '../components/SharedUI';
import { TextNormalizer } from '../utils/textNormalizer';

export const AlertDetailPage: React.FC = () => {
  const { recordId = '' } = useParams();
  const decodedId = decodeURIComponent(recordId);
  const navigate = useNavigate();
  const { strings } = useApp();

  const record = useLiveQuery(() => db.medicineAlerts.get(decodedId), [decodedId]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-[#0F4C81] hover:bg-[#E3EFFB]"
          aria-label={strings.back}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-[#0A3358] sm:text-2xl">
            Alert Record Details
          </h1>
          <p className="font-mono text-xs text-[#64748B]">{decodedId}</p>
        </div>
      </div>

      {record === undefined ? null : record === null ? (
        <EmptyStateCard
          icon={<Database className="h-7 w-7" />}
          title="Alert record not found"
          message="This alert may have been removed or replaced during a database update."
        />
      ) : (
        <>
          {isAlertDemo(record) && <DemoDataBanner text={strings.demoAlertBanner} />}

          <div className="rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3">
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                {getDisplayMedicineName(record)}
              </h2>
              <StatusPill className="bg-[#FEF2F2] text-[#B91C1C]">{record.alertType}</StatusPill>
            </div>
            <DetailRow label="Record ID" value={record.recordId} mono />
            <DetailRow
              label={strings.batchNumberLabel}
              value={record.batchNumber}
              mono
              valueClassName="text-[#B91C1C]"
            />
            <DetailRow label={strings.strengthLabel} value={record.strength} />
            <DetailRow label={strings.manufacturerLabel} value={record.manufacturer} />
            <DetailRow
              label={strings.mfgDateLabel}
              value={TextNormalizer.formatYearMonthForDisplay(record.manufacturingDate)}
            />
            <DetailRow
              label={strings.expiryDateLabel}
              value={TextNormalizer.formatYearMonthForDisplay(record.expiryDate)}
            />
            <DetailRow label={strings.alertTypeLabel} value={record.alertType} />
            <DetailRow label={strings.alertMonthLabel} value={record.alertMonth} />
            <DetailRow
              label="Classification"
              value={isAlertDemo(record) ? 'DEMO (Synthetic)' : 'VERIFIED OFFICIAL'}
            />
          </div>

          <div className="rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
            <h3 className="mb-3 border-b border-[#EEF3F8] pb-2 text-base font-extrabold text-[#0F4C81]">
              Source Traceability
            </h3>
            <DetailRow label="Source Title" value={record.officialSourceTitle} />
            <DetailRow label="Source PDF" value={record.sourcePdfReference} />
            <DetailRow
              label="Source Page"
              value={record.sourcePage > 0 ? String(record.sourcePage) : '—'}
            />
            <DetailRow
              label="Source Row"
              value={record.sourceRow > 0 ? String(record.sourceRow) : '—'}
            />
            {record.failureReason && (
              <div className="mt-4 rounded-2xl bg-[#F4F7FB] p-4">
                <p className="text-xs font-bold tracking-wide text-[#64748B] uppercase">
                  Notes / Reported Issue
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#0F172A]">
                  {record.failureReason}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
