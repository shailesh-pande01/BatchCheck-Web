# BatchCheck User Guide

Step-by-step instructions for using **BatchCheck – Offline Medicine Batch Alert Checker** in a desktop or mobile browser.

> **Important:** BatchCheck is a decision-support tool checking only the alert records stored locally on your device. **`NOT LISTED` does NOT mean `SAFE`.**

---

## 1. Opening the Dashboard

1. Open the app URL in your browser. You will land on the public overview page (`/`).
2. Click **Open App** (or navigate directly to `/app`) to enter the Dashboard.
3. On first launch, BatchCheck automatically seeds **10 synthetic demonstration records** (`DEMO-2026.12-v1`) into your browser's local IndexedDB database.
4. The Dashboard displays live counters:
   - Stored Alert Records
   - Total Scanned Checks
   - Flagged Matches (`MATCH` + `NEAR MATCH`)
   - Hold / Quarantine Log Items

On desktop, use the left navigation sidebar. On mobile, use the bottom navigation bar.

---

## 2. Scanning a Medicine Package

1. Open **Scan Medicine** (`/app/scan`).
2. Select the OCR language at the top if needed:
   - **EN** — English (precached for immediate offline use)
   - **HI** — Hindi + English (requires one-time online download/caching)
   - **MR** — Marathi + English (requires one-time online download/caching)
3. Align the printed batch number, medicine name, MFG/EXP dates, and manufacturer inside the guide frame.
4. Ensure good lighting and avoid glare on shiny aluminium blister foil. On supported mobile browsers (e.g., Android Chrome), tap the **Torch** icon if available. Use **Flip Camera** to switch between rear and front cameras.
5. Tap the **Capture / Scan** button to run on-device 3-pass OCR.
6. **No camera or poor live access?**
   - Tap **Upload Photo** to run OCR on an existing image from your device.
   - Or tap **Manual Entry** to type the batch number directly.

---

## 3. Reviewing and Correcting OCR Details

After scanning, you are taken to the **Confirm & Edit Details** screen (`/app/confirm/ocr`).

1. Always double-check the extracted text against the physical strip or carton — dot-matrix ink on curved foil can cause misreads like `0↔O`, `1↔I`, `5↔S`, or `8↔B`.
2. Edit any of the fields:
   - **Batch Number** (required; minimum 2 letters/digits)
   - **Medicine Name**
   - **Strength** (e.g., `500 mg`)
   - **Manufacturer**
   - **MFG Date** (e.g., `08/2025`)
   - **EXP Date** (e.g., `08/2027`)
3. Optionally expand **Raw OCR Text** to inspect everything Tesseract detected.
4. Tap **Verify Batch**.

---

## 4. Understanding Verification Results

The Result screen (`/app/result`) displays one of three outcomes along with a field-by-field comparison table:

| Result | Color | Meaning | Recommended Action |
| --- | --- | --- | --- |
| **MATCH** | Red | Exact normalized batch match with agreeing medicine name and at least one agreeing secondary detail (manufacturer or expiry), with no conflicts | Do not dispense; quarantine/hold the stock, verify the source document, and follow reporting procedure |
| **NEAR MATCH** | Amber | Similar batch (OCR look-alike `0↔O`/`1↔I`/`5↔S`/`8↔B` or small edit distance), exact batch with conflicting/uncertain details, or exact batch with insufficient identifying details | Hold and manually inspect the pack against the alert record before making any decision |
| **NOT LISTED** | Slate-Blue | No matching or closely similar batch exists in the currently stored local database | Continue standard inspection checks. **This is NOT a safety guarantee.** |

From the Result screen you can also:
- Tap **Play Audio Alert** to hear the spoken warning / alert tone.
- Inspect the matched alert's source PDF reference, page, row, and failure reason.
- Add a `MATCH` or `NEAR MATCH` item directly to the **Hold / Quarantine Log**.

---

## 5. Manual Batch Search

Use **Manual Search** (`/app/manual`) when a batch print is scratched, curved, or unreadable by OCR:

1. Enter at least the **Batch Number**.
2. Add **Medicine Name**, **Strength**, **Manufacturer**, and **Expiry Date** whenever available — providing secondary details allows the engine to distinguish a confirmed `MATCH` from a `NEAR MATCH` with insufficient details.
3. Tap **Verify Batch**.

---

## 6. Browsing the Alert Database

1. Open **Alert Database** (`/app/database`).
2. Search by medicine name, strength, batch number (normalized or raw), manufacturer, alert type, or record ID.
3. Filter by:
   - Alert Type: `ALL`, `NSQ`, `SPURIOUS`
   - Classification: `ALL`, `DEMO`, `VERIFIED_OFFICIAL`
4. Tap any row to view its **Alert Record Details** (`/app/database/:recordId`), including source PDF title, page number, row number, and reported failure reason.

Results are paginated at 15 records per page.

---

## 7. Managing the Hold / Quarantine Log

1. When a verification returns `MATCH` or `NEAR MATCH`, tap **Add to Hold Log** on the Result screen.
2. Confirm or edit the **Reason for Holding** and save.
3. Open **Hold Log** (`/app/hold-log`) to view all quarantined items (newest first).
4. Tap an item to open its detail view (`/app/hold-log/:holdId`) and transition its status (each change requires confirmation):
   - `ON_HOLD` (initial status)
   - `REPORTED`
   - `RELEASED_AFTER_VERIFICATION`

Clearing Scan History or replacing the Alert Database **never** deletes your Hold Log entries.

---

## 8. Reviewing Scan History

1. Open **Scan History** (`/app/history`).
2. Filter past checks using the chips: **All**, **MATCH**, **NEAR MATCH**, or **NOT LISTED**.
3. Tap any entry to open its detail modal showing the input source (`CAMERA_OCR`, `MANUAL`, or `DEMO`), database version used, matched alert ID, and reason summary.
4. Tap **Clear History** (also available in Settings) to remove all history entries after confirmation. Hold Log and Alert Database records stay untouched.

---

## 9. Changing Language and Audio Alerts

1. Open **Settings** (`/app/settings`).
2. Under **Language**, choose **English**, **हिन्दी (Hindi)**, or **मराठी (Marathi)**. The UI switches immediately and persists in `localStorage`.
3. Under **Audio Alerts**:
   - Toggle **Auto-play audio alert on MATCH** (plays automatically only for `MATCH` outcomes).
   - Tap **Test Audio Alert** to verify playback on your device.
   - If your browser lacks a Hindi or Marathi speech synthesis voice, BatchCheck notifies you and plays the outcome alert tone followed by the bundled English offline clip.

---

## 10. Importing an Alert Database JSON File

1. Open **Database Management** (`/app/db-management`).
2. Click **Download Example JSON** if you want a valid `schemaVersion: 1` starter template (`batchcheck-example-alerts.json`).
3. Click **Import Alert Database (JSON)** and select your `.json` file.
4. Choose an import mode in the confirmation modal:
   - **Merge (Recommended):** Keeps existing alerts, updates records with matching `recordId`, and skips normalized duplicates.
   - **Replace All Records:** Replaces the alert table with the imported records (Hold Log and Scan History stay intact).
5. Click **Validate & Import**. Invalid JSON or schema mismatches are rejected **before** any database transaction runs, leaving existing data unchanged.
6. Use **Check for Updates** to check database staleness (≥ 30 days triggers a staleness notice). Note that this build has **no remote server feed**.
7. Use **Restore Bundled Demo Dataset** to reload the 10 synthetic demonstration records at any time.

---

## 11. Using Demo Scenarios

On the **Dashboard** (`/app`), tap any of the 5 synthetic scenarios to execute the real IndexedDB database and `MatchingEngine`:

| # | Scenario | Input Medicine & Batch | Expected Outcome |
| --- | --- | --- | --- |
| 1 | Exact Match | `SAMPLE TAB 500 mg` • `DEMO1234` | `MATCH` |
| 2 | Second Exact Match | `DEMOXYCLIN CAPSULE 250 mg` • `SYNSP9021` (Spurious) | `MATCH` |
| 3 | Near Match (OCR 0/O) | `SAMPLE TAB 500 mg` • `DEM01234` | `NEAR MATCH` |
| 4 | Conflicting Medicine Details | `SYNTHOCIN SYRUP 100 ml` • `DEMO1234` | `NEAR MATCH` |
| 5 | Not Listed | `TESTMOL TABLET 650 mg` • `UNLST4455` | `NOT LISTED` |

All demo scenarios are clearly labeled as **synthetic demonstration records** and are not official government alerts.
