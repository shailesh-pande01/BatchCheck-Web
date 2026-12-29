import { BatchCheckDatabase, db as defaultDb } from '../database/batchCheckDb';
import {
  AlertDatasetImport,
  DatabaseImportResult,
  DatabaseMetadataEntity,
  ImportMode,
  MedicineAlertEntity,
  METADATA_SINGLETON_ID,
  UpdateCheckResult,
} from '../models/domain';
import { TextNormalizer } from '../../utils/textNormalizer';
import { AlertJsonParser } from './alertJsonParser';

const MILLIS_PER_DAY = 24 * 60 * 60 * 1000;
const STALE_THRESHOLD_DAYS = 30;

export class AlertRepository {
  constructor(private readonly database: BatchCheckDatabase = defaultDb) {}

  async getAllAlerts(): Promise<MedicineAlertEntity[]> {
    const rows = await this.database.medicineAlerts.toArray();
    return rows.sort((a, b) => {
      if (a.alertType !== b.alertType) return a.alertType.localeCompare(b.alertType);
      if (a.medicineName !== b.medicineName) return a.medicineName.localeCompare(b.medicineName);
      return a.batchNumber.localeCompare(b.batchNumber);
    });
  }

  async searchAlerts(query: string): Promise<MedicineAlertEntity[]> {
    const all = await this.getAllAlerts();
    const trimmed = query.trim();
    if (!trimmed) return all;
    const qLower = trimmed.toLowerCase();
    const qBatchNorm = TextNormalizer.normalizeBatch(trimmed).toLowerCase();

    return all.filter((alert) => {
      return (
        alert.medicineName.toLowerCase().includes(qLower) ||
        alert.strength.toLowerCase().includes(qLower) ||
        alert.batchNumber.toLowerCase().includes(qLower) ||
        (qBatchNorm.length > 0 && alert.normalizedBatch.toLowerCase().includes(qBatchNorm)) ||
        alert.manufacturer.toLowerCase().includes(qLower) ||
        alert.alertType.toLowerCase().includes(qLower) ||
        alert.recordId.toLowerCase().includes(qLower)
      );
    });
  }

  async getAlertById(recordId: string): Promise<MedicineAlertEntity | undefined> {
    return this.database.medicineAlerts.get(recordId);
  }

  async getAlertCount(): Promise<number> {
    return this.database.medicineAlerts.count();
  }

  async getMetadata(): Promise<DatabaseMetadataEntity | undefined> {
    return this.database.databaseMetadata.get(METADATA_SINGLETON_ID);
  }

  async importFromJsonString(
    jsonString: string,
    mode: ImportMode = 'MERGE'
  ): Promise<DatabaseImportResult> {
    const parsed = AlertJsonParser.parse(jsonString);
    if (!parsed.success) {
      return { success: false, errorMessage: parsed.message };
    }
    return this.applyDatasetTransactionally(parsed.dataset, mode);
  }

  async reloadBundledDemoDataset(): Promise<DatabaseImportResult> {
    try {
      const response = await fetch('/demo_alerts.json', { cache: 'no-store' });
      if (!response.ok) {
        return {
          success: false,
          errorMessage: `Could not load bundled demo dataset (HTTP ${response.status}).`,
        };
      }
      const json = await response.text();
      return this.importFromJsonString(json, 'REPLACE_ALL');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return {
        success: false,
        errorMessage: `Could not load bundled demo dataset: ${msg}`,
      };
    }
  }

  async runUpdateCheck(): Promise<UpdateCheckResult> {
    const metadata = await this.getMetadata();
    const lastUpdatedMillis = metadata?.lastUpdatedMillis ?? 0;
    const now = Date.now();
    const elapsedMillis = Math.max(0, now - lastUpdatedMillis);
    const days = Math.floor(elapsedMillis / MILLIS_PER_DAY);
    const isStale = lastUpdatedMillis <= 0 || days >= STALE_THRESHOLD_DAYS;

    const summaryMessage = isStale
      ? `No live CDSCO update server is connected in this demo build. The stored database is ${days} day(s) old — please import a newer validated JSON file when available.`
      : `Offline demo mode: no live government update feed is configured yet. Your local database (updated ${days} day(s) ago) is ready for offline batch checks. Use 'Import Alert Database' to load a validated JSON update file.`;

    if (metadata) {
      await this.database.databaseMetadata.update(METADATA_SINGLETON_ID, {
        lastUpdateCheckMillis: now,
        updateRecommended: isStale,
      });
    }

    return {
      isRemoteFeedConfigured: false,
      updateAvailable: false,
      isDatabaseStale: isStale,
      daysSinceLastUpdate: days,
      summaryMessage,
    };
  }

  async applyDatasetTransactionally(
    dataset: AlertDatasetImport,
    mode: ImportMode = 'MERGE'
  ): Promise<DatabaseImportResult> {
    try {
      let insertedCount = 0;
      let updatedCount = 0;
      let skippedDuplicates = 0;

      // Deduplicate incoming records by duplicateKey before writing
      const seenKeys = new Set<string>();
      const uniqueIncoming: MedicineAlertEntity[] = [];
      for (const record of dataset.records) {
        const entity = AlertJsonParser.toEntity(record);
        if (!seenKeys.has(entity.duplicateKey)) {
          seenKeys.add(entity.duplicateKey);
          uniqueIncoming.push(entity);
        } else {
          skippedDuplicates++;
        }
      }

      await this.database.transaction(
        'rw',
        this.database.medicineAlerts,
        this.database.databaseMetadata,
        async () => {
          if (mode === 'REPLACE_ALL') {
            await this.database.medicineAlerts.clear();
            await this.database.medicineAlerts.bulkPut(uniqueIncoming);
            insertedCount = uniqueIncoming.length;
          } else {
            const toWrite: MedicineAlertEntity[] = [];
            for (const entity of uniqueIncoming) {
              const existingByKey = await this.database.medicineAlerts
                .where('duplicateKey')
                .equals(entity.duplicateKey)
                .first();
              const existingById = await this.database.medicineAlerts.get(entity.recordId);

              if (existingByKey && existingByKey.recordId !== entity.recordId) {
                skippedDuplicates++;
              } else if (existingById || existingByKey) {
                toWrite.push(entity);
                updatedCount++;
              } else {
                toWrite.push(entity);
                insertedCount++;
              }
            }
            if (toWrite.length > 0) {
              await this.database.medicineAlerts.bulkPut(toWrite);
            }
          }

          const totalCount = await this.database.medicineAlerts.count();
          await this.database.databaseMetadata.put({
            id: METADATA_SINGLETON_ID,
            versionName: dataset.databaseVersionName,
            versionCode: dataset.databaseVersionCode,
            lastUpdatedMillis: dataset.lastUpdatedMillis,
            sourceTitle: dataset.sourceTitle,
            sourceType: dataset.sourceType,
            recordCount: totalCount,
            notes: dataset.notes,
            lastUpdateCheckMillis: Date.now(),
            updateRecommended: false,
          });
        }
      );

      return {
        success: true,
        versionName: dataset.databaseVersionName,
        insertedCount,
        updatedCount,
        skippedDuplicates,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected storage error';
      return {
        success: false,
        errorMessage: `Database update rolled back: ${msg}`,
      };
    }
  }
}

export const alertRepository = new AlertRepository();
