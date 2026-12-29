import {
  AlertDatasetImport,
  AlertRecordImport,
  MedicineAlertEntity,
  parseAlertType,
  parseDataClassification,
} from '../models/domain';
import { parseIsoDateToMillis } from '../../utils/dateFormat';
import { TextNormalizer } from '../../utils/textNormalizer';

export const SUPPORTED_SCHEMA_VERSION = 1;

export type JsonParseResult =
  | { success: true; dataset: AlertDatasetImport }
  | { success: false; message: string };

function asSafeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asNonNegativeInt(value: unknown, fallback = 0): number | null {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    return null;
  }
  if (value < 0) return null;
  return value;
}

/**
 * Validates and parses alert database JSON files before opening any IndexedDB transaction.
 * Direct port of Android AlertJsonParser.kt with strict prototype-pollution/XSS-safe handling.
 */
export const AlertJsonParser = {
  parse(jsonString: string): JsonParseResult {
    const trimmed = jsonString.trim();
    if (!trimmed) {
      return { success: false, message: 'The selected file is empty.' };
    }

    let rootUnknown: unknown;
    try {
      rootUnknown = JSON.parse(trimmed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse file.';
      return { success: false, message: `Invalid JSON syntax: ${msg}` };
    }

    if (!rootUnknown || typeof rootUnknown !== 'object' || Array.isArray(rootUnknown)) {
      return { success: false, message: 'Root JSON value must be an object.' };
    }

    const root = rootUnknown as Record<string, unknown>;

    const schemaVersion = typeof root.schemaVersion === 'number' ? root.schemaVersion : -1;
    if (schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
      return {
        success: false,
        message: `Unsupported schemaVersion '${schemaVersion}'. Expected schemaVersion ${SUPPORTED_SCHEMA_VERSION}.`,
      };
    }

    const databaseVersionName = asSafeString(root.databaseVersionName);
    if (!databaseVersionName) {
      return { success: false, message: "Missing required field 'databaseVersionName'." };
    }

    const databaseVersionCode =
      typeof root.databaseVersionCode === 'number' && Number.isInteger(root.databaseVersionCode)
        ? root.databaseVersionCode
        : 0;
    if (databaseVersionCode <= 0) {
      return {
        success: false,
        message: "Field 'databaseVersionCode' must be a positive integer.",
      };
    }

    const lastUpdatedIso = asSafeString(root.lastUpdated);
    let lastUpdatedMillis: number;
    if (lastUpdatedIso) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lastUpdatedIso)) {
        return {
          success: false,
          message: "Field 'lastUpdated' must use YYYY-MM-DD format.",
        };
      }
      lastUpdatedMillis = parseIsoDateToMillis(lastUpdatedIso);
      if (Number.isNaN(lastUpdatedMillis)) {
        return {
          success: false,
          message: `Field 'lastUpdated' ('${lastUpdatedIso}') is not a valid calendar date.`,
        };
      }
    } else {
      lastUpdatedMillis = Date.now();
    }

    const sourceTitle = asSafeString(root.sourceTitle);
    if (!sourceTitle) {
      return { success: false, message: "Missing required field 'sourceTitle'." };
    }

    const sourceTypeRaw = (asSafeString(root.sourceType) || 'DEMO').toUpperCase();
    if (sourceTypeRaw !== 'DEMO' && sourceTypeRaw !== 'VERIFIED_OFFICIAL') {
      return {
        success: false,
        message: "Field 'sourceType' must be 'DEMO' or 'VERIFIED_OFFICIAL'.",
      };
    }

    const sourceType = parseDataClassification(sourceTypeRaw);
    const notes = asSafeString(root.notes);

    if (!Array.isArray(root.records)) {
      return { success: false, message: "Missing required array field 'records'." };
    }
    if (root.records.length === 0) {
      return {
        success: false,
        message: "The 'records' array must contain at least one alert record.",
      };
    }

    const parsedRecords: AlertRecordImport[] = [];
    for (let i = 0; i < root.records.length; i++) {
      const itemUnknown = root.records[i];
      if (!itemUnknown || typeof itemUnknown !== 'object' || Array.isArray(itemUnknown)) {
        return {
          success: false,
          message: `Record at index ${i} is not a valid JSON object.`,
        };
      }
      const obj = itemUnknown as Record<string, unknown>;

      const recordId = asSafeString(obj.recordId);
      if (!recordId) {
        return {
          success: false,
          message: `Record at index ${i} is missing required field 'recordId'.`,
        };
      }

      const medicineName = asSafeString(obj.medicineName);
      if (!medicineName) {
        return {
          success: false,
          message: `Record '${recordId}' is missing required field 'medicineName'.`,
        };
      }

      const rawBatch = asSafeString(obj.batchNumber);
      if (!TextNormalizer.isValidBatch(rawBatch)) {
        return {
          success: false,
          message: `Record '${recordId}' has an invalid or empty 'batchNumber'.`,
        };
      }

      const manufacturer = asSafeString(obj.manufacturer);
      if (!manufacturer) {
        return {
          success: false,
          message: `Record '${recordId}' is missing required field 'manufacturer'.`,
        };
      }

      const alertTypeRaw = asSafeString(obj.alertType).toUpperCase();
      if (alertTypeRaw !== 'NSQ' && alertTypeRaw !== 'SPURIOUS') {
        return {
          success: false,
          message: `Record '${recordId}' has invalid 'alertType' ('${alertTypeRaw}'). Use 'NSQ' or 'SPURIOUS'.`,
        };
      }

      const alertMonth = asSafeString(obj.alertMonth);
      if (!alertMonth) {
        return {
          success: false,
          message: `Record '${recordId}' is missing required field 'alertMonth'.`,
        };
      }

      const officialSourceTitle = asSafeString(obj.officialSourceTitle);
      if (!officialSourceTitle) {
        return {
          success: false,
          message: `Record '${recordId}' is missing required field 'officialSourceTitle'.`,
        };
      }

      const classRaw = (asSafeString(obj.dataClassification) || sourceTypeRaw).toUpperCase();
      if (classRaw !== 'DEMO' && classRaw !== 'VERIFIED_OFFICIAL') {
        return {
          success: false,
          message: `Record '${recordId}' has invalid 'dataClassification' ('${classRaw}').`,
        };
      }

      const sourcePage = asNonNegativeInt(obj.sourcePage, 0);
      const sourceRow = asNonNegativeInt(obj.sourceRow, 0);
      if (sourcePage === null || sourceRow === null) {
        return {
          success: false,
          message: `Record '${recordId}' cannot have negative or non-integer 'sourcePage' or 'sourceRow'.`,
        };
      }

      parsedRecords.push({
        recordId,
        medicineName,
        strength: asSafeString(obj.strength),
        batchNumber: rawBatch,
        manufacturer,
        manufacturingDate: asSafeString(obj.manufacturingDate),
        expiryDate: asSafeString(obj.expiryDate),
        alertMonth,
        alertType: parseAlertType(alertTypeRaw),
        officialSourceTitle,
        sourcePdfReference: asSafeString(obj.sourcePdfReference),
        sourcePage,
        sourceRow,
        dataClassification: parseDataClassification(classRaw),
        failureReason: asSafeString(obj.failureReason),
      });
    }

    return {
      success: true,
      dataset: {
        schemaVersion,
        databaseVersionName,
        databaseVersionCode,
        lastUpdatedIso,
        lastUpdatedMillis,
        sourceTitle,
        sourceType,
        notes,
        records: parsedRecords,
      },
    };
  },

  toEntity(record: AlertRecordImport): MedicineAlertEntity {
    const normalizedBatch = TextNormalizer.normalizeBatch(record.batchNumber);
    const confusableBatch = TextNormalizer.normalizeConfusableBatch(record.batchNumber);
    const combinedName = TextNormalizer.combineMedicineDisplay(record.medicineName, record.strength);
    const normalizedMedicineName = TextNormalizer.normalizeMedicineName(combinedName);
    const normalizedManufacturer = TextNormalizer.normalizeManufacturer(record.manufacturer);
    const normalizedMfg =
      TextNormalizer.normalizeDateToYearMonth(record.manufacturingDate) ||
      record.manufacturingDate.trim();
    const normalizedExp = TextNormalizer.normalizeDateToYearMonth(record.expiryDate);
    const duplicateKey = this.buildDuplicateKey(
      normalizedBatch,
      normalizedMedicineName,
      normalizedExp
    );

    return {
      recordId: record.recordId,
      medicineName: record.medicineName,
      strength: record.strength,
      batchNumber: normalizedBatch,
      normalizedBatch,
      confusableBatch,
      normalizedMedicineName,
      manufacturer: record.manufacturer,
      normalizedManufacturer,
      manufacturingDate: normalizedMfg,
      expiryDate: normalizedExp || record.expiryDate.trim(),
      normalizedExpiryDate: normalizedExp,
      alertMonth: record.alertMonth,
      alertType: record.alertType,
      officialSourceTitle: record.officialSourceTitle,
      sourcePdfReference: record.sourcePdfReference,
      sourcePage: record.sourcePage,
      sourceRow: record.sourceRow,
      dataClassification: record.dataClassification,
      failureReason: record.failureReason,
      duplicateKey,
    };
  },

  buildDuplicateKey(
    normalizedBatch: string,
    normalizedMedicineName: string,
    normalizedExpiryDate: string
  ): string {
    return `${normalizedBatch}|${normalizedMedicineName}|${normalizedExpiryDate}`;
  },
};
