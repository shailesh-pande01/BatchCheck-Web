import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { verifyMedicineOffline } from '../features/matching/verifyMedicine';
import { OfflineStatusPill } from '../components/SharedUI';

export const ConfirmationPage: React.FC<{ isOcrMode: boolean }> = ({ isOcrMode }) => {
  const navigate = useNavigate();
  const { strings, pendingDraft, setLatestResult } = useApp();

  const [batchNumber, setBatchNumber] = useState(
    isOcrMode ? pendingDraft.batchNumber : ''
  );
  const [medicineName, setMedicineName] = useState(
    isOcrMode ? pendingDraft.medicineName : ''
  );
  const [strength, setStrength] = useState(isOcrMode ? pendingDraft.strength : '');
  const [manufacturer, setManufacturer] = useState(
    isOcrMode ? pendingDraft.manufacturer : ''
  );
  const [manufacturingDate, setManufacturingDate] = useState(
    isOcrMode ? pendingDraft.manufacturingDate : ''
  );
  const [expiryDate, setExpiryDate] = useState(isOcrMode ? pendingDraft.expiryDate : '');

  const [batchError, setBatchError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showRawOcr, setShowRawOcr] = useState(false);

  const rawOcrText = isOcrMode ? pendingDraft.rawOcrText : '';
  const batchDetectedOnOcr = isOcrMode && batchNumber.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;
    setIsVerifying(true);
    setBatchError(null);

    try {
      const result = await verifyMedicineOffline(
        {
          medicineName: medicineName.trim(),
          strength: strength.trim(),
          batchNumber: batchNumber.trim(),
          manufacturingDate: manufacturingDate.trim(),
          expiryDate: expiryDate.trim(),
          manufacturer: manufacturer.trim(),
          inputSource: isOcrMode ? 'CAMERA_OCR' : 'MANUAL',
          rawOcrText,
        },
        true
      );

      if (result.kind === 'validation_error') {
        setBatchError(result.message);
        setIsVerifying(false);
        return;
      }

      setLatestResult(result);
      navigate('/app/result');
    } catch (err) {
      setBatchError(
        `Verification failed: ${err instanceof Error ? err.message : 'Unexpected error'}`
      );
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(isOcrMode ? '/app/scan' : '/app')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E1EC] bg-white text-[#0F4C81] hover:bg-[#E3EFFB]"
            aria-label={strings.back}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-[#0A3358] sm:text-2xl">
              {isOcrMode ? strings.confirmEditTitle : strings.manualEntryTitle}
            </h1>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {isOcrMode
                ? 'Verify OCR text before matching'
                : 'Check against local offline IndexedDB'}
            </p>
          </div>
        </div>
        <OfflineStatusPill variant="dark" />
      </div>

      {/* OCR Status Banner */}
      {isOcrMode && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            batchDetectedOnOcr
              ? 'border-[#0D9488]/40 bg-[#CCFBF1] text-[#0F766E]'
              : 'border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]'
          }`}
        >
          {batchDetectedOnOcr ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <p className="leading-relaxed">
            {batchDetectedOnOcr
              ? 'OCR extracted details from your photo. Please check every character (especially 0/O, 1/I, 5/S, 8/B) before verifying.'
              : 'No batch number was detected automatically (glare, curved foil, or low contrast). Please enter the batch number manually below or rescan.'}
          </p>
        </div>
      )}

      {/* Raw OCR Expandable Inspector */}
      {isOcrMode && rawOcrText.trim() && (
        <div className="overflow-hidden rounded-2xl border border-[#D8E1EC] bg-white">
          <button
            type="button"
            onClick={() => setShowRawOcr((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-[#0F4C81] hover:bg-[#F4F7FB]"
          >
            <span>View Raw OCR Text</span>
            {showRawOcr ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showRawOcr && (
            <pre className="max-h-56 overflow-auto border-t border-[#D8E1EC] bg-[#EEF3F8] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#334155]">
              {rawOcrText}
            </pre>
          )}
        </div>
      )}

      {/* Editable Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="space-y-4 rounded-3xl border border-[#D8E1EC] bg-white p-5 shadow-xs sm:p-6">
          {/* Batch Number */}
          <div>
            <label
              htmlFor="batchNumber"
              className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
            >
              {strings.batchNumberLabel} *
            </label>
            <div className="relative">
              <input
                id="batchNumber"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="e.g. DEMO1234"
                value={batchNumber}
                onChange={(e) => {
                  setBatchNumber(e.target.value.toUpperCase());
                  setBatchError(null);
                }}
                className={`w-full rounded-xl border bg-[#F8FAFC] px-4 py-3 pr-10 font-mono text-base font-bold text-[#0F172A] transition focus:bg-white focus:outline-none focus:ring-2 ${
                  batchError
                    ? 'border-[#B91C1C] focus:ring-[#FCA5A5]'
                    : 'border-[#CBD5E1] focus:border-[#0F4C81] focus:ring-[#0F4C81]/20'
                }`}
              />
              {batchNumber && (
                <button
                  type="button"
                  onClick={() => setBatchNumber('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#64748B] hover:bg-[#E2E8F0]"
                  aria-label="Clear batch number"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {batchError ? (
              <p className="mt-1.5 text-xs font-semibold text-[#B91C1C]">{batchError}</p>
            ) : (
              <p className="mt-1.5 text-xs text-[#64748B]">
                Required. Enter exactly as printed on the pack.
              </p>
            )}
          </div>

          {/* Medicine Name */}
          <div>
            <label
              htmlFor="medicineName"
              className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
            >
              {strings.medicineNameLabel}
            </label>
            <input
              id="medicineName"
              type="text"
              placeholder="e.g. SAMPLE TAB"
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            />
          </div>

          {/* Strength + Manufacturer */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="strength"
                className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
              >
                {strings.strengthLabel}
              </label>
              <input
                id="strength"
                type="text"
                placeholder="e.g. 500 mg"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </div>
            <div>
              <label
                htmlFor="manufacturer"
                className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
              >
                {strings.manufacturerLabel}
              </label>
              <input
                id="manufacturer"
                type="text"
                placeholder="e.g. Demo Pharmaceuticals"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </div>
          </div>

          {/* MFG + EXP */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="mfgDate"
                className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
              >
                {strings.mfgDateLabel}
              </label>
              <input
                id="mfgDate"
                type="text"
                placeholder="MM/YYYY (e.g. 08/2025)"
                value={manufacturingDate}
                onChange={(e) => setManufacturingDate(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </div>
            <div>
              <label
                htmlFor="expiryDate"
                className="mb-1.5 block text-xs font-bold tracking-wide text-[#334155] uppercase"
              >
                {strings.expiryDateLabel}
              </label>
              <input
                id="expiryDate"
                type="text"
                placeholder="MM/YYYY (e.g. 08/2027)"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0F4C81] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </div>
          </div>

          <p className="rounded-xl bg-[#F4F7FB] px-3.5 py-2.5 text-xs text-[#64748B]">
            Tip: Entering medicine name plus expiry date or manufacturer allows exact confirmation
            and reduces false alerts.
          </p>
        </div>

        <button
          type="submit"
          disabled={isVerifying}
          className="flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#0F4C81] text-sm font-extrabold tracking-wide text-white shadow-sm transition hover:bg-[#0A3358] disabled:opacity-60 sm:text-base"
        >
          {isVerifying ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Search className="h-5 w-5" />
          )}
          {strings.verifyBatchButton}
        </button>

        <button
          type="button"
          onClick={() => navigate('/app/scan')}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#0F4C81]/40 bg-white text-sm font-bold text-[#0F4C81] transition hover:bg-[#E3EFFB]"
        >
          <Camera className="h-4.5 w-4.5" />
          {isOcrMode ? 'Rescan with Camera' : strings.scanMedicine}
        </button>
      </form>
    </div>
  );
};
