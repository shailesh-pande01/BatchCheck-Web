import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import {
  getDisplayMedicineName,
  getSourceReferenceSummary,
  isAlertDemo,
} from '../data/models/domain';
import { EmptyStateCard, OfflineStatusPill, StatusPill } from '../components/SharedUI';
import { TextNormalizer } from '../utils/textNormalizer';

const PAGE_SIZE = 15;

export const AlertDatabasePage: React.FC = () => {
  const navigate = useNavigate();
  const { strings } = useApp();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'NSQ' | 'SPURIOUS'>('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | 'DEMO' | 'VERIFIED_OFFICIAL'>('ALL');
  const [page, setPage] = useState(1);

  const allAlerts = useLiveQuery(async () => {
    const rows = await db.medicineAlerts.toArray();
    return rows.sort((a, b) => {
      if (a.alertType !== b.alertType) return a.alertType.localeCompare(b.alertType);
      if (a.medicineName !== b.medicineName) return a.medicineName.localeCompare(b.medicineName);
      return a.batchNumber.localeCompare(b.batchNumber);
    });
  }, []);

  const filtered = useMemo(() => {
    if (!allAlerts) return [];
    const q = query.trim().toLowerCase();
    const qBatchNorm = TextNormalizer.normalizeBatch(query).toLowerCase();

    return allAlerts.filter((alert) => {
      if (typeFilter !== 'ALL' && alert.alertType !== typeFilter) return false;
      if (classFilter === 'DEMO' && !isAlertDemo(alert)) return false;
      if (classFilter === 'VERIFIED_OFFICIAL' && isAlertDemo(alert)) return false;
      if (!q) return true;
      return (
        alert.medicineName.toLowerCase().includes(q) ||
        alert.strength.toLowerCase().includes(q) ||
        alert.batchNumber.toLowerCase().includes(q) ||
        (qBatchNorm.length > 0 && alert.normalizedBatch.toLowerCase().includes(qBatchNorm)) ||
        alert.manufacturer.toLowerCase().includes(q) ||
        alert.alertType.toLowerCase().includes(q) ||
        alert.recordId.toLowerCase().includes(q)
      );
    });
  }, [allAlerts, query, typeFilter, classFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
              {strings.alertDatabase}
            </h1>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {filtered.length} record(s) stored locally
            </p>
          </div>
        </div>
        <OfflineStatusPill variant="dark" />
      </div>

      {/* Search & Filter Panel */}
      <div className="space-y-3 rounded-2xl border border-[#D8E1EC] bg-white p-4 shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            placeholder="Search medicine name, batch number, manufacturer…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pr-10 pl-10 text-sm text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(1);
              }}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#64748B] hover:bg-[#E2E8F0]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'NSQ', 'SPURIOUS'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTypeFilter(key);
                  setPage(1);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  typeFilter === key
                    ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                    : 'border-[#D8E1EC] bg-[#F4F7FB] text-[#475569] hover:border-[#0F4C81]/40'
                }`}
              >
                {key === 'ALL' ? 'All Types' : key === 'NSQ' ? 'NSQ' : 'Spurious'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['ALL', 'All Sources'],
                ['DEMO', 'Synthetic Demo'],
                ['VERIFIED_OFFICIAL', 'Verified Official'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setClassFilter(key);
                  setPage(1);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  classFilter === key
                    ? 'border-[#3730A3] bg-[#EEF2FF] text-[#3730A3]'
                    : 'border-[#D8E1EC] bg-white text-[#64748B] hover:bg-[#F4F7FB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results List */}
      {paginated.length === 0 ? (
        <EmptyStateCard
          icon={<Database className="h-7 w-7" />}
          title="No matching alerts"
          message="Try a different batch number, medicine name, or filter."
        />
      ) : (
        <div className="space-y-2.5">
          {paginated.map((alert) => (
            <Link
              key={alert.recordId}
              to={`/app/database/${encodeURIComponent(alert.recordId)}`}
              className="flex items-center gap-3 rounded-2xl border border-[#D8E1EC] bg-white p-4 shadow-xs transition hover:border-[#0F4C81]/40 hover:shadow-sm"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusPill
                    className={
                      alert.alertType === 'SPURIOUS'
                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                        : 'bg-[#FFFBEB] text-[#B45309]'
                    }
                  >
                    {alert.alertType}
                  </StatusPill>
                  {isAlertDemo(alert) ? (
                    <StatusPill className="bg-[#EEF2FF] text-[#3730A3]">DEMO</StatusPill>
                  ) : (
                    <StatusPill className="bg-[#CCFBF1] text-[#0F766E]">OFFICIAL</StatusPill>
                  )}
                  <StatusPill className="bg-[#EEF3F8] text-[#0A3358]" mono>
                    {alert.batchNumber}
                  </StatusPill>
                </div>
                <p className="text-base font-bold text-[#0F172A]">
                  {getDisplayMedicineName(alert)}
                </p>
                <p className="text-xs text-[#475569] sm:text-sm">
                  {alert.manufacturer} • Exp:{' '}
                  {TextNormalizer.formatYearMonthForDisplay(alert.expiryDate)}
                </p>
                <p className="truncate text-[11px] text-[#64748B]">
                  {getSourceReferenceSummary(alert)}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-[#64748B]" />
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-[#D8E1EC] bg-white px-4 py-3 text-sm">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] px-3 py-1.5 font-semibold text-[#334155] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="text-xs font-semibold text-[#64748B]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8E1EC] px-3 py-1.5 font-semibold text-[#334155] disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
