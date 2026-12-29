# BatchCheck JSON Database Format

This document specifies the exact JSON schema validated by `src/data/repositories/alertJsonParser.ts` and persisted by `src/data/repositories/alertRepository.ts`.

---

## 1. Supported Schema Version

- **Current `schemaVersion`:** `1` (`SUPPORTED_SCHEMA_VERSION = 1`).
- Files with any other `schemaVersion` are rejected before IndexedDB is touched.

---

## 2. Top-Level Object Schema

| Field | Type | Required | Validation / Notes |
| --- | --- | --- | --- |
| `schemaVersion` | `number` | **Yes** | Must strictly equal `1` |
| `databaseVersionName` | `string` | **Yes** | Non-empty trimmed string (e.g., `"DEMO-2026.12-v1"`) |
| `databaseVersionCode` | `number` | **Yes** | Positive integer (`> 0`) |
| `lastUpdated` | `string` | Optional | Must use `YYYY-MM-DD` format and be a valid calendar date (e.g., rejects `2026-02-31`). Defaults to current timestamp if omitted or empty |
| `sourceTitle` | `string` | **Yes** | Non-empty trimmed string identifying the dataset source |
| `sourceType` | `string` | Optional | `"DEMO"` or `"VERIFIED_OFFICIAL"`. Defaults to `"DEMO"` if omitted |
| `notes` | `string` | Optional | Free-text dataset description |
| `records` | `array` | **Yes** | Non-empty array of alert record objects (`records.length >= 1`) |

---

## 3. Alert Record Object Schema (`records[]`)

| Field | Type | Required | Validation / Notes |
| --- | --- | --- | --- |
| `recordId` | `string` | **Yes** | Non-empty unique identifier (primary key in IndexedDB) |
| `medicineName` | `string` | **Yes** | Non-empty medicine name (e.g., `"SAMPLE TAB"`) |
| `strength` | `string` | Optional | Strength string (e.g., `"500 mg"`). Combined with `medicineName` for display & matching |
| `batchNumber` | `string` | **Yes** | Must pass `TextNormalizer.isValidBatch()` (≥ 2 alphanumeric characters after stripping whitespace/punctuation) |
| `manufacturer` | `string` | **Yes** | Non-empty manufacturer name |
| `manufacturingDate` | `string` | Optional | Normalized to `YYYY-MM` when recognized (e.g., `"2025-08"`, `"08/2025"`, `"AUG 2025"`); otherwise kept trimmed |
| `expiryDate` | `string` | Optional | Normalized to `YYYY-MM` when recognized; otherwise kept trimmed |
| `alertMonth` | `string` | **Yes** | Non-empty label (e.g., `"DEMO DATA"` or `"December 2026"`) |
| `alertType` | `string` | **Yes** | Must be `"NSQ"` (Not of Standard Quality) or `"SPURIOUS"` (case-insensitive) |
| `officialSourceTitle` | `string` | **Yes** | Non-empty source title for traceability |
| `sourcePdfReference` | `string` | Optional | Source filename/reference (e.g., `"SYNTHETIC_DEMO_ONLY_v1.pdf"`) |
| `sourcePage` | `number` | Optional | Non-negative integer (`>= 0`). Defaults to `0` |
| `sourceRow` | `number` | Optional | Non-negative integer (`>= 0`). Defaults to `0` |
| `dataClassification` | `string` | Optional | `"DEMO"` or `"VERIFIED_OFFICIAL"`. Defaults to top-level `sourceType` if omitted |
| `failureReason` | `string` | Optional | Description of quality failure or simulated test issue |

---

## 4. Derived Fields & Normalization on Import

When `AlertJsonParser.toEntity()` converts an imported record into a `MedicineAlertEntity`, it computes these fields automatically:

- `batchNumber` & `normalizedBatch`: Uppercase, trimmed, stripped of spaces and separators (`- _ . / : ; , # ' " \` ( ) [ ]`).
- `confusableBatch`: `normalizedBatch` with OCR look-alikes mapped (`O→0`, `I→1`, `S→5`, `B→8`).
- `normalizedMedicineName`: Uppercase alphanumeric normalized name of `medicineName + strength`.
- `normalizedManufacturer`: Uppercase name with corporate suffixes removed (`PVT`, `LTD`, `LIMITED`, etc.).
- `normalizedExpiryDate`: `YYYY-MM` form (or `""` if unparseable).
- `duplicateKey` (unique IndexedDB index):
  ```text
  ${normalizedBatch}|${normalizedMedicineName}|${normalizedExpiryDate}
  ```

---

## 5. Duplicate Handling & Transaction Modes

All imports run in an atomic read-write Dexie transaction over `medicineAlerts` and `databaseMetadata` (`src/data/repositories/alertRepository.ts`). Any error rolls back the entire transaction and leaves previous records intact.

### Intra-File Deduplication
Before opening the transaction, incoming records are deduplicated by `duplicateKey`. Subsequent records in the same file sharing a normalized `duplicateKey` are skipped and counted in `skippedDuplicates`.

### Import Modes
- **`MERGE` (Default / Recommended):**
  - If another record already exists with the same `duplicateKey` and a *different* `recordId`, the incoming record is skipped (`skippedDuplicates++`).
  - If a record exists with the same `recordId` or same `duplicateKey`+`recordId`, it is updated (`updatedCount++`).
  - Otherwise it is inserted (`insertedCount++`).
- **`REPLACE_ALL`:**
  - Clears `medicineAlerts` and bulk-puts the deduplicated incoming records (`insertedCount = uniqueIncoming.length`).
  - `holdRecords` and `scanHistory` are **never** modified.

Both modes update the singleton `databaseMetadata` record (`id = 1`) with the imported version name, version code, last-updated timestamp, source title, source type, notes, and resulting total record count.

---

## 6. Example JSON (Copied from Bundled `public/demo_alerts.json`)

The bundled synthetic file contains 10 records (`DEMO-001` through `DEMO-010`). Below is the exact structure with two representative entries:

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
    },
    {
      "recordId": "DEMO-002",
      "medicineName": "DEMOXYCLIN CAPSULE",
      "strength": "250 mg",
      "batchNumber": "SYNSP9021",
      "manufacturer": "Synthetic Health Labs",
      "manufacturingDate": "2025-03",
      "expiryDate": "2027-02",
      "alertMonth": "DEMO DATA",
      "alertType": "SPURIOUS",
      "officialSourceTitle": "DEMO ALERT – SYNTHETIC DATA ONLY",
      "sourcePdfReference": "SYNTHETIC_DEMO_ONLY_v1.pdf",
      "sourcePage": 1,
      "sourceRow": 2,
      "dataClassification": "DEMO",
      "failureReason": "Synthetic demo entry: simulated spurious labelling alert (not an official alert)."
    }
  ]
}
```

> **Note:** Records in `public/demo_alerts.json` are synthetic test data only. Do not confuse them with official regulatory publications.
