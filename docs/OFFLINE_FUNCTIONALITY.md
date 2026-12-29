# Offline Functionality & PWA Caching

BatchCheck is built as an installable **Progressive Web App (PWA)** using `vite-plugin-pwa` v2.0.0 and Workbox (`generateSW` mode). Core batch checking, database browsing, Hold Log, Scan History, English OCR, and English audio warnings work completely offline after the initial online visit caches assets.

---

## 1. Prerequisite for Offline Use

> **First visit must happen online.**  
> Your browser must load the production build (HTTPS deployment or `npm run preview` on `localhost`) at least once while connected so the Service Worker can download and precache the app shell, fonts, audio clips, demo dataset, and core English OCR engine.

Wait for the toast notification:
> **"Core app & OCR engine cached — ready for offline use."**

Note: Service Worker registration is **disabled in dev mode** (`devOptions.enabled: false` in `vite.config.ts`). Always test offline behavior using `npm run build && npm run preview` or a deployed HTTPS build.

---

## 2. What Gets Cached (Verified Production Build)

In the latest verified production build (`npm run build`), Workbox generated `dist/sw.js` with **82 precached entries (9,480.47 KiB / ~9.26 MiB)** and `maximumFileSizeToCacheInBytes: 12 MB`.

### Precached on Initial Install
- App shell HTML, JavaScript, CSS (`index.html`, `dist/assets/*`, `manifest.webmanifest`)
- Locally bundled webfonts (`@fontsource/inter`, `@fontsource/jetbrains-mono`, `@fontsource/noto-sans-devanagari`)
- App icons (`public/icons/*`, `favicon.svg`)
- Synthetic demonstration dataset (`public/demo_alerts.json`, 6.6 KB)
- Offline audio files (`public/audio/*.wav`, ~1.0 MB total):
  - `match_en.wav` (301.0 KB), `near_match_en.wav` (383.3 KB), `not_listed_en.wav` (280.1 KB)
  - `tone_match.wav` (27.6 KB), `tone_near_match.wav` (19.0 KB), `tone_not_listed.wav` (7.8 KB)
- Core English OCR bundle (`public/ocr/`):
  - `worker.min.js` (108.7 KB)
  - `core/tesseract-core-lstm.wasm.js` (3,805.2 KB)
  - `lang/eng.traineddata.gz` (2,883.7 KB)

### Runtime-Cached on First Use (`CacheFirst`)
To keep the initial install lean, regional OCR models are **excluded from precache** and cached locally on first selection:

| Asset | Size | Cache Name | Strategy | Expiry |
| --- | --- | --- | --- | --- |
| `/ocr/lang/hin.traineddata.gz` | 1,357.1 KB | `batchcheck-ocr-lang-v1` | `CacheFirst` | Max 6 entries, 180 days |
| `/ocr/lang/mar.traineddata.gz` | 1,920.1 KB | `batchcheck-ocr-lang-v1` | `CacheFirst` | Max 6 entries, 180 days |
| `/audio/*.wav` | ~1,018.8 KB | `batchcheck-audio-v1` | `CacheFirst` | Also precached on install |

> **Important:** If you need Hindi (`eng+hin`) or Marathi (`eng+mar`) OCR while offline, select `HI` or `MR` in the Scanner once while online so the corresponding `.traineddata.gz` file is saved in Cache Storage.

---

## 3. Navigation Fallback & Service Worker Lifecycle

- **SPA Navigation Fallback:** `navigateFallback: '/index.html'` serves the cached app shell for client-side routes like `/app/scan` or `/app/history` while offline.
- **Denylist:** `/api/`, `/ocr/`, and `/audio/` are excluded from navigation fallback (`navigateFallbackDenylist`).
- **Update Strategy:** `registerType: 'prompt'` with `cleanupOutdatedCaches: true`. When a new deployment is available, `PwaUpdatePrompt` shows a non-destructive **"App update ready"** banner with an **Update** button. Updating the app shell **never** clears IndexedDB records (alerts, hold log, or scan history).

---

## 4. Local Data Persistence

- **IndexedDB (`BatchCheckDB` via Dexie.js):**
  - Stores `medicineAlerts`, `holdRecords`, `scanHistory`, and `databaseMetadata`.
  - Seeded once on first launch from `/demo_alerts.json` (`batchcheck_initial_demo_seeded` flag prevents overwriting custom imported datasets on later launches).
- **`localStorage`:** Stores UI language (`en` / `hi` / `mr`), auto-audio preference, and initial-seed flag.
- **`sessionStorage`:** Preserves the latest verification result for the current browser tab.

---

## 5. Offline Verification Checklist

1. Build and serve the production bundle:
   ```bash
   npm run build
   npm run preview
   ```
2. Open `http://localhost:4173` while online.
3. Wait for **"Core app & OCR engine cached — ready for offline use."**
4. Optional: inspect DevTools → **Application** → **Service Workers** and **Cache Storage** to confirm `sw.js` is active.
5. Disconnect from the network (or toggle **Offline** in DevTools → Network).
6. Reload `/app` and verify:
   - Dashboard loads with alert counts.
   - All 5 Demo Scenarios run and save to Scan History.
   - Manual Batch Search and Alert Database browsing work.
   - Adding a `MATCH` / `NEAR MATCH` item to Hold Log and changing its status persist.
   - Switching languages (`EN` / `HI` / `MR`) renders Devanagari fonts properly.
   - English audio alerts play via bundled `.wav` clips.
   - Image upload / OCR runs offline in English (and in Hindi/Marathi if previously cached online).
7. Close and reopen the tab offline to confirm IndexedDB data persists.

---

## 6. Storage & Browser Caveats

- **Storage eviction:** Browsers may evict IndexedDB or Cache Storage under extreme disk pressure, especially in private/incognito sessions or un-installed tabs on Safari/iOS. Installing BatchCheck as a PWA improves storage durability.
- **Private/Incognito windows:** Service Workers and persistent IndexedDB may be disabled or cleared immediately when the window closes.
- **Installing on mobile:**
  - **Android Chrome / Edge:** Use the in-app **Install BatchCheck** button (triggered via `beforeinstallprompt`) or the browser menu.
  - **iOS / iPadOS Safari:** Tap **Share → Add to Home Screen** (Safari does not fire `beforeinstallprompt`).
