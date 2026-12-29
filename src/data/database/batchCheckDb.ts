import Dexie, { type Table } from 'dexie';
import {
  DatabaseMetadataEntity,
  HoldRecordEntity,
  MedicineAlertEntity,
  ScanHistoryEntity,
} from '../models/domain';

export const DB_NAME = 'BatchCheckDB';

export class BatchCheckDatabase extends Dexie {
  medicineAlerts!: Table<MedicineAlertEntity, string>;
  holdRecords!: Table<HoldRecordEntity, number>;
  scanHistory!: Table<ScanHistoryEntity, number>;
  databaseMetadata!: Table<DatabaseMetadataEntity, number>;

  constructor(name = DB_NAME) {
    super(name);

    this.version(1).stores({
      medicineAlerts:
        'recordId, &duplicateKey, normalizedBatch, confusableBatch, normalizedMedicineName, alertType, dataClassification',
      holdRecords: '++id, timestampMillis, status, verificationResult, matchedAlertId',
      scanHistory: '++id, timestampMillis, verificationResult, inputSource',
      databaseMetadata: 'id',
    });
  }
}

export const db = new BatchCheckDatabase();
