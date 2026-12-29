# BatchCheck – Offline Medicine Batch Alert Checker

> *"Scan a medicine. Check its batch. Identify official quality alerts — even offline."*

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Dexie.js](https://img.shields.io/badge/IndexedDB-Dexie.js_4-0F4C81)](https://dexie.org/)
[![Tesseract.js](https://img.shields.io/badge/OCR-Tesseract.js_7_(WASM)-0D9488)](https://tesseract.projectnaptha.com/)
[![PWA](https://img.shields.io/badge/PWA-Workbox-5A0FC8?logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app/)
[![Vitest](https://img.shields.io/badge/Tests-Vitest_5-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

A local-first **Progressive Web App (PWA)** that helps pharmacies, clinics, and healthcare workers check medicine batch numbers against locally stored quality-alert records—using on-device camera OCR or manual entry—without requiring a backend server or active internet connection after initial setup.

| Field | Details |
| --- | --- |
| **Project** | Last-Mile Recall (Web / PWA) |
| **Team** | Prime Innovators |
| **College** | Smt. Kashibai Navale College of Engineering, Pune |
| **Event** | INCURSION 2027 |
| **Track** | HEALTH – FH-2 |

> [!CAUTION]
> **Safety Disclaimer**  
> BatchCheck is a decision-support application that checks medicine batch details against alert records stored on the device. It does **not** guarantee medicine safety, replace regulatory laboratory testing, or replace professional judgement. **`NOT LISTED` does NOT mean `SAFE`.**

---

## Documentation Index

| Guide | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, routes, IndexedDB schema, 3-pass OCR pipeline, matching engine rules |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Step-by-step instructions for every screen, workflow, and demo scenario |
| [docs/DATABASE_FORMAT.md](docs/DATABASE_FORMAT.md) | `schemaVersion: 1` JSON specification, validation rules, deduplication, and example JSON |
| [docs/OFFLINE_FUNCTIONALITY.md](docs/OFFLINE_FUNCTIONALITY.md) | Service Worker precaching, runtime caching, asset sizes, and offline test checklist |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel configuration, `vercel.json` headers/rewrites, HTTPS requirement, and PWA updates |

---

## Project Overview

Regulatory authorities periodically publish medicine quality-alert lists (such as Not of Standard Quality and Spurious drug notices) covering specific medicine batches. In practice, verifying stock at a pharmacy counter or rural health center by scrolling through lengthy PDF tables is slow, error-prone, and often impractical when connectivity is limited.

**BatchCheck** turns batch verification into a fast, browser-based workflow:

- **Point-and-scan or type:** Capture a medicine strip with the device camera (or upload an image / enter the batch manually).
- **On-device processing:** Extract batch number, medicine name, strength, dates, and manufacturer locally using bundled Tesseract.js WebAssembly OCR.
- **Offline matching:** Compare extracted details against an IndexedDB alert database using exact, OCR look-alike, and fuzzy similarity checks.
- **Actionable tracking:** Log flagged items into a timestamped Hold / Quarantine Log and keep a local Scan History.

**Intended users:** Community pharmacists, clinic staff, hospital pharmacy teams, stock inspectors, and health workers evaluating batch-level quality alerts—including in low-connectivity environments.

---

## Problem Statement

1. **Periodic alert publications:** Government medicine-quality alerts are issued on a recurring basis and identify individual affected batches rather than entire medicine brands.
2. **Difficult manual verification:** Checking physical strips row-by-row against lengthy PDF alert lists is slow and prone to human misreading.
3. **Connectivity constraints:** Clinics, dispensaries, and field workers may have unreliable or no internet access during routine stock checks.
4. **Risk of overlooked stock:** Without a quick, structured verification and quarantine workflow, flagged batches can be missed during dispensing or inventory checks.

BatchCheck helps reduce manual lookup friction with a camera-assisted, offline-first screening workflow—while keeping human review mandatory and never replacing official regulatory processes.

---

## Our Solution

```text
MEDICINE PACKAGE
       ↓
CAMERA SCANNING          (live getUserMedia preview, image upload, or manual input)
       ↓
ON-DEVICE TEXT RECOGNITION  (3-pass local Tesseract.js WASM OCR — zero cloud calls)
       ↓
BATCH DETAIL EXTRACTION  (rule-based parser + user review & edit confirmation)
       ↓
LOCAL DATABASE SEARCH    (IndexedDB via Dexie.js — no backend server)
       ↓
MATCHING ENGINE          (exact match, OCR look-alikes 0↔O/1↔I/5↔S/8↔B, edit distance)
       ↓
MATCH / NEAR MATCH / NOT LISTED
```

1. **Medicine Package:** Present the strip, blister foil, carton, or bottle label.
2. **Camera Scanning:** Capture a frame using the live rear/front camera, upload an existing image, or skip straight to manual entry.
3. **On-Device Text Recognition:** Run Tesseract.js locally in a Web Worker using a 3-pass pipeline (guide-box crop → grayscale foil contrast enhancement → full-frame fallback).
4. **Batch Detail Extraction:** Parse `B.No.`/`Lot No.`, medicine name, strength, MFG, EXP, and manufacturer, then let the user review and edit every field before checking.
5. **Local Database Search:** Query all alert records stored inside the browser's IndexedDB (`BatchCheckDB`).
6. **Matching Engine:** Evaluate exact batch equality, OCR look-alike substitutions (`0↔O`, `1↔I`, `5↔S`, `8↔B`), Damerau-Levenshtein edit distance, and secondary detail agreement/conflicts.
7. **Verification Outcome:** Return `MATCH`, `NEAR MATCH`, or `NOT LISTED` with a field-by-field comparison, source traceability, optional audio warning, and Hold Log action.

---

## Key Features & Implementation Status

Every item below has been verified directly against the current source code.

### Fully Implemented

| # | Feature | Details |
| --- | --- | --- |
| 1 | **Editable OCR Confirmation** | Review/edit batch number, medicine name, strength, manufacturer, MFG, and EXP dates, and inspect raw OCR text (`/app/confirm/ocr`). |
| 2 | **Offline Batch Verification** | Checks medicine details locally against IndexedDB (`BatchCheckDB`) with zero backend API calls. |
| 3 | **Exact Batch Matching** | Matches normalized batch numbers (case-insensitive, punctuation/whitespace stripped) when medicine name and ≥ 1 secondary detail agree with zero conflicts. |
| 4 | **Fuzzy & Similarity Matching** | Flags OCR look-alikes (`0↔O`, `1↔I`, `5↔S`, `8↔B`) and restricted Damerau-Levenshtein edit-distance candidates as `NEAR MATCH`—never `MATCH`. |
| 5 | **Three Verification Outcomes** | Displays `MATCH` (red), `NEAR MATCH` (amber), or `NOT LISTED` (neutral slate-blue) with field-by-field comparison cards. |
| 6 | **Manual Medicine Search** | Dedicated manual lookup form (`/app/manual`) for scratched, curved, or unreadable labels. |
| 7 | **Alert Database Browser** | Paginated (15/page) search by name, batch, manufacturer, or ID; filter by `NSQ`/`SPURIOUS` and `DEMO`/`VERIFIED_OFFICIAL`; full source PDF/page/row traceability (`/app/database`). |
| 8 | **Hold / Quarantine Log** | Save `MATCH` or `NEAR MATCH` items with timestamp and reason; manage status transitions (`ON_HOLD`, `REPORTED`, `RELEASED_AFTER_VERIFICATION`) with confirmation modals (`/app/hold-log`). |
| 9 | **Scan History** | Automatic logging of `CAMERA_OCR`, `MANUAL`, and `DEMO` checks with outcome filters (`All`, `MATCH`, `NEAR MATCH`, `NOT LISTED`), detail modal, and safe clear-history option (`/app/history`). |
| 10 | **Multilingual UI (EN / HI / MR)** | Instant switching between English, Hindi (`हिन्दी`), and Marathi (`मराठी`) with locally bundled Devanagari fonts (`@fontsource/noto-sans-devanagari`). |
| 11 | **Local Database Management** | Inspect DB metadata, run local staleness check (≥ 30 days), download starter JSON template, and restore the bundled 10-record demo dataset (`/app/db-management`). |
| 12 | **Validated JSON Data Import** | File-picker import strictly validated against `schemaVersion: 1` before opening an atomic Dexie transaction; supports `MERGE` and `REPLACE_ALL` with duplicate skipping and rollback on error. |
| 13 | **Demo Scenarios** | 5 one-tap synthetic scenarios on the Dashboard that execute the real IndexedDB database and `MatchingEngine`. |

### Partially Implemented / Environment-Dependent

| # | Feature | Current Scope & Limitation |
| --- | --- | --- |
| 14 | **Camera-Based Medicine Scanning** | Implemented via `navigator.mediaDevices.getUserMedia()` with flip-camera and image-upload fallback (`/app/scan`). Requires **HTTPS** (or `localhost`). **Torch/flashlight toggle** appears only on browsers exposing hardware torch capability (primarily Android Chrome). |
| 15 | **On-Device OCR (EN / HI / MR)** | English (`eng.traineddata.gz`) is precached on install for immediate offline OCR. Hindi (`eng+hin`) and Marathi (`eng+mar`) models are hosted locally at `/ocr/lang/` and cached via Workbox `CacheFirst` only after **first use while online**. |
| 16 | **Audio Alerts** | English spoken warnings (`match_en.wav`, `near_match_en.wav`, `not_listed_en.wav`) and outcome chimes (`tone_*.wav`) are fully bundled and work offline. Hindi/Marathi spoken alerts require `hi-IN`/`mr-IN` Web Speech API voices installed on the user's device; otherwise the app plays an alert tone + bundled English WAV with a notice. |

### Not Implemented in This Build (Planned / Future)

- **Official CDSCO / government alert feed integration** (`Check for Updates` currently operates in offline demo mode with `isRemoteFeedConfigured: false`).
- **Pre-bundled official regulatory alert dataset** (only 10 synthetic `DEMO` records ship in `public/demo_alerts.json`).
- **Exportable quarantine/hold reports** (e.g., CSV/PDF export) and **analytics dashboards**.

---

## Understanding Verification Results

| Result | Meaning | Recommended Action |
| --- | --- | --- |
| **MATCH** | Exact flagged batch match with agreeing medicine name and at least one agreeing secondary detail (manufacturer or expiry), with no conflicts | Do not dispense; hold/quarantine the stock, verify the source document, and report per protocol |
| **NEAR MATCH** | Similar batch (OCR look-alike `0↔O`/`1↔I`/`5↔S`/`8↔B` or small edit distance), exact batch with conflicting/uncertain details, or exact batch with insufficient identifying details | Hold and manually verify every detail on the physical package against the alert record |
| **NOT LISTED** | No matching or closely similar alert found in the local database | Continue normal checks; **this is not a safety guarantee** |

> [!WARNING]
> **`NOT LISTED` DOES NOT MEAN `SAFE`.**  
> The local database contains only the alert records currently loaded on your device. An unlisted batch may still be affected by newer, unimported, regional, or undetected quality issues. BatchCheck never replaces regulatory laboratory testing or professional judgement.

---

## Technology Stack

Verified from `package.json`, `vite.config.ts`, `vercel.json`, and `src/`:

| Category | Technology |
| --- | --- |
| **Frontend & UI Framework** | React `19.3.1`, React Router `7.18.8`, Tailwind CSS `4.3.5`, `lucide-react` `1.96.0` |
| **Programming Language** | TypeScript `7.1.2` (`strict: true`, ES2022 target) |
| **Build Tool** | Vite `8.4.6` (`@vitejs/plugin-react`, `@tailwindcss/vite`) |
| **Camera Access** | Browser `navigator.mediaDevices.getUserMedia()` + HTML5 Canvas API |
| **OCR Engine** | Tesseract.js `7.0.0` (Web Worker + locally bundled LSTM WASM core & `@tesseract.js-data/{eng,hin,mar}`) |
| **Database & Offline Storage** | IndexedDB via Dexie.js `4.4.7` & `dexie-react-hooks` `4.4.0`; `localStorage` (settings); `sessionStorage` (active result) |
| **PWA & Caching** | `vite-plugin-pwa` `2.0.0` (Workbox `generateSW`, Web App Manifest, maskable icons) |
| **Audio & Localization** | Bundled `.wav` spoken alerts & tones + Web Speech API (`speechSynthesis`) fallback; custom EN/HI/MR dictionary; `@fontsource/inter`, `@fontsource/jetbrains-mono`, `@fontsource/noto-sans-devanagari` |
| **Testing** | Vitest `5.1.2`, `fake-indexeddb` `6.2.9` |
| **Deployment** | Vercel (static SPA build + `vercel.json` rewrites & security headers) |

---

## Application Architecture

BatchCheck runs entirely in the browser with no backend server. Full module details and decision thresholds are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Component Architecture

```mermaid
flowchart TB
    UI["React UI Pages & Shell (/app/*)"]
    Cam["Camera Service (getUserMedia)"]
    OCR["3-Pass OCR Service (Tesseract.js WASM)"]
    Norm["Text Normalizer & OCR Parser"]
    Engine["3-Tier Matching Engine"]
    DB[("IndexedDB: BatchCheckDB (Dexie.js)")]
    Hold["Hold / Quarantine Log (holdRecords)"]
    Hist["Scan History (scanHistory)"]
    SW["Service Worker (Workbox PWA Cache)"]

    UI --> Cam
    Cam --> OCR
    OCR --> Norm
    Norm --> UI
    UI --> Engine
    Engine --> Norm
    Engine <--> DB
    UI --> Hold
    Hold --> DB
    UI --> Hist
    Hist --> DB
    SW -.->|"Precaches shell, fonts, audio & EN OCR"| UI
```

### Verification Data Flow

```mermaid
flowchart LR
    A["Medicine Pack"] --> B["Camera / Upload / Manual"]
    B --> C["On-Device OCR & Field Parse"]
    C --> D["User Review & Edit"]
    D --> E["Normalize Batch & Details"]
    E --> F["Matching Engine vs IndexedDB"]
    F --> G{"Outcome"}
    G -->|"Exact + agreeing details"| H["MATCH (Red)"]
    G -->|"Look-alike / fuzzy / conflict"| I["NEAR MATCH (Amber)"]
    G -->|"No close record"| J["NOT LISTED (Slate-Blue)"]
```

---

## Offline Functionality

BatchCheck is designed to continue operating with zero internet access once initialized. See [docs/OFFLINE_FUNCTIONALITY.md](docs/OFFLINE_FUNCTIONALITY.md) for full cache details and a step-by-step offline test checklist.

- **First visit requires internet:** Load the production build (`npm run preview` or HTTPS deployment) once online so the Service Worker (`dist/sw.js`) caches the app shell, fonts, icons, audio clips, `demo_alerts.json`, and core English OCR engine (**82 precached entries, 9,480.47 KiB / ~9.26 MiB** in the verified build).
- **Ready indicator:** Wait for the **"Core app & OCR engine cached — ready for offline use."** toast.
- **Persistent storage:** Alert records, Hold Log entries, and Scan History live inside IndexedDB (`BatchCheckDB`); language and audio preferences persist in `localStorage`.
- **Regional OCR caveat:** Hindi (`hin.traineddata.gz`, 1.33 MB) and Marathi (`mar.traineddata.gz`, 1.88 MB) models are cached automatically on first selection while online (`batchcheck-ocr-lang-v1`).
- **Non-destructive updates:** Service Worker updates prompt the user (`PwaUpdatePrompt`) and never erase IndexedDB records.

---

## Installation and Setup

### Prerequisites

- **Node.js** 20+ and **npm**
- A modern Chromium, Firefox, or Safari browser

### Commands

```bash
# 1. Clone the repository
git clone https://github.com/shailesh-pande01/BatchCheck-Web.git
cd BatchCheck-Web

# 2. Install dependencies
npm install

# 3. Start development server (localhost supports camera APIs; SW disabled in dev)
npm run dev

# 4. Run TypeScript type check
npm run typecheck

# 5. Run unit & IndexedDB tests (Vitest + fake-indexeddb)
npm test

# 6. Build production bundle + Service Worker (runs tsc --noEmit && vite build)
npm run build

# 7. Preview production build locally (port 4173 — recommended for testing PWA/offline)
npm run preview
```

Dev server runs on Vite's default port (`http://localhost:5173`), and production preview runs on `http://localhost:4173`.

---

## How to Use the Application

For detailed screen-by-screen instructions, see [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

1. **Open the Dashboard:** Visit `/` and click **Open App** (or go to `/app`). Ten synthetic demo records are seeded automatically on first launch.
2. **Scan a Medicine:** Open **Scan Medicine** (`/app/scan`), select OCR language (`EN`/`HI`/`MR`), align the label in the guide frame, and capture—or upload a photo.
3. **Review OCR Details:** On **Confirm & Edit** (`/app/confirm/ocr`), inspect raw OCR text and correct any misread characters before verifying.
4. **Verify the Batch:** Tap **Verify Batch** to run the 3-tier `MatchingEngine` against IndexedDB.
5. **Interpret the Result:** Review the `MATCH`, `NEAR MATCH`, or `NOT LISTED` verdict, field-by-field comparison, and source reference on `/app/result`.
6. **Manual Search:** Use `/app/manual` to type batch and medicine details directly.
7. **Quarantine Flagged Stock:** For `MATCH` or `NEAR MATCH` outcomes, tap **Add to Hold Log** and track status changes (`ON_HOLD` → `REPORTED` / `RELEASED_AFTER_VERIFICATION`) on `/app/hold-log`.
8. **Check Scan History:** Filter past checks by outcome on `/app/history` or clear history safely without touching Hold Log or alert records.
9. **Change Language & Audio:** Switch between English, Hindi, and Marathi, toggle auto-play on `MATCH`, and test audio alerts in **Settings** (`/app/settings`).
10. **Import Alert JSON:** Open **Database Management** (`/app/db-management`) to download an example template and import validated `schemaVersion: 1` JSON files in `MERGE` or `REPLACE_ALL` mode.
11. **Try Demo Mode:** Tap any of the 5 built-in scenarios on the Dashboard to run real database verification immediately.

---

## Demo Mode

The Dashboard includes **5 synthetic demonstration scenarios** (`DEMO_SCENARIOS` in `src/data/models/domain.ts`) that run through the real IndexedDB database and `MatchingEngine`:

| # | Scenario | Medicine & Batch | Expected Outcome |
| --- | --- | --- | --- |
| 1 | Exact Match | `SAMPLE TAB 500 mg` • `DEMO1234` | `MATCH` |
| 2 | Second Exact Match | `DEMOXYCLIN CAPSULE 250 mg` • `SYNSP9021` (Spurious) | `MATCH` |
| 3 | Near Match (OCR 0/O) | `SAMPLE TAB 500 mg` • `DEM01234` | `NEAR MATCH` |
| 4 | Conflicting Medicine Details | `SYNTHOCIN SYRUP 100 ml` • `DEMO1234` | `NEAR MATCH` |
| 5 | Not Listed | `TESTMOL TABLET 650 mg` • `UNLST4455` | `NOT LISTED` |

> All bundled records (`public/demo_alerts.json`, version `DEMO-2026.12-v1`, 10 entries) are **strictly synthetic demonstration records** marked `"dataClassification": "DEMO"`. They are **not** official government alerts.

---

## Data Format and Database Management

BatchCheck validates imported alert JSON files against `schemaVersion: 1` before opening any database transaction. See [docs/DATABASE_FORMAT.md](docs/DATABASE_FORMAT.md) for the full field table, validation rules, and deduplication logic.

- **Required top-level fields:** `schemaVersion` (`1`), `databaseVersionName`, `databaseVersionCode` (positive integer), `sourceTitle`, `records` (non-empty array).
- **Optional top-level fields:** `lastUpdated` (`YYYY-MM-DD`), `sourceType` (`DEMO` | `VERIFIED_OFFICIAL`), `notes`.
- **Required record fields:** `recordId`, `medicineName`, `batchNumber`, `manufacturer`, `alertMonth`, `alertType` (`NSQ` | `SPURIOUS`), `officialSourceTitle`.
- **Optional record fields:** `strength`, `manufacturingDate`, `expiryDate`, `sourcePdfReference`, `sourcePage`, `sourceRow`, `dataClassification`, `failureReason`.
- **Duplicate key:** Unique IndexedDB index on `${normalizedBatch}|${normalizedMedicineName}|${normalizedExpiryDate}`.
- **Import modes:** `MERGE` (preserves existing records, updates matching IDs, skips duplicates) or `REPLACE_ALL` (replaces only `medicineAlerts`; Hold Log & Scan History stay intact).

Representative excerpt from `public/demo_alerts.json`:

```json
{
  "schemaVersion": 1,
  "databaseVersionName": "DEMO-2026.12-v1",
  "databaseVersionCode": 1,
  "lastUpdated": "2026-12-01",
  "sourceTitle": "Synthetic Demonstration Dataset (NOT Official CDSCO Data)",
  "sourceType": "DEMO",
  "notes": "All records in this file are purely synthetic entries created for the INCURSION 2027 presentation and offline verification testing. They do not represent real government drug alerts or real pharmaceutical manufacturers.",
  "records": [
    {
      "recordId": "DEMO-001",
      "medicineName": "SAMPLE TAB",
      "strength": "500 mg",
      "batchNumber": "DEMO1234",
      "manufacturer": "Demo Pharmaceuticals",
      "manufacturingDate": "2025-08",
      "expiryDate": "2027-08",
      "alertMonth": "DEMO DATA",
      "alertType": "NSQ",
      "officialSourceTitle": "DEMO ALERT – SYNTHETIC DATA ONLY",
      "sourcePdfReference": "SYNTHETIC_DEMO_ONLY_v1.pdf",
      "sourcePage": 1,
      "sourceRow": 1,
      "dataClassification": "DEMO",
      "failureReason": "Synthetic demo entry: simulated dissolution check failure (not an official alert)."
    }
  ]
}
```

---

## Privacy and Security

Verified directly by inspecting `src/` and `vercel.json`:

- **Medicine photos stay local:** Camera frames and uploaded images are processed on-device via Canvas and Tesseract.js WASM (`public/ocr/`). No image is uploaded anywhere.
- **No external APIs or telemetry:** A source scan confirms zero external `http(s)` fetch calls in `src/`. The only `fetch()` call loads same-origin `/demo_alerts.json` for initial seeding and demo restore.
- **Local storage only:** Alert data, Hold Log, Scan History, and settings stay inside your browser (`IndexedDB`, `localStorage`, `sessionStorage`).
- **Validated imports:** JSON files are strictly type- and date-checked before any IndexedDB write; malformed files are rejected cleanly without modifying stored records.
- **Security headers (`vercel.json`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.

---

## Testing

### Verified Automated Test & Build Results

Executed on this workspace:

```bash
npm test
# RUN v5.1.2
# ✓ src/tests/matchingEngine.test.ts (13 tests) 12ms
# ✓ src/tests/dataAndOcr.test.ts (11 tests) 69ms
# Test Files  2 passed (2)
#      Tests  24 passed (24)

npm run build
# tsc --noEmit && vite build
# ✓ built in 808ms
# PWA v2.0.0 — mode: generateSW — precache: 82 entries (9480.47 KiB)
```

*(Note: Vite logs an informational warning that the main JS bundle `dist/assets/index-*.js` is 569.02 kB minified / 172.35 kB gzipped.)*

### Test Coverage Breakdown

| Area | Status | Details |
| --- | --- | --- |
| **Matching Engine** (`matchingEngine.test.ts`) | Automated (13 tests) | Exact match, partial details, `0↔O` / `1↔I` / `5↔S` / `8↔B` look-alikes, edit distance 1, conflicting name/strength, `NOT_LISTED`, invalid batch validation, and all 5 `DEMO_SCENARIOS` |
| **Text Normalizer & OCR Parser** (`dataAndOcr.test.ts`) | Automated (5 tests) | Batch & confusable normalization, date parsing, standard label extraction, `LOT` / next-line batch / MRP filtering, missing batch |
| **JSON Parser & IndexedDB** (`dataAndOcr.test.ts`) | Automated (6 tests) | Schema validation, malformed JSON/date rejection, duplicate-key equivalence, single-time demo seeding, merge deduplication, rollback safety, normalized search, Hold Log & Scan History persistence (`fake-indexeddb`) |
| **Live Camera / WASM OCR / Offline PWA** | Manual verification | Not automated in Node Vitest; verify using `npm run build && npm run preview` and the checklist in [docs/OFFLINE_FUNCTIONALITY.md](docs/OFFLINE_FUNCTIONALITY.md) |

---

## Deployment Guide

BatchCheck includes a preconfigured [`vercel.json`](vercel.json) for static deployment on **Vercel**. Full instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** None required
- **SPA Routing:** Rewrites app routes to `/index.html` while preserving `/assets/`, `/icons/`, `/ocr/`, `/audio/`, `/demo_alerts.json`, `/sw.js`, `/workbox-*.js`, and `/manifest.webmanifest`.
- **HTTPS & Camera:** Vercel serves production deployments over HTTPS, which browsers require for `getUserMedia()`.
- **Service Worker Headers:** `/sw.js` uses `Cache-Control: no-cache, no-store, must-revalidate`; `/ocr/*` uses long-term immutable caching.

---

## Browser Compatibility and Limitations

| Capability | Notes & Browser Differences |
| --- | --- |
| **Camera Access** | Requires HTTPS or `localhost`. Plain HTTP falls back automatically to image upload and manual entry. Torch toggle works only on supported mobile browsers (primarily Android Chrome); unsupported browsers hide it and offer Flip Camera. |
| **OCR Performance & Foil Strips** | WASM OCR runs on-device CPU and is slower on low-end phones. Dot-matrix print on curved/shiny blister foil can still produce misreads (`0↔O`, `1↔I`, `5↔S`, `8↔B`); always verify extracted fields on the Confirmation screen. |
| **Offline Caching & Regional OCR** | Core English OCR is precached (~9.26 MiB total precache). Hindi and Marathi OCR models must be selected once while online before offline use. |
| **Speech Synthesis** | English spoken `.wav` warnings and chimes always play offline. Hindi/Marathi spoken alerts depend on OS/browser-installed `hi-IN` / `mr-IN` voices (falls back to tone + English WAV with a notice). |
| **PWA Installation** | Chrome/Edge (desktop & Android) expose the native install prompt (`beforeinstallprompt`). iOS/iPadOS Safari requires **Share → Add to Home Screen**. |
| **Browser Storage** | IndexedDB and caches can be evicted under severe disk pressure or cleared automatically in Private/Incognito sessions. Installing as a PWA improves durability. |

---

## Screenshots

No website screenshots are currently stored in this repository. Once captured from a live build, add real screenshots under `docs/screenshots/` and link them below:

| Screen | Placeholder |
| --- | --- |
| 1. Home Dashboard (`/app`) | *To be added* |
| 2. Medicine Scanner (`/app/scan`) | *To be added* |
| 3. OCR Confirmation (`/app/confirm/ocr`) | *To be added* |
| 4. `MATCH` Result (`/app/result`) | *To be added* |
| 5. `NEAR MATCH` Result (`/app/result`) | *To be added* |
| 6. `NOT LISTED` Result (`/app/result`) | *To be added* |
| 7. Hold / Quarantine Log (`/app/hold-log`) | *To be added* |
| 8. Scan History (`/app/history`) | *To be added* |

---

## Project Structure

```text
BatchCheck-Web/
├── docs/                          # Extended technical & user documentation
│   ├── ARCHITECTURE.md
│   ├── DATABASE_FORMAT.md
│   ├── DEPLOYMENT.md
│   ├── OFFLINE_FUNCTIONALITY.md
│   └── USER_GUIDE.md
├── public/                        # Static assets copied verbatim to dist/
│   ├── audio/                     # Bundled offline WAV warnings (EN) & alert tones
│   ├── icons/                     # SVG, 192/512 PNG, maskable PNG, Apple touch icon
│   ├── ocr/                       # Local Tesseract worker, WASM core & EN/HI/MR models
│   ├── demo_alerts.json           # 10 synthetic DEMO alert records (schemaVersion: 1)
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── PwaUpdatePrompt.tsx    # Non-destructive SW update & offline-ready banners
│   │   └── SharedUI.tsx           # Badges, disclaimers, detail rows, modals
│   ├── context/
│   │   └── AppContext.tsx         # Language, audio toggle, draft & session result state
│   ├── data/
│   │   ├── database/batchCheckDb.ts   # Dexie.js IndexedDB schema & indexes
│   │   ├── models/domain.ts           # Types, enums & 5 Demo Scenarios
│   │   └── repositories/              # Alert, HoldLog, ScanHistory, Settings, Seeder, AlertJsonParser
│   ├── features/
│   │   ├── matching/              # matchingEngine.ts, batchSimilarity.ts, verifyMedicine.ts
│   │   └── ocr/                   # imagePreprocessor.ts, ocrService.ts, ocrTextParser.ts
│   ├── layouts/
│   │   └── AppLayout.tsx          # Desktop sidebar + mobile bottom navigation shell
│   ├── localization/
│   │   └── strings.ts             # English, Hindi & Marathi UI/TTS strings
│   ├── pages/                     # Route views (Landing, Home, Scanner, Confirm, Result, Database,
│   │                              # AlertDetail, DatabaseManagement, HoldLog, ScanHistory, Settings, About)
│   ├── services/
│   │   ├── audio/audioAlertService.ts
│   │   ├── camera/cameraService.ts
│   │   └── offline/               # useNetworkStatus.ts, usePwaInstall.ts
│   ├── styles/index.css           # Tailwind CSS v4 tokens + locally bundled @fontsource fonts
│   ├── tests/                     # matchingEngine.test.ts, dataAndOcr.test.ts
│   ├── utils/                     # textNormalizer.ts, dateFormat.ts
│   ├── App.tsx                    # React Router route configuration
│   └── main.tsx                   # Application entry point
├── index.html                     # HTML entry point & PWA meta tags
├── package.json                   # Dependencies & npm scripts
├── tsconfig.json                  # TypeScript strict configuration
├── vercel.json                    # Vercel SPA rewrites, caching & security headers
└── vite.config.ts                 # Vite, Tailwind, Vitest & vite-plugin-pwa/Workbox config
```

---

## Future Scope *(Planned — Not Yet Implemented)*

- **Verified official government-data integration:** Automated ingestion and signed distribution of published regulatory medicine-alert datasets.
- **Expanded language support:** Additional regional Indian languages for both UI and OCR recognition.
- **Improved OCR for curved and reflective packaging:** Enhanced image pre-processing and detection for low-contrast dot-matrix foil prints.
- **Additional medicine-alert sources:** Support for importing and distinguishing multiple verified public health alert sources.
- **Exportable quarantine reports:** Exporting Hold / Quarantine Log entries to shareable CSV/PDF records.
- **Medicine-alert analytics:** Summary views across imported alert datasets and local inspection logs.

---

## Team and Acknowledgement

- **Team:** Prime Innovators
- **Institution:** Smt. Kashibai Navale College of Engineering, Pune
- **Event:** INCURSION 2027
- **Track:** HEALTH – FH-2

---

## Disclaimer

> **BatchCheck is a decision-support application that checks medicine batch details against alert records stored on the device. It does not guarantee medicine safety, replace regulatory laboratory testing, or replace professional judgement. NOT LISTED does not mean SAFE.**
