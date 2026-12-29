import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Loader2,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../data/database/batchCheckDb';
import {
  DatabaseImportResult,
  ImportMode,
  METADATA_SINGLETON_ID,
  UpdateCheckResult,
} from '../data/models/domain';
import { alertRepository } from '../data/repositories/alertRepository';
import { settingsRepository } from '../data/repositories/settingsRepository';
import {
  ConfirmModal,
  DemoDataBanner,
  DetailRow,
  OfflineStatusPill,
} from '../components/SharedUI';
import { toDisplayDate, toDisplayDateTime } from '../utils/dateFormat';

const EXAMPLE_JSON = JSON.stringify(
  {
    schemaVersion: 1,
    databaseVersionName: 'DEMO-2026.12-v2',
    databaseVersionCode: 2,
    lastUpdated: '2026-12-15',
    sourceTitle: 'Example Synthetic Dataset (NOT Official CDSCO Data)',
    sourceType: 'DEMO',
    notes: 'Replace with validated official alert entries when published.',
    records: [
      {
        recordId: 'DEMO-101',
        medicineName: 'EXAMPLE TAB',
        strength: '500 mg',
        batchNumber: 'EXMP1001',
        manufacturer: 'Demo Labs',
        manufacturingDate: '2025-08',
        expiryDate: '2027-08',
        alertMonth: 'DEMO DATA',
        alertType: 'NSQ',
        officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
        sourcePdfReference: 'SAMPLE.pdf',
        sourcePage: 1,
        sourceRow: 1,
        dataClassification: 'DEMO',
        failureReason: 'Example synthetic test record.',
      },
    ],
  },
  null,
  2
);

export const DatabaseManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const metadata = useLiveQuery(() => db.databaseMetadata.get(METADATA_SINGLETON_ID), []);
  const totalAlerts = useLiveQuery(() => db.medicineAlerts.count(), []) ?? 0;

  const [isBusy, setIsBusy] = useState(false);
  const [importResult, setImportResult] = useState<DatabaseImportResult | null>(null);
  const [updateCheckResult, setUpdateCheckResult] = useState<UpdateCheckResult | null>(null);
  const [pendingJson, setPendingJson] = useState<{ fileName: string; content: string } | null>(
    null
  );
  const [importMode, setImportMode] = useState<ImportMode>('MERGE');
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [showSchemaGuide, setShowSchemaGuide] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportResult(null);
    setIsBusy(true);
    try {
      const content = await file.text();
      setImportMode('MERGE');
      setPendingJson({ fileName: file.name, content });
    } catch (err) {
      setImportResult({
        success: false,
        errorMessage: `Could not read selected file: ${
          err instanceof Error ? err.message : 'Unknown error'
        }`,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingJson) return;
    const { content } = pendingJson;
    setPendingJson(null);
    setIsBusy(true);
    try {
      const result = await alertRepository.importFromJsonString(content, importMode);
      setImportResult(result);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckUpdates = async () => {
    setIsBusy(true);
    try {
      const check = await alertRepository.runUpdateCheck();
      setUpdateCheckResult(check);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestoreDemo = async () => {
    setRestoreConfirmOpen(false);
    setIsBusy(true);
    setImportResult(null);
    try {
      const res = await alertRepository.reloadBundledDemoDataset();
      if (res.success) settingsRepository.markDatabaseSeeded();
      setImportResult(res);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDownloadExample = () => {
    const blob = new Blob([EXAMPLE_JSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'batchcheck-example-alerts.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json,text/plain"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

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
              {strings.dbManagement}
            </h1>
            <p className="text-xs text-[#64748B] sm:text-sm">
              Local alerts &amp; validated JSON updates
            </p>
          </div>
        </div>
        <OfflineStatusPill variant="dark" />
      </div>

      {metadata?.sourceType !== 'VERIFIED_OFFICIAL' && (
        <DemoDataBanner text="Currently loaded: Synthetic demonstration dataset. Import a verified JSON alert file when available." />
      )}

      {/* Current DB Summary */}
      <div className="rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex items-center gap-2 border-b border-[#EEF3F8] pb-3 text-[#0F4C81]">
          <HardDrive className="h-5 w-5" />
          <h2 className="text-base font-extrabold text-[#0F172A]">Stored Alert Database</h2>
        </div>
        <DetailRow label="Version Name" value={metadata?.versionName ?? 'Not initialized'} />
        <DetailRow
          label="Version Code"
          value={metadata?.versionCode ? String(metadata.versionCode) : '—'}
        />
        <DetailRow
          label="Last Updated"
          value={metadata ? toDisplayDate(metadata.lastUpdatedMillis) : '—'}
        />
        <DetailRow label="Total Alert Records" value={String(totalAlerts)} />
        <DetailRow label="Source Type" value={metadata?.sourceType ?? 'DEMO'} />
        <DetailRow label="Source Title" value={metadata?.sourceTitle ?? '—'} />
        {metadata && metadata.lastUpdateCheckMillis > 0 && (
          <DetailRow
            label="Last Check"
            value={toDisplayDateTime(metadata.lastUpdateCheckMillis)}
          />
        )}
        <Link
          to="/app/database"
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E1EC] bg-[#F4F7FB] text-sm font-bold text-[#0F4C81] hover:bg-[#E3EFFB]"
        >
          <Database className="h-4 w-4" />
          Browse All {totalAlerts} Records
        </Link>
      </div>

      {/* Import & Update Actions */}
      <div className="space-y-3 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-extrabold text-[#0F172A]">Monthly Update &amp; Import</h2>
        <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">
          In full deployment, monthly official alert tables are verified and distributed as JSON
          updates. In this offline demo build, import a local JSON file using your browser file
          picker. All records are validated before an atomic IndexedDB transaction runs.
        </p>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0F4C81] text-sm font-bold text-white shadow-sm hover:bg-[#0A3358] disabled:opacity-60"
        >
          <Upload className="h-4.5 w-4.5" />
          Import Alert Database (JSON)
        </button>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleCheckUpdates()}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E1EC] bg-white text-sm font-semibold text-[#334155] hover:bg-[#F4F7FB] disabled:opacity-60"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Check for Updates
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleDownloadExample}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E1EC] bg-white text-sm font-semibold text-[#0F4C81] hover:bg-[#E3EFFB]"
          >
            <Download className="h-4 w-4" />
            Download Example JSON
          </button>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => setRestoreConfirmOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm font-semibold text-[#334155] hover:bg-[#EEF3F8] disabled:opacity-60"
        >
          <RotateCcw className="h-4 w-4" />
          Restore Bundled Demo Dataset
        </button>
      </div>

      {/* Import Result Banner */}
      {importResult && (
        <div
          className={`rounded-2xl border p-4 ${
            importResult.success
              ? 'border-[#0D9488]/40 bg-[#CCFBF1] text-[#0F766E]'
              : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
          }`}
        >
          <p className="text-sm font-bold">
            {importResult.success
              ? 'Database Update Applied'
              : 'Import Rejected — Previous Data Preserved'}
          </p>
          {importResult.success ? (
            <p className="mt-1 text-xs leading-relaxed text-[#0F172A] sm:text-sm">
              Version: <strong>{importResult.versionName}</strong>
              <br />
              Inserted: {importResult.insertedCount ?? 0} • Updated:{' '}
              {importResult.updatedCount ?? 0} • Duplicates skipped:{' '}
              {importResult.skippedDuplicates ?? 0}
            </p>
          ) : (
            <p className="mt-1 text-xs sm:text-sm">
              {importResult.errorMessage ?? 'Validation failed.'}
            </p>
          )}
        </div>
      )}

      {/* Update Check Result */}
      {updateCheckResult && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#0F4C81]/30 bg-[#E3EFFB] p-4 text-[#0A3358]">
          <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-[#0F4C81]" />
          <p className="text-xs leading-relaxed sm:text-sm">{updateCheckResult.summaryMessage}</p>
        </div>
      )}

      {/* Expandable JSON Schema Guide */}
      <div className="overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white">
        <button
          type="button"
          onClick={() => setShowSchemaGuide((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-sm font-bold text-[#0F4C81] hover:bg-[#F4F7FB]"
        >
          <span>JSON Alert File Format Guide</span>
          {showSchemaGuide ? (
            <ChevronUp className="h-4.5 w-4.5" />
          ) : (
            <ChevronDown className="h-4.5 w-4.5" />
          )}
        </button>
        {showSchemaGuide && (
          <pre className="overflow-x-auto border-t border-[#D8E1EC] bg-[#EEF3F8] p-4 font-mono text-[11.5px] leading-relaxed text-[#334155]">
            {EXAMPLE_JSON}
          </pre>
        )}
      </div>

      {/* Confirm Import Modal with Merge / Replace selector */}
      <ConfirmModal
        open={pendingJson !== null}
        title="Confirm JSON Database Import"
        message={`File "${pendingJson?.fileName ?? ''}" is ready to validate and apply transactionally. Invalid files are rejected without modifying stored records.`}
        confirmLabel="Validate & Import"
        confirmVariant="blue"
        onConfirm={() => void handleConfirmImport()}
        onDismiss={() => setPendingJson(null)}
      >
        <div className="space-y-2">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#D8E1EC] bg-[#F8FAFC] p-3 text-sm">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'MERGE'}
              onChange={() => setImportMode('MERGE')}
              className="mt-1"
            />
            <span>
              <strong className="block text-[#0F172A]">Merge (Recommended)</strong>
              <span className="text-xs text-[#64748B]">
                Preserves existing alerts, updates matching IDs, and skips normalized duplicates.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#D8E1EC] bg-[#F8FAFC] p-3 text-sm">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'REPLACE_ALL'}
              onChange={() => setImportMode('REPLACE_ALL')}
              className="mt-1"
            />
            <span>
              <strong className="block text-[#0F172A]">Replace All Records</strong>
              <span className="text-xs text-[#64748B]">
                Clears current alert records and replaces them with the imported file. Hold log &amp;
                scan history stay intact.
              </span>
            </span>
          </label>
        </div>
      </ConfirmModal>

      {/* Restore Demo Confirm Modal */}
      <ConfirmModal
        open={restoreConfirmOpen}
        title="Restore Bundled Demo Dataset?"
        message="Replace current alert records with the 10 bundled synthetic demonstration records? Your hold/quarantine records and scan history will not be deleted."
        confirmLabel="Restore Demo Data"
        confirmVariant="blue"
        onConfirm={() => void handleRestoreDemo()}
        onDismiss={() => setRestoreConfirmOpen(false)}
      />
    </div>
  );
};
