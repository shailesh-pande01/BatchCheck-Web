# Deployment Guide (Vercel)

BatchCheck is a static Single-Page Application (SPA) with a Workbox Service Worker and locally hosted WASM/OCR assets. It requires **zero backend infrastructure** or runtime environment variables.

---

## 1. Vercel Project Configuration

The repository includes a ready-to-use [`vercel.json`](../vercel.json). When importing the repository into Vercel:

| Setting | Value |
| --- | --- |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` (`tsc --noEmit && vite build`) |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |
| **Environment Variables** | None required |

### Deploy via Vercel CLI
```bash
npx vercel
# For production deployment:
npx vercel --prod
```

---

## 2. How `vercel.json` Works

### SPA Routing Rewrite
Rewrites client-side routes (such as `/app`, `/app/scan`, `/app/database/DEMO-001`) to `/index.html`, while serving static files and PWA assets directly:

```json
{
  "source": "/((?!assets/|icons/|ocr/|audio/|demo_alerts\\.json|sw\\.js|workbox-.*\\.js|manifest\\.webmanifest|favicon\\.svg|robots\\.txt).*)",
  "destination": "/index.html"
}
```

### Cache-Control & Security Headers

| Path | Header | Purpose |
| --- | --- | --- |
| `/sw.js` | `Cache-Control: no-cache, no-store, must-revalidate` | Ensures browsers always check for Service Worker updates |
| `/sw.js` | `Service-Worker-Allowed: /` | Grants root scope to the Service Worker |
| `/ocr/(.*)` | `Cache-Control: public, max-age=31536000, immutable` | Long-term immutable caching for Tesseract worker, WASM core, and language models |
| `/(.*)` | `X-Content-Type-Options: nosniff` | Prevents MIME-type sniffing |
| `/(.*)` | `X-Frame-Options: DENY` | Blocks clickjacking inside iframes |
| `/(.*)` | `Referrer-Policy: no-referrer` | Avoids leaking route/referrer metadata |
| `/(.*)` | `Permissions-Policy: camera=(self), microphone=(), geolocation=()` | Allows camera access only for the app's own origin; disables microphone & geolocation |

---

## 3. HTTPS Requirement for Camera Access

Browsers enforce secure contexts for `navigator.mediaDevices.getUserMedia()`. Live camera scanning works only on:
- **HTTPS** origins (automatically provided by Vercel deployments), or
- **`http://localhost` / `http://127.0.0.1`** during local development.

If accessed over plain HTTP on a LAN IP address, the scanner automatically disables live capture and falls back to **Image Upload** and **Manual Entry**.

---

## 4. PWA & Service Worker Update Considerations

- Because `registerType` is set to `'prompt'`, deploying a new version does **not** force-reload active user tabs. Users see a non-destructive **"App update ready"** banner with an **Update** button.
- Outdated precache assets are removed automatically (`cleanupOutdatedCaches: true`), while **IndexedDB data** (`medicineAlerts`, `holdRecords`, `scanHistory`, `databaseMetadata`) stays preserved.
- **Updating OCR files:** Because `/ocr/(.*)` is served with `immutable` caching (`max-age=31536000`), if you ever upgrade Tesseract.js WASM or `.traineddata.gz` files in place, rename the file or append a versioned path so clients fetch the updated binary.
- **First-load size:** Initial precache is ~9.26 MiB (82 entries, including the core English OCR engine and WASM binary). Initial load over slow mobile networks takes a few seconds before the offline-ready notification appears.

---

## 5. Post-Deployment Verification Checklist

1. Confirm `/` loads cleanly and navigating directly to `/app/scan` or `/app/database` (hard refresh) returns HTTP `200` (no `404`).
2. Verify `/manifest.webmanifest` and `/sw.js` load with expected headers (`no-cache` on `/sw.js`).
3. Confirm the **"Core app & OCR engine cached — ready for offline use."** toast appears after first visit.
4. Test camera permission prompt on an HTTPS mobile browser (Android Chrome or iOS Safari).
5. Verify offline reload of `/app`, a Demo Scenario, and Manual Batch Search after enabling airplane mode.
6. Confirm no sensitive data, `.env` files, or secrets are deployed (`.gitignore` excludes `.env`, `.env.*`, `*.local`, and `.vercel`).
