# BatchCheck Architecture Guide

This document describes the technical architecture, module boundaries, data flow, OCR pipeline, and matching engine of the **BatchCheck Web / PWA** application (`batchcheck-web` v1.0.0).

---

## 1. Architectural Principles

- **Local-First & Zero Backend:** All verification, OCR recognition, storage, and history management happen inside the browser. There is no application server, authentication layer, or external API dependency.
- **Safety-Biased Verification:** Ambiguous, OCR-confusable, partial, or conflicting results never produce a `MATCH` verdict. They downgrade to `NEAR MATCH` for human review. `NOT LISTED` is intentionally neutral and never labeled "SAFE".
- **Clear Separation of Concerns:** UI pages (`src/pages/`) remain thin, calling repositories (`src/data/repositories/`), services (`src/services/`), and pure domain engines (`src/features/matching/`, `src/utils/`).
- **Android Parity:** The TypeScript matching engine, text normalizer, OCR parser, JSON parser, database schema, and EN/HI/MR localization strings mirror the BatchCheck Android implementation.

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph UI["Presentation Layer (React 19 + React Router 7 + Tailwind CSS v4)"]
        Landing["LandingPage (/)"]
        Shell["AppLayout (/app shell: sidebar & mobile nav)"]
        Pages["Feature Pages (Home, Scanner, Confirm, Result, Database, DB Mgmt, Hold Log, History, Settings, About)"]
        Context["AppContext (language, audio toggle, draft & session result)"]
        L10n["Localization (src/localization/strings.ts: EN / HI / MR)"]
    end

    subgraph Services["Browser Services Layer (src/services/)"]
        Cam["cameraService.ts (getUserMedia, flip, torch, canvas capture)"]
        Audio["audioAlertService.ts (offline WAV + Web Speech API fallback)"]
        Net["useNetworkStatus.ts & usePwaInstall.ts"]
    end

    subgraph Engines["Domain Feature Pipelines (src/features/ & src/utils/)"]
        Prep["imagePreprocessor.ts (scale, guide crop, foil contrast)"]
        OCR["ocrService.ts (Tesseract.js WASM 3-pass worker)"]
        OcrParser["ocrTextParser.ts (rule-based field extractor)"]
        Norm["textNormalizer.ts (batch, confusable, name, maker, date)"]
        Sim["batchSimilarity.ts (Damerau-Levenshtein, Jaccard, look-alikes)"]
        Match["matchingEngine.ts (3-tier safety-biased verifier)"]
        Verify["verifyMedicine.ts (orchestrates DB lookup + history write)"]
    end

    subgraph Data["Persistence Layer (IndexedDB via Dexie.js 4)"]
        DB[("BatchCheckDB")]
        Alerts["medicineAlerts table"]
        Holds["holdRecords table"]
        Hist["scanHistory table"]
        Meta["databaseMetadata table"]
        Local["localStorage (language, autoAudio, seeded flag)"]
        Session["sessionStorage (latest verification result)"]
    end

    subgraph PWA["Offline Runtime (vite-plugin-pwa / Workbox)"]
        SW["sw.js (Precache + CacheFirst runtime caches)"]
        Assets["Local Assets (public/ocr/, public/audio/, demo_alerts.json, fonts, icons)"]
    end

    Landing --> Shell --> Pages
    Pages <--> Context
    Context --> L10n
    Pages --> Cam
    Pages --> Audio
    Pages --> Net
    Cam --> Prep --> OCR --> OcrParser --> Context
    Pages --> Verify
    Verify --> Match
    Match --> Norm
    Match --> Sim
    Verify --> DB
    Pages --> DB
    DB --- Alerts
    DB --- Holds
    DB --- Hist
    DB --- Meta
    Context --> Local
    Context --> Session
    SW --> Assets
```

---

## 3. Application Routes

Defined in `src/App.tsx` using `react-router-dom` v7 (`BrowserRouter`):

| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `LandingPage` | Public introduction page summarizing problem, workflow, and features |
| `/app` | `HomePage` | Dashboard with live IndexedDB counts, quick actions, and 5 Demo Scenarios |
| `/app/scan` | `ScannerPage` | Live camera preview, image upload, OCR language selector, and 3-pass OCR |
| `/app/confirm/ocr` | `ConfirmationPage` (`isOcrMode={true}`) | Review/edit OCR-extracted fields and inspect raw OCR text |
| `/app/manual` | `ConfirmationPage` (`isOcrMode={false}`) | Manual batch and medicine detail entry |
| `/app/result` | `ResultPage` | Verification outcome (`MATCH` / `NEAR MATCH` / `NOT LISTED`), field comparison, audio alert, and Hold Log action |
| `/app/database` | `AlertDatabasePage` | Paginated (`PAGE_SIZE = 15`) searchable/filterable alert browser |
| `/app/database/:recordId` | `AlertDetailPage` | Full alert record details and source PDF/page/row traceability |
| `/app/db-management` | `DatabaseManagementPage` | Database metadata, JSON import (`MERGE` / `REPLACE_ALL`), example download, offline update check, demo restore |
| `/app/hold-log` | `HoldLogPage` | Timestamped quarantine records list |
| `/app/hold-log/:holdId` | `HoldDetailPage` | Quarantine item details and status transition controls |
| `/app/history` | `ScanHistoryPage` | Past verification checks with outcome filter chips and clear-history confirmation |
| `/app/settings` | `SettingsPage` | Language, auto-audio toggle, audio test, PWA install button, history clearing, privacy summary |
| `/app/about` | `AboutPage` | Project, team, event metadata, and safety disclaimer |
| `*` | `Navigate` | Redirects unknown paths to `/` |

---

## 4. Storage Layer (`BatchCheckDB`)

Managed by Dexie.js (`src/data/database/batchCheckDb.ts`), schema version `1`:

| Object Store | Primary Key | Secondary Indexes |
| --- | --- | --- |
| `medicineAlerts` | `recordId` | `&duplicateKey` (unique), `normalizedBatch`, `confusableBatch`, `normalizedMedicineName`, `alertType`, `dataClassification` |
| `holdRecords` | `++id` (auto-increment) | `timestampMillis`, `status`, `verificationResult`, `matchedAlertId` |
| `scanHistory` | `++id` (auto-increment) | `timestampMillis`, `verificationResult`, `inputSource` |
| `databaseMetadata` | `id` (singleton `1`) | — |

Settings persistence (`src/data/repositories/settingsRepository.ts`) uses `localStorage`:
- `batchcheck_language` (`'en' | 'hi' | 'mr'`)
- `batchcheck_auto_audio_match` (`'true' | 'false'`)
- `batchcheck_initial_demo_seeded` (`'true'`)

Active verification result state is cached across refreshes within the same tab via `sessionStorage` (`batchcheck_latest_result_session`).

---

## 5. On-Device 3-Pass OCR Pipeline

Implemented across `src/features/ocr/imagePreprocessor.ts`, `src/features/ocr/ocrService.ts`, and `src/features/ocr/ocrTextParser.ts`.

### Local Tesseract Assets
`OfflineOcrService` configures `createWorker()` exclusively with same-origin paths (no CDN fallback):
- `workerPath`: `${origin}/ocr/worker.min.js`
- `corePath`: `${origin}/ocr/core/tesseract-core-lstm.wasm.js`
- `langPath`: `${origin}/ocr/lang`
- `workerBlobURL`: `false`, `gzip`: `true`, `cacheMethod`: `'write'`
- Language spec: `'eng'` for English; `'eng+hin'` for Hindi; `'eng+mar'` for Marathi.

### Processing Passes
1. **Image Scaling:** `scaleCanvasForOcr()` scales images down if the largest dimension exceeds `1600px`.
2. **Pass 1 (Guide-Box Crop):** For live camera captures, `cropToGuideBox()` crops to the central `88% × 44%` region to remove desk/background clutter. For gallery image uploads, `skipCrop = true` keeps the full image. If both `batchDetected` and `medicineName` are extracted, recognition stops early.
3. **Pass 2 (Glare & Foil Enhancement):** `enhanceContrastForFoil()` applies ITU-R BT.709 grayscale luminance with `contrast = 1.45` and `brightness = -28` to sharpen dot-matrix ink on shiny aluminium blister foil. Results are merged with Pass 1 via `OcrTextParser.mergeParsed()`.
4. **Pass 3 (Full-Frame Fallback):** For camera captures where `batchDetected` or `medicineName` is still missing, Tesseract runs on the uncropped scaled frame and merges results.

### Rule-Based Field Extraction (`OcrTextParser`)
- **Batch Number:** Detects labels (`Batch No`, `B.No.`, `L.No.`, `Lot No`, `Bt. No`, `BN`) on the same line or the following line (skipping MFG/EXP lines). Rejects non-batch words (`MRP`, `RS`, `TAB`, `MFG`, etc.), dates, and strength tokens.
- **MFG / EXP Dates:** Extracts dates after manufacturing/expiry labels and normalizes them into `YYYY-MM`, formatted as `MM/YYYY` for display.
- **Manufacturer:** Looks for prefixes (`Mfd. by`, `Mfg. by`, `Manufactured by`, `Marketed by`) or lines containing pharma corporate keywords.
- **Medicine Name & Strength:** Scores remaining candidate lines using position, dosage form keywords (`TAB`, `CAP`, `SYRUP`, etc.), and strength patterns (`mg`, `mcg`, `g`, `ml`, `IU`, `%`, `L`).

---

## 6. Three-Tier Matching Engine

Implemented in `src/features/matching/matchingEngine.ts`, `src/features/matching/batchSimilarity.ts`, and `src/utils/textNormalizer.ts`.

### Normalization Rules (`TextNormalizer`)
- **Batch:** Uppercase, trimmed, strips whitespace and punctuation (`- _ . / : ; , # ' " ` ( ) [ ]`). Minimum validity: at least 2 alphanumeric characters.
- **OCR Confusable Batch:** Maps visually confusable characters to canonical digits (`O→0`, `I→1`, `S→5`, `B→8`). Used *only* to surface `NEAR MATCH` candidates—never `MATCH`.
- **Medicine Name:** Uppercase, strips punctuation; `coreMedicineTokens()` removes dosage words (`TAB`, `CAP`, `SYRUP`, `IP`, `BP`, `USP`, etc.) and numeric strength tokens.
- **Manufacturer:** Uppercase, strips corporate suffixes (`PVT`, `LTD`, `LIMITED`, `PRIVATE`, `INC`, `LLP`, `CO`, `CORP`, etc.).
- **Dates:** Converts `YYYY-MM-DD`, `YYYY-MM`, `DD/MM/YYYY`, `MM/YYYY`, `MM/YY`, `DD MMM YYYY`, `MMM YYYY`, and `YYYY MMM` to `YYYY-MM` (valid years: 1990–2100).

### Candidate Inclusion Thresholds
An alert record enters candidate evaluation if any of the following hold:
- Exact normalized batch match (`isExactBatch`)
- Exact confusable-normalized batch match (`isConfusableExact`)
- `maxLen >= 8`, Damerau-Levenshtein `editDistance <= 2`, and `batchSim >= 0.75`
- `maxLen >= 5` and `editDistance === 1`
- `maxLen` in `[3, 4]`, `editDistance === 1`, and (`nameSim >= 0.5` or `expMatches`)

### Field Comparison & Decision Rules

| Field | Condition | Status |
| --- | --- | --- |
| **Batch Number** | Normalized equality | `MATCHES` |
| **Batch Number** | Confusable-normalized equality (`0↔O`, `1↔I`, `5↔S`, `8↔B`) | `SIMILAR_OCR_CONFUSION` |
| **Batch Number** | Within edit-distance threshold | `SIMILAR_FUZZY` |
| **Medicine Name** | Empty input | `MISSING` |
| **Medicine Name** | Extracted strengths differ (e.g., `250MG` vs `500MG`) | `CONFLICTS` |
| **Medicine Name** | `nameSim >= 0.72` | `MATCHES` |
| **Medicine Name** | `0.45 <= nameSim < 0.72` | `UNCERTAIN` |
| **Medicine Name** | `nameSim < 0.45` | `CONFLICTS` |
| **Manufacturer** | Empty input | `MISSING` |
| **Manufacturer** | `makerSim >= 0.65` | `MATCHES` |
| **Manufacturer** | `makerSim < 0.65` | `CONFLICTS` |
| **Expiry Date** | Input or alert expiry empty | `MISSING` |
| **Expiry Date** | Cannot normalize to `YYYY-MM` | `UNCERTAIN` |
| **Expiry Date** | Normalized `YYYY-MM` equal | `MATCHES` |
| **Expiry Date** | Normalized `YYYY-MM` differ | `CONFLICTS` |

**Outcome rule:**
- **`MATCH`** requires **all** of:
  1. `isExactBatch === true`
  2. No `CONFLICTS` or `UNCERTAIN` statuses on name, manufacturer, or expiry
  3. Medicine name status is `MATCHES`
  4. At least 1 agreeing secondary field (`Manufacturer === MATCHES` or `Expiry Date === MATCHES`)
- **`NEAR MATCH`** is returned for any candidate that fails one or more `MATCH` criteria (including exact batch with missing details, conflicting details, OCR look-alikes, or edit-distance matches).
- **`NOT LISTED`** is returned when zero candidates pass inclusion thresholds.

**Candidate ranking & scoring:**
Candidates are sorted by: `MATCH` first → exact batch → confusable batch → lower edit distance → higher `overallScore` → lexicographical `recordId`.
`overallScore = batchSim * 0.6 + nameSim * 0.25 + (makerMatches ? 0.08 : 0) + (expMatches ? 0.07 : 0)`.
Up to 4 alternate candidates (`candidates.slice(1, 5)`) are returned alongside `primaryCandidate`.

---

## 7. Verification Workflow (End-to-End Sequence)

```mermaid
sequenceDiagram
    actor User
    participant Scan as ScannerPage
    participant OCR as OfflineOcrService
    participant Confirm as ConfirmationPage
    participant Verify as verifyMedicineOffline
    participant DB as BatchCheckDB (IndexedDB)
    participant Engine as MatchingEngine
    participant Result as ResultPage
    participant Audio as AudioAlertService

    User->>Scan: Capture frame or upload photo
    Scan->>OCR: recognizeMedicinePack(image, lang)
    OCR-->>Scan: ParsedOcrFields (name, strength, batch, MFG, EXP, maker, rawText)
    Scan->>Confirm: Navigate to /app/confirm/ocr with draft
    User->>Confirm: Review / correct extracted fields & submit
    Confirm->>Verify: verifyMedicineOffline(input, saveToHistory=true)
    Verify->>DB: ensureDatabaseSeeded() & load alerts + metadata
    DB-->>Verify: MedicineAlertEntity[] + versionName
    Verify->>Engine: verify(input, alerts, versionName, lastUpdated)
    Engine-->>Verify: VerificationResult (MATCH / NEAR_MATCH / NOT_LISTED)
    Verify->>DB: Append entry to scanHistory
    Verify-->>Confirm: CompletedResult
    Confirm->>Result: Navigate to /app/result
    opt Auto-audio enabled & MATCH
        Result->>Audio: playOutcomeAlert('MATCH', language)
    end
    opt User quarantines flagged item
        User->>Result: Add to Hold Log
        Result->>DB: Insert holdRecords row (status: ON_HOLD)
    end
```

---

## 8. Audio & Localization Architecture

- **UI Localization (`src/localization/strings.ts`):** Synchronous dictionary lookup supporting English (`en`), Hindi (`hi`), and Marathi (`mr`). Uses locally bundled `@fontsource/inter`, `@fontsource/jetbrains-mono`, and `@fontsource/noto-sans-devanagari` fonts so Devanagari text renders cleanly offline.
- **Audio Alerts (`src/services/audio/audioAlertService.ts`):**
  - Bundled English spoken WAV clips: `match_en.wav`, `near_match_en.wav`, `not_listed_en.wav`.
  - Bundled outcome chime tones: `tone_match.wav`, `tone_near_match.wav`, `tone_not_listed.wav`.
  - For English (`en`), the service plays the bundled WAV clip directly and falls back to Web Speech API only on playback error.
  - For Hindi (`hi`) and Marathi (`mr`), it searches for a matching browser/OS `SpeechSynthesisVoice` (`hi-IN`/`hi`, `mr-IN`/`mr`, preferring `localService === true`). If unavailable, it displays a fallback notice and plays the outcome chime followed by the bundled English WAV clip.
