import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Edit3,
  Flashlight,
  FlashlightOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OfflineStatusPill } from '../components/SharedUI';
import {
  captureVideoFrameToCanvas,
  isCameraSupported,
  isSecureCameraContext,
  setTorchEnabled,
  startCameraStream,
  stopCameraStream,
} from '../services/camera/cameraService';
import { OcrLanguage, offlineOcrService } from '../features/ocr/ocrService';

const OCR_LANG_OPTIONS: { code: OcrLanguage; label: string; note: string }[] = [
  { code: 'eng', label: 'EN', note: 'English (precached)' },
  { code: 'hin', label: 'HI', note: 'Hindi + EN' },
  { code: 'mar', label: 'MR', note: 'Marathi + EN' },
];

export const ScannerPage: React.FC = () => {
  const navigate = useNavigate();
  const { strings, setPendingDraft } = useApp();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'denied' | 'unavailable'>('starting');
  const [cameraMessage, setCameraMessage] = useState<string>('');
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [ocrLang, setOcrLang] = useState<OcrLanguage>('eng');
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('Reading pack text on-device…');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    trackRef.current = null;
    setHasTorch(false);
    setTorchOn(false);
  }, []);

  const initCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setErrorMessage(null);
      setCameraMessage('');

      if (!isSecureCameraContext()) {
        setCameraState('unavailable');
        setCameraMessage(
          'Live browser camera requires HTTPS or localhost. You can upload a medicine pack photo below or enter the batch manually.'
        );
        return;
      }

      if (!isCameraSupported()) {
        setCameraState('unavailable');
        setCameraMessage(
          'Your browser does not expose camera capture (getUserMedia). Please upload a medicine pack photo or enter details manually.'
        );
        return;
      }

      setCameraState('starting');
      try {
        const session = await startCameraStream(mode);
        streamRef.current = session.stream;
        trackRef.current = session.track;
        setHasTorch(session.hasTorch);
        setTorchOn(false);

        if (videoRef.current) {
          videoRef.current.srcObject = session.stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('active');
      } catch (err) {
        if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          setCameraState('denied');
          setCameraMessage(
            'Camera permission was denied. Enable camera access in your browser site settings, or upload a photo / enter manually.'
          );
        } else if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
          setCameraState('unavailable');
          setCameraMessage(
            'No camera device was detected on this system. Use the image upload option or enter batch details manually.'
          );
        } else {
          setCameraState('unavailable');
          setCameraMessage(
            err instanceof Error
              ? err.message
              : 'Camera could not start. Upload a photo or enter details manually.'
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    void initCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, initCamera, stopStream]);

  // Attach stream if video element mounted right after permission resolved
  useEffect(() => {
    if (cameraState === 'active' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        void videoRef.current.play().catch(() => undefined);
      }
    }
  }, [cameraState]);

  const handleToggleTorch = async () => {
    const next = !torchOn;
    const ok = await setTorchEnabled(trackRef.current, next);
    if (ok) setTorchOn(next);
  };

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const runOcr = async (source: HTMLCanvasElement | File, skipCrop: boolean) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);
    setOcrProgress(0.08);
    setOcrStatus('Initializing offline OCR worker…');

    try {
      const parsed = await offlineOcrService.recognizeMedicinePack(
        source,
        ocrLang,
        (update) => {
          setOcrStatus(update.stage);
          setOcrProgress(update.progress);
        },
        skipCrop
      );

      setPendingDraft({
        medicineName: parsed.medicineName,
        strength: parsed.strength,
        batchNumber: parsed.batchNumber,
        manufacturingDate: parsed.manufacturingDate,
        expiryDate: parsed.expiryDate,
        manufacturer: parsed.manufacturer,
        rawOcrText: parsed.rawText,
        inputSource: 'CAMERA_OCR',
      });
      stopStream();
      navigate('/app/confirm/ocr');
    } catch (err) {
      setErrorMessage(
        `On-device OCR could not read this image (${
          err instanceof Error ? err.message : 'unexpected error'
        }). You can retry with better lighting or enter the batch manually.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || cameraState !== 'active') {
      setErrorMessage('Camera stream is not ready yet.');
      return;
    }
    try {
      const frame = captureVideoFrameToCanvas(videoRef.current);
      await runOcr(frame, false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Capture failed.');
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose a valid image file (PNG, JPG, or WebP).');
      return;
    }
    await runOcr(file, true);
  };

  const handleGoManual = () => {
    stopStream();
    navigate('/app/manual');
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#020617] text-white">
      {/* Hidden file input for photo upload fallback */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void handleFileSelected(e)}
        className="hidden"
      />

      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 bg-[#0F4C81] px-3 py-3 shadow-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopStream();
              navigate('/app');
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-white/15"
            aria-label={strings.back}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold sm:text-lg">{strings.scanMedicine}</h1>
            <p className="truncate text-[11px] text-white/80">
              On-device Tesseract OCR • Zero uploads
            </p>
          </div>
        </div>
        <OfflineStatusPill />
      </header>

      {/* Main Camera Viewport */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-black">
        {/* Video element kept mounted so ref is always ready */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
            cameraState === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {cameraState === 'active' && (
          <>
            {/* Darkened scrim + transparent guide cutout */}
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4 pb-44">
              <div className="relative h-[38vh] max-h-72 w-full max-w-xl rounded-2xl border-2 border-[#2DD4BF] shadow-[0_0_0_9999px_rgba(2,6,23,0.56)]">
                {/* Corner markers */}
                <span className="absolute -top-1 -left-1 h-7 w-7 rounded-tl-2xl border-t-4 border-l-4 border-[#5EEAD4]" />
                <span className="absolute -top-1 -right-1 h-7 w-7 rounded-tr-2xl border-t-4 border-r-4 border-[#5EEAD4]" />
                <span className="absolute -bottom-1 -left-1 h-7 w-7 rounded-bl-2xl border-b-4 border-l-4 border-[#5EEAD4]" />
                <span className="absolute -bottom-1 -right-1 h-7 w-7 rounded-br-2xl border-b-4 border-r-4 border-[#5EEAD4]" />
                {/* Animated scan line */}
                <div className="animate-scan-sweep absolute right-3 left-3 h-0.5 rounded-full bg-[#5EEAD4] shadow-[0_0_12px_#5EEAD4]" />
              </div>
            </div>

            {/* Guidance pill */}
            <div className="relative z-20 mx-auto mt-4 max-w-md px-4">
              <div className="rounded-xl border border-white/20 bg-black/65 px-3.5 py-2 text-center text-xs leading-relaxed text-white/95 backdrop-blur-xs">
                Align medicine name, <strong>B.No.</strong>, <strong>MFG</strong> &{' '}
                <strong>EXP</strong> inside the frame. Tilt slightly to avoid foil glare.
              </div>
            </div>

            {/* OCR Language selector */}
            <div className="relative z-20 mx-auto mt-2.5 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[11px] backdrop-blur-xs">
              <span className="px-1 text-white/70">OCR:</span>
              {OCR_LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  title={opt.note}
                  onClick={() => setOcrLang(opt.code)}
                  className={`rounded-full px-2.5 py-0.5 font-bold transition ${
                    ocrLang === opt.code
                      ? 'bg-[#0D9488] text-white'
                      : 'text-white/75 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Starting state */}
        {cameraState === 'starting' && (
          <div className="relative z-20 flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="h-9 w-9 animate-spin text-[#2DD4BF]" />
            <p className="text-sm font-semibold text-white/90">Starting camera…</p>
            <p className="max-w-xs text-xs text-white/60">
              Approve camera permission if prompted by your browser.
            </p>
          </div>
        )}

        {/* Permission denied / unavailable fallback card */}
        {(cameraState === 'denied' || cameraState === 'unavailable') && (
          <div className="relative z-20 flex flex-1 items-center justify-center p-5">
            <div className="w-full max-w-md rounded-3xl border border-[#D8E1EC] bg-white p-6 text-center text-[#0F172A] shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E3EFFB] text-[#0F4C81]">
                <Camera className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold">
                {cameraState === 'denied' ? 'Camera Permission Needed' : 'Camera Unavailable'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{cameraMessage}</p>

              {/* OCR Language Picker inside fallback card */}
              <div className="mt-4 flex items-center justify-center gap-1.5">
                <span className="text-xs font-medium text-[#64748B]">OCR language:</span>
                {OCR_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setOcrLang(opt.code)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                      ocrLang === opt.code
                        ? 'bg-[#0F4C81] text-white'
                        : 'bg-[#EEF3F8] text-[#475569] hover:bg-[#D8E1EC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-bold text-white hover:bg-[#0F766E]"
                >
                  <Upload className="h-4 w-4" />
                  Upload Pack Photo for Offline OCR
                </button>
                <button
                  type="button"
                  onClick={() => void initCamera(facingMode)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0F4C81]/30 bg-[#E3EFFB]/50 px-4 py-2.5 text-sm font-semibold text-[#0F4C81] hover:bg-[#E3EFFB]"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Camera Access
                </button>
                <button
                  type="button"
                  onClick={handleGoManual}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8E1EC] px-4 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#F4F7FB]"
                >
                  <Edit3 className="h-4 w-4" />
                  Enter Batch Manually
                </button>
              </div>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" />
                All images stay strictly on your device. Never uploaded.
              </p>
            </div>
          </div>
        )}

        {/* Inline Error Card */}
        {errorMessage && (
          <div className="absolute inset-x-4 top-28 z-30 mx-auto max-w-md rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-center text-[#B91C1C] shadow-xl">
            <p className="text-xs font-semibold leading-relaxed sm:text-sm">{errorMessage}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="rounded-lg border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs font-bold text-[#B91C1C]"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={handleGoManual}
                className="rounded-lg bg-[#0F4C81] px-3 py-1.5 text-xs font-bold text-white"
              >
                Enter Manually
              </button>
            </div>
          </div>
        )}

        {/* Bottom Camera Controls Bar */}
        {cameraState === 'active' && (
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-5 pt-8 pb-6">
            <div className="mx-auto max-w-md space-y-4">
              <div className="flex items-center justify-evenly">
                {/* Torch / Switch Left Control */}
                <button
                  type="button"
                  onClick={hasTorch ? () => void handleToggleTorch() : handleSwitchCamera}
                  disabled={isProcessing}
                  className="flex flex-col items-center gap-1 text-white/90 disabled:opacity-40"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full ${
                      torchOn ? 'bg-[#FBBF24] text-[#0F172A]' : 'bg-white/15 hover:bg-white/25'
                    }`}
                  >
                    {hasTorch ? (
                      torchOn ? (
                        <Flashlight className="h-5 w-5" />
                      ) : (
                        <FlashlightOff className="h-5 w-5" />
                      )
                    ) : (
                      <RefreshCw className="h-5 w-5" />
                    )}
                  </span>
                  <span className="text-[11px] font-medium">
                    {hasTorch ? 'Flash' : 'Flip'}
                  </span>
                </button>

                {/* Primary Capture Shutter */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => void handleCapture()}
                  aria-label="Capture medicine pack photo"
                  className="flex h-19 w-19 items-center justify-center rounded-full border-4 border-white bg-[#0D9488] text-white shadow-xl transition active:scale-95 disabled:opacity-50"
                >
                  <Camera className="h-8 w-8" />
                </button>

                {/* Upload Photo Fallback */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-1 text-white/90 disabled:opacity-40"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/25">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-medium">Upload</span>
                </button>
              </div>

              <div className="flex gap-2">
                {hasTorch && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleSwitchCamera}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Flip Camera
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGoManual}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 sm:text-sm"
                >
                  <Edit3 className="h-4 w-4" />
                  {strings.manualSearch}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* OCR Processing Overlay */}
        {isProcessing && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#020617]/80 p-6 backdrop-blur-xs">
            <div className="w-full max-w-xs rounded-3xl bg-white p-7 text-center text-[#0F172A] shadow-2xl">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#0D9488]" />
              <h3 className="mt-4 text-base font-bold">{ocrStatus}</h3>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Cropping &amp; enhancing glare for dot-matrix print. Image stays on your device.
              </p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                  style={{ width: `${Math.max(8, Math.round(ocrProgress * 100))}%` }}
                />
              </div>
              <p className="mt-1.5 font-mono text-[11px] font-semibold text-[#0F766E]">
                {Math.round(ocrProgress * 100)}%
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
