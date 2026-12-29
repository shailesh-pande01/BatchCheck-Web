# BatchCheck – Offline Medicine Batch Alert Checker (Web / PWA)

> *"Scan a medicine. Check its batch. Identify official quality alerts — even offline."*

**Project:** Last-Mile Recall  
**Team:** Prime Innovators  
**College:** Smt. Kashibai Navale College of Engineering, Pune  
**Event:** INCURSION 2027  
**Track:** HEALTH – FH-2  

> **Important Safety Disclaimer**  
> BatchCheck is a **decision-support tool** that checks scanned medicine batch details against alert records stored locally on the device. It does **not** guarantee medicine safety, replace regulatory laboratory testing, or replace professional judgement. **`NOT LISTED` does NOT mean `SAFE`.**

---

## Overview

This repository is the complete browser-based **Progressive Web App (PWA)** counterpart to the native BatchCheck Android application. It reproduces the Android app's actual business logic, Room-equivalent database schema, three-tier matching engine, OCR label parser, multilingual translations (English, Hindi, Marathi), Hold/Quarantine Log, Scan History, and JSON update workflow — entirely inside the browser with **zero backend server and zero external CDN dependencies for core offline operation**.

### Key Features

- **Public Introduction Page (`/`) & Full Application (`/app`)**: Responsive desktop sidebar layout and mobile bottom-navigation bar.
- **Browser Camera Scanning (`/app/scan`)**: Live `navigator.mediaDevices.getUserMedia()` preview with rectangular guide frame, animated scan line, camera flip, torch toggle (where supported), image upload fallback, and manual entry fallback.
- **100% On-Device Offline OCR**: Locally bundled **Tesseract.js** Web Worker, WebAssembly core (`tesseract-core-lstm.wasm.js`), and English/Hindi/Marathi LSTM traineddata (`public/ocr/`). Implements the Android 3-pass pipeline (guide-box crop → glare/contrast foil enhancement → full frame fallback). Images **never** leave the user's device.
- **Editable OCR Confirmation & Manual Batch Search (`/app/confirm/ocr`, `/app/manual`)**: Inspect raw OCR text, edit every field (`B.No.`, medicine name, strength, manufacturer, MFG, EXP), and validate before verification.
- **Three-Tier Matching Engine (`src/features/matching/matchingEngine.ts`)**: Exact TypeScript port of Android `MatchingEngine.kt` + `BatchSimilarity.kt` + `TextNormalizer.kt`:
  - Exact normalized batch + agreeing name & secondary detail → **`MATCH`** (Red)
  - OCR look-alikes (`0↔O`, `1↔I`, `5↔S`, `8↔B`), edit-distance similarity, or conflicting/insufficient details → **`NEAR MATCH`** (Amber). Fuzzy matches **never** produce `MATCH` on their own.
  - No sufficiently close alert → **`NOT LISTED`** (Neutral slate-blue — never green, never labeled "SAFE").
- **Five Built-in Demo Scenarios**: One-tap synthetic test inputs on the Dashboard that execute the **real IndexedDB database and `MatchingEngine`**.
- **Persistent IndexedDB Storage (Dexie.js)**: Seeded once on first launch with 10 synthetic demonstration records (`public/demo_alerts.json`). Includes indexes (`normalizedBatch`, `confusableBatch`, `normalizedMedicineName`, unique `duplicateKey`), duplicate prevention, and atomic transactions.
- **Alert Database Browser & Detail Traceability (`/app/database`)**: Search by medicine name, batch, manufacturer, or record ID; filter by `NSQ` / `SPURIOUS` and `DEMO` / `VERIFIED_OFFICIAL`; pagination; view source PDF/page/row traceability.
- **Hold / Quarantine Log (`/app/hold-log`)**: Timestamped quarantine records with confirmation modals for every status transition (`On Hold`, `Reported`, `Released After Verification`).
- **Scan History (`/app/history`)**: Filter by outcome (`All`, `MATCH`, `NEAR MATCH`, `NOT LISTED`), view detail modal, clear history after confirmation (without touching alert or hold records).
- **Multilingual UI & Offline Audio Alerts**: Verbatim English, Hindi (`हिन्दी`), and Marathi (`मराठी`) strings ported from Android `LocalizedStrings.kt`. Locally packaged English spoken WAV warnings + acoustic cues + Web Speech API for regional voices with graceful fallback.
- **Database Management (`/app/db-management`)**: File picker JSON import with strict schema validation, `Merge` vs `Replace All` mode, atomic rollback on error, downloadable example JSON template, offline update-check status, and bundled demo restore.
- **Installable PWA & Offline Support**: Web App Manifest, custom maskable & standard icons, Workbox Service Worker precaching the app shell, fonts, icons, demo dataset, audio clips, and offline English OCR WASM bundle, plus non-destructive update notification prompt.

---

## Run Locally

### Prerequisites
- Node.js 20+ and npm

### Commands
```bash
# Install dependencies
npm install

# Start development server (localhost supports camera APIs)
npm run dev

# Run unit & IndexedDB tests (Vitest + fake-indexeddb)
npm test

# Type-check & build production bundle + Service Worker
npm run build

# Preview production build locally (recommended for testing PWA & offline mode)
npm run preview
```

Open `http://localhost:4173` (production preview) or `http://localhost:5173` (dev server).

---

## Project Structure

```text
src/
├── components/
│   ├── PwaUpdatePrompt.tsx      # Non-destructive SW update & offline-ready banners
│   └── SharedUI.tsx             # Badges, disclaimer banners, detail rows, modals
├── context/
│   └── AppContext.tsx           # Reactive language, audio setting, draft & result state
├── data/
│   ├── database/batchCheckDb.ts # Dexie.js IndexedDB schema & indexes
│   ├── models/domain.ts         # Domain types, enums & 5 Demo Scenarios
│   └── repositories/            # Alert, HoldLog, ScanHistory, Settings, Seeder, AlertJsonParser
├── features/
│   ├── matching/                # MatchingEngine, BatchSimilarity, verifyMedicine
│   └── ocr/                     # ImagePreprocessor, OcrTextParser, OfflineOcrService
├── layouts/
│   └── AppLayout.tsx            # Desktop sidebar + mobile bottom navigation shell
├── localization/
│   └── strings.ts               # Verbatim EN / HI / MR translations
├── pages/
│   ├── LandingPage.tsx          # Public introduction page (/)
│   ├── HomePage.tsx             # Dashboard (/app)
│   ├── ScannerPage.tsx          # Camera & offline OCR scanner (/app/scan)
│   ├── ConfirmationPage.tsx     # OCR confirm & manual batch entry (/app/confirm/ocr, /app/manual)
│   ├── ResultPage.tsx           # MATCH / NEAR MATCH / NOT LISTED (/app/result)
│   ├── AlertDatabasePage.tsx    # Alert browser (/app/database)
│   ├── AlertDetailPage.tsx      # Alert traceability detail (/app/database/:recordId)
│   ├── DatabaseManagementPage.tsx # JSON import, schema guide, demo restore (/app/db-management)
│   ├── HoldLogPage.tsx          # Hold list & status management (/app/hold-log)
│   ├── ScanHistoryPage.tsx      # Scan history & filters (/app/history)
│   ├── SettingsPage.tsx         # Language, audio, PWA install, privacy (/app/settings)
│   └── AboutPage.tsx            # Team & disclaimer (/app/about)
├── services/
│   ├── audio/audioAlertService.ts
│   ├── camera/cameraService.ts
│   └── offline/                 # useNetworkStatus, usePwaInstall
├── styles/index.css             # Tailwind v4 tokens + locally bundled @fontsource fonts
├── tests/                       # Vitest matching, OCR, JSON & Dexie test suites
└── utils/                       # TextNormalizer & date formatters

public/
├── audio/                       # Offline WAV warnings (EN) + outcome alert tones
├── icons/                       # SVG, 192/512 PNG, maskable PNG, Apple touch icon
├── ocr/                         # Locally bundled Tesseract worker, WASM core & EN/HI/MR models
└── demo_alerts.json             # 10 synthetic demo alert records
```

---

## Deploying to Vercel

1. Push this directory to a Git repository (or deploy directly via Vercel CLI `npx vercel`).
2. Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
3. `vercel.json` is already configured with:
   - SPA route rewrites (preserving `/assets/`, `/ocr/`, `/audio/`, `/icons/`, `/sw.js`, `/manifest.webmanifest`, and `/demo_alerts.json`)
   - `Cache-Control: no-cache` for `/sw.js`
   - Immutable caching for `/ocr/*`
   - `Permissions-Policy: camera=(self)` and security headers
4. Vercel serves production deployments over **HTTPS**, which is required by browsers for `getUserMedia()` camera access on mobile and desktop devices.

---

## Installing as a PWA & Offline Caching

- **First visit requires internet** so the browser can download and precache the application shell, fonts, icons, `demo_alerts.json`, offline audio clips, and the English Tesseract OCR engine (`worker.min.js`, `tesseract-core-lstm.wasm.js`, `eng.traineddata.gz` — ~9.5 MB total).
- Wait until the **"Core app & OCR engine cached — ready for offline use"** toast appears (or check DevTools → Application → Service Workers / Cache Storage).
- **Android Chrome / Desktop Chrome / Edge:** Click **Install BatchCheck** in the sidebar/Settings or use the browser's install icon.
- **iPhone / iPad Safari:** Tap **Share → Add to Home Screen**.
- **Hindi / Marathi OCR models** (`hin.traineddata.gz`, `mar.traineddata.gz`) are hosted locally at `/ocr/lang/` and cached automatically on first use via Workbox `CacheFirst` runtime caching (keeping initial install lighter).

### Offline Test Checklist
1. Open the production build online (`npm run preview` or HTTPS deployment).
2. Wait for the Service Worker to install and precache assets.
3. Disconnect network / enable Offline mode in DevTools.
4. Reload `/app`, run a Demo Scenario, run a Manual Batch Search, browse Alert Database, save a Hold Log entry, check Scan History, and switch EN/HI/MR.
5. Close and reopen the browser tab — verify IndexedDB records persist.

---

## JSON Database Format

Import files must follow `schemaVersion: 1`. Click **Download Example JSON** in **Database Management** for a ready-to-edit template. All bundled records are strictly labeled `"dataClassification": "DEMO"` and `"alertMonth": "DEMO DATA"` — **no live CDSCO feed or official government alert data is included in this demonstration build**.

---

## Known Browser Limitations

- **HTTPS required for camera:** Browsers restrict `navigator.mediaDevices.getUserMedia()` to HTTPS origins or `localhost`. Over plain HTTP, the scanner automatically falls back to image upload and manual entry.
- **Torch / Flashlight:** Only available on supported mobile browsers (primarily Android Chrome); unsupported browsers automatically hide the torch button and expose Flip Camera instead.
- **Regional voice synthesis:** Offline Hindi and Marathi spoken alerts rely on whether `hi-IN` / `mr-IN` voices are installed in the user's OS/browser. English spoken warnings and acoustic alert tones are bundled locally as `.wav` files and always play offline; when a regional voice is absent, the app displays a notice and plays the alert tone + English offline clip.
- **OCR accuracy on reflective strips:** Tiny dot-matrix text on curved, shiny aluminium blister foil can produce character confusions (`0↔O`, `1↔I`, `5↔S`, `8↔B`). Always review extracted text on the Confirmation Screen before verifying.
- **Storage eviction:** Browsers may clear IndexedDB under extreme disk pressure unless the app is installed as a PWA or granted persistent storage.
- **Hindi/Marathi OCR first-use caching:** To keep initial precache lean, `hin.traineddata.gz` and `mar.traineddata.gz` must be selected once while online before they are available offline. English OCR (`eng.traineddata.gz`) is precached immediately.

---

## Synthetic Demo Scenarios

| # | Scenario | Medicine & Batch | Expected Outcome |
| - | --- | --- | --- |
| 1 | Exact Match | `SAMPLE TAB 500 mg` • `DEMO1234` | `MATCH` |
| 2 | Second Exact Match | `DEMOXYCLIN CAPSULE 250 mg` • `SYNSP9021` (Spurious) | `MATCH` |
| 3 | Near Match (OCR 0/O) | `SAMPLE TAB 500 mg` • `DEM01234` | `NEAR MATCH` |
| 4 | Conflicting Details | `SYNTHOCIN SYRUP 100 ml` • `DEMO1234` | `NEAR MATCH` |
| 5 | Not Listed | `TESTMOL TABLET 650 mg` • `UNLST4455` | `NOT LISTED` |
