import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Download,
  FileSearch,
  FlaskConical,
  GitCompareArrows,
  Languages,
  Lock,
  PackageCheck,
  RefreshCw,
  ScanText,
  ShieldAlert,
  Smartphone,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { BrandLogo, OfflineStatusPill, SafetyDisclaimerBanner } from '../components/SharedUI';
import { usePwaInstall } from '../services/offline/usePwaInstall';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'SCAN',
    subtitle: 'Point camera at medicine strip, box, or bottle',
    icon: Camera,
    accent: 'bg-[#E3EFFB] text-[#0F4C81] border-[#BFDBFE]',
  },
  {
    step: '02',
    title: 'READ',
    subtitle: 'On-device Tesseract OCR extracts B.No., name, MFG & EXP',
    icon: ScanText,
    accent: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
  },
  {
    step: '03',
    title: 'VERIFY',
    subtitle: '3-tier matching engine checks local IndexedDB alerts',
    icon: GitCompareArrows,
    accent: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  },
  {
    step: '04',
    title: 'RECORD',
    subtitle: 'Speak regional warning, log quarantine & scan history',
    icon: ClipboardCheck,
    accent: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]',
  },
];

const FEATURES = [
  {
    icon: Camera,
    title: 'Browser Camera Scanning',
    desc: 'Live getUserMedia preview with scanning guide, torch toggle, camera switch, and image-upload fallback.',
    color: 'text-[#0F4C81] bg-[#E3EFFB]',
  },
  {
    icon: ScanText,
    title: 'On-Device Offline OCR',
    desc: 'Locally bundled Tesseract.js WASM worker extracts batch, strength, dates & maker — zero image uploads.',
    color: 'text-[#0F766E] bg-[#CCFBF1]',
  },
  {
    icon: Database,
    title: 'Offline IndexedDB Engine',
    desc: 'Persistent local database via Dexie.js with indexes, deduplication, and atomic JSON import updates.',
    color: 'text-[#0F4C81] bg-[#E3EFFB]',
  },
  {
    icon: GitCompareArrows,
    title: 'Exact & Similarity Matching',
    desc: 'Detects OCR confusions (0↔O, 1↔I, 5↔S, 8↔B) and edit distance. Fuzzy matches never auto-trigger MATCH.',
    color: 'text-[#B45309] bg-[#FFFBEB]',
  },
  {
    icon: ShieldAlert,
    title: 'Three Clear Outcomes',
    desc: 'Red MATCH, amber NEAR MATCH, and neutral slate NOT LISTED — never showing a misleading green SAFE badge.',
    color: 'text-[#B91C1C] bg-[#FEF2F2]',
  },
  {
    icon: Languages,
    title: 'EN / HI / MR Warnings',
    desc: 'Instant interface switching and audio warnings across English, Hindi (हिन्दी), and Marathi (मराठी).',
    color: 'text-[#3730A3] bg-[#EEF2FF]',
  },
  {
    icon: PackageCheck,
    title: 'Hold / Quarantine Log',
    desc: 'Timestamped hold records with confirmed status workflows: On Hold, Reported, Released After Verification.',
    color: 'text-[#B45309] bg-[#FFFBEB]',
  },
  {
    icon: RefreshCw,
    title: 'Monthly JSON Updates',
    desc: 'Pre-transaction JSON validation, duplicate prevention, rollback safety, and version traceability.',
    color: 'text-[#0F766E] bg-[#CCFBF1]',
  },
];

const TECH_STACK = [
  { label: 'Frontend', value: 'React 19, TypeScript, Vite & Tailwind CSS' },
  { label: 'Local Storage', value: 'IndexedDB via Dexie.js (transactional & persistent)' },
  { label: 'Offline OCR', value: 'Tesseract.js WASM Web Worker + bundled EN/HI/MR models' },
  { label: 'Camera', value: 'MediaDevices getUserMedia() + Canvas foil contrast pass' },
  { label: 'Offline Shell', value: 'Installable PWA with Service Worker & Workbox precache' },
  { label: 'Audio Alerts', value: 'Bundled offline WAV warnings + Web Speech API fallback' },
];

export const LandingPage: React.FC = () => {
  const pwa = usePwaInstall();

  return (
    <div className="min-h-dvh bg-[#F4F7FB] text-[#0F172A]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D8E1EC]/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size={36} />
            <div>
              <span className="block text-base font-extrabold leading-tight tracking-tight text-[#0A3358]">
                BatchCheck
              </span>
              <span className="hidden text-[11px] font-medium text-[#64748B] sm:block">
                INCURSION 2027 • HEALTH – FH-2
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-2.5 sm:gap-4">
            <a
              href="#how-it-works"
              className="hidden text-sm font-semibold text-[#475569] transition hover:text-[#0F4C81] md:inline"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hidden text-sm font-semibold text-[#475569] transition hover:text-[#0F4C81] md:inline"
            >
              Features
            </a>
            <OfflineStatusPill variant="dark" />
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C81] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0A3358] sm:text-sm"
            >
              Open App
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0A3358] via-[#0F4C81] to-[#0F766E] text-white">
        <div className="pointer-events-none absolute inset-0 opacity-15">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="white" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12">
          <div className="animate-fade-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#CCFBF1]">
              <WifiOff className="h-3.5 w-3.5" />
              Offline-First Progressive Web App • Zero Server Uploads
            </div>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[54px]">
              BatchCheck
              <span className="mt-2 block text-xl font-semibold text-[#99F6E4] sm:text-2xl lg:text-3xl">
                Offline Medicine Batch Alert Checker
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              Scan a medicine. Check its batch. Identify official quality alerts — even offline.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">
              A full browser-based companion to our native Android application — engineered for
              pharmacists, Primary Health Centres (PHCs), and last-mile healthcare workers.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] px-7 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-lg shadow-black/20 transition hover:bg-[#14B8A6] sm:text-base"
              >
                OPEN APPLICATION
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20 sm:text-base"
              >
                HOW IT WORKS
              </a>
              {pwa.canInstall && (
                <button
                  type="button"
                  onClick={() => void pwa.install()}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#FBBF24]/50 bg-[#FBBF24]/15 px-5 py-3.5 text-sm font-bold text-[#FDE68A] transition hover:bg-[#FBBF24]/25"
                >
                  <Download className="h-4 w-4" />
                  Install PWA
                </button>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#99F6E4]" /> On-device OCR & IndexedDB
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-[#99F6E4]" /> Installable on mobile & desktop
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-[#99F6E4]" /> English, Hindi & Marathi
              </span>
            </div>
          </div>

          {/* Interactive App Preview Card */}
          <div className="animate-fade-up lg:col-span-5" style={{ animationDelay: '100ms' }}>
            <div className="mx-auto max-w-sm rounded-3xl border border-white/25 bg-white/95 p-4 text-[#0F172A] shadow-2xl">
              <div className="rounded-2xl bg-gradient-to-br from-[#0A3358] to-[#0F4C81] p-4 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo size={32} />
                    <div>
                      <p className="text-sm font-extrabold">BatchCheck</p>
                      <p className="text-[10px] text-white/80">DB: DEMO-2026.12-v1</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                    OFFLINE
                  </span>
                </div>
                <div className="mt-3.5 rounded-xl bg-white/12 p-2.5 text-[11px] font-medium text-[#CCFBF1]">
                  Live local verification engine • 10 synthetic demo alerts ready
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#B91C1C]">MATCH FOUND</span>
                    <span className="rounded bg-[#B91C1C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      DEMO1234
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7F1D1D]">
                    SAMPLE TAB 500 mg • Exact batch & details match — do not dispense.
                  </p>
                </div>

                <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#B45309]">NEAR MATCH</span>
                    <span className="rounded bg-[#B45309] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      DEM01234
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#78350F]">
                    OCR 0↔O confusion flagged • Manual label verification required.
                  </p>
                </div>

                <div className="rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#334155]">NOT LISTED</span>
                    <span className="rounded bg-[#334155] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      UNLST4455
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Not listed in local alerts. <strong>NOT LISTED does not mean SAFE.</strong>
                  </p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <Link
                  to="/app/scan"
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] py-2.5 text-xs font-bold text-white hover:bg-[#0F766E]"
                >
                  <Camera className="h-3.5 w-3.5" /> Scan Medicine
                </Link>
                <Link
                  to="/app/manual"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8E1EC] bg-[#F4F7FB] py-2.5 text-xs font-bold text-[#0F4C81] hover:bg-[#E3EFFB]"
                >
                  <FileSearch className="h-3.5 w-3.5" /> Manual Check
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-bold tracking-wide text-[#B91C1C] uppercase">
              The Problem
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A3358] sm:text-4xl">
              Why checking batch-specific quality alerts is broken at the last mile
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#475569] sm:text-base">
              Quality failures and NSQ / Spurious alerts apply to <strong>specific batches</strong>{' '}
              — not an entire medicine brand. Checking tiny dot-matrix codes printed on shiny foil
              against multi-page monthly PDF tables is slow, error-prone, and impossible without
              reliable connectivity.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[#334155]">
              {[
                'Dense monthly alert PDFs make manual lookup impractical during busy clinic hours.',
                'Visually similar OCR characters (0 vs O, 1 vs I, 5 vs S, 8 vs B) cause missed or false alerts.',
                'Rural PHCs, ASHA workers, and pharmacies frequently operate with weak or no internet.',
                'Simple green checkmarks dangerously imply unlisted batches are guaranteed safe.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#D8E1EC] bg-white p-6 shadow-sm">
              {/* Custom clean inline SVG illustration of manual PDF lookup vs BatchCheck */}
              <svg
                viewBox="0 0 520 280"
                className="w-full h-auto"
                role="img"
                aria-label="Illustration comparing manual alert PDF lookup with BatchCheck offline batch scanning"
              >
                <rect x="0" y="0" width="520" height="280" rx="18" fill="#F4F7FB" />
                {/* Left: Messy PDF stack */}
                <g transform="translate(26, 36)">
                  <rect x="12" y="12" width="150" height="190" rx="10" fill="#CBD5E1" />
                  <rect x="6" y="6" width="150" height="190" rx="10" fill="#E2E8F0" />
                  <rect x="0" y="0" width="150" height="190" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
                  <rect x="14" y="16" width="60" height="10" rx="3" fill="#B91C1C" opacity="0.85" />
                  <rect x="14" y="38" width="122" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="52" width="108" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="66" width="122" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="84" width="122" height="16" rx="3" fill="#FEF2F2" stroke="#FCA5A5" />
                  <text x="20" y="95" fontSize="8" fill="#B91C1C" fontFamily="monospace" fontWeight="bold">
                    B.No: DEMO1234
                  </text>
                  <rect x="14" y="110" width="114" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="124" width="122" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="138" width="96" height="6" rx="2" fill="#CBD5E1" />
                  <rect x="14" y="152" width="122" height="6" rx="2" fill="#CBD5E1" />
                  <text x="75" y="218" textAnchor="middle" fontSize="11" fill="#475569" fontWeight="bold">
                    Manual PDF Table
                  </text>
                </g>

                {/* Arrow */}
                <g transform="translate(205, 118)">
                  <path d="M0 12 H44 M34 2 L46 12 L34 22" fill="none" stroke="#0D9488" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="23" y="-6" textAnchor="middle" fontSize="9.5" fill="#0F766E" fontWeight="bold">
                    BatchCheck
                  </text>
                </g>

                {/* Right: BatchCheck Scanner & Verdict */}
                <g transform="translate(278, 30)">
                  <rect x="0" y="0" width="212" height="202" rx="16" fill="#0F4C81" />
                  <rect x="14" y="14" width="184" height="90" rx="10" fill="#0A3358" stroke="#2DD4BF" strokeWidth="2" />
                  <rect x="28" y="34" width="156" height="50" rx="6" fill="#FFFFFF" opacity="0.12" />
                  <line x1="26" y1="59" x2="186" y2="59" stroke="#5EEAD4" strokeWidth="2" strokeDasharray="5 3" />
                  <text x="106" y="54" textAnchor="middle" fontSize="9" fill="#E0F2FE" fontFamily="sans-serif">
                    SAMPLE TAB 500 mg
                  </text>
                  <text x="106" y="72" textAnchor="middle" fontSize="11" fill="#FDE68A" fontFamily="monospace" fontWeight="bold">
                    B.No. DEMO1234
                  </text>

                  <rect x="14" y="118" width="184" height="66" rx="10" fill="#FFFFFF" />
                  <rect x="24" y="128" width="66" height="16" rx="5" fill="#FEF2F2" stroke="#FCA5A5" />
                  <text x="57" y="139" textAnchor="middle" fontSize="8.5" fill="#B91C1C" fontWeight="bold">
                    OFFLINE DB
                  </text>
                  <text x="98" y="139" fontSize="8.5" fill="#475569" fontFamily="monospace">
                    0↔O • 1↔I • 5↔S
                  </text>
                  <rect x="24" y="152" width="164" height="22" rx="6" fill="#B91C1C" />
                  <text x="106" y="166" textAnchor="middle" fontSize="9.5" fill="#FFFFFF" fontWeight="bold">
                    MATCH FOUND — DO NOT DISPENSE
                  </text>
                  <text x="106" y="224" textAnchor="middle" fontSize="11" fill="#0F4C81" fontWeight="bold">
                    Seconds, Offline & Auditable
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Solution / How It Works */}
      <section id="how-it-works" className="border-y border-[#D8E1EC] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <span className="inline-block rounded-full bg-[#CCFBF1] px-3 py-1 text-xs font-bold tracking-wide text-[#0F766E] uppercase">
              Solution Workflow
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A3358] sm:text-4xl">
              SCAN → READ → VERIFY → RECORD
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#475569] sm:text-base">
              Every step executes locally on your phone or computer with zero cloud inference and
              full human confirmation before action.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  <div className="flex h-full flex-col rounded-2xl border border-[#D8E1EC] bg-[#F4F7FB] p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border ${item.accent}`}
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="font-mono text-2xl font-extrabold text-[#CBD5E1]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-extrabold tracking-wide text-[#0A3358]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">{item.subtitle}</p>
                  </div>
                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <ArrowRight
                      className="animate-flow-pulse absolute top-1/2 -right-3.5 hidden h-5 w-5 -translate-y-1/2 text-[#0D9488] lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#E3EFFB] px-3 py-1 text-xs font-bold tracking-wide text-[#0F4C81] uppercase">
            Platform Parity
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A3358] sm:text-4xl">
            Every Android feature, rebuilt natively for the web
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-[#D8E1EC] bg-white p-5 shadow-xs transition hover:border-[#0D9488]/50 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${f.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Technology & Demo Notice */}
      <section className="border-t border-[#D8E1EC] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0A3358] sm:text-3xl">
                Built for offline reliability and privacy
              </h2>
              <p className="mt-2 text-sm text-[#475569] sm:text-base">
                Core verification runs strictly inside the browser sandbox after initial asset
                caching. Medicine images never leave your device.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {TECH_STACK.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl border border-[#D8E1EC] bg-[#F4F7FB] p-3.5"
                  >
                    <p className="text-[11px] font-bold tracking-wider text-[#0F4C81] uppercase">
                      {row.label}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#334155]">{row.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#C7D2FE] bg-[#EEF2FF] p-6 lg:col-span-5">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#3730A3]">
                  <FlaskConical className="h-3.5 w-3.5" />
                  Synthetic Demo Dataset Notice
                </div>
                <h3 className="mt-3 text-xl font-bold text-[#1E1B4B]">
                  Try 5 real matching scenarios instantly
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3730A3]/90">
                  This hackathon build ships with 10 purely synthetic records (e.g.,{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-bold">
                    SAMPLE TAB 500 mg • DEMO1234
                  </code>
                  ). Every demo button executes the real TypeScript matching engine against
                  IndexedDB. Synthetic entries are never presented as official CDSCO alerts.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs font-semibold text-[#312E81]">
                  {[
                    'Exact Match (NSQ & Spurious)',
                    'OCR 0↔O Confusion → NEAR MATCH',
                    'Conflicting Details → NEAR MATCH',
                    'Unlisted Batch → NOT LISTED',
                  ].map((line) => (
                    <li key={line} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to="/app"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#312E81]"
              >
                Open Interactive App
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-12">
            <SafetyDisclaimerBanner
              headline="IMPORTANT SAFETY DISCLAIMER"
              body="BatchCheck is a decision-support tool. NOT LISTED does not mean SAFE. It checks scanned medicine batch details solely against alert records stored locally on this device and does not guarantee medicine safety, replace regulatory laboratory testing, or replace professional judgement."
            />
          </div>
        </div>
      </section>

      {/* Footer / Project Info */}
      <footer className="bg-[#0A3358] py-12 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3.5">
            <BrandLogo size={44} className="ring-1 ring-white/25" />
            <div>
              <p className="text-base font-extrabold">
                BatchCheck – Offline Medicine Batch Alert Checker
              </p>
              <p className="mt-1 text-sm text-[#99F6E4]">
                Project: Last-Mile Recall • Team Prime Innovators
              </p>
              <p className="mt-0.5 text-xs text-white/75">
                Smt. Kashibai Navale College of Engineering, Pune • INCURSION 2027 • Track: HEALTH – FH-2
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/app"
              className="rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#14B8A6]"
            >
              Launch BatchCheck
            </Link>
            <Link
              to="/app/about"
              className="rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-white/90 hover:bg-white/10"
            >
              About & Disclaimer
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
