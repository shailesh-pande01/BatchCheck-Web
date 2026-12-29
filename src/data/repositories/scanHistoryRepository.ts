import { BatchCheckDatabase, db as defaultDb } from '../database/batchCheckDb';
import { ScanHistoryEntity, VerificationOutcome } from '../models/domain';

export class ScanHistoryRepository {
  constructor(private readonly database: BatchCheckDatabase = defaultDb) {}

  async getAll(): Promise<ScanHistoryEntity[]> {
    return this.database.scanHistory.orderBy('timestampMillis').reverse().toArray();
  }

  async getByOutcome(outcome: VerificationOutcome | null): Promise<ScanHistoryEntity[]> {
    if (!outcome) return this.getAll();
    const list = await this.database.scanHistory
      .where('verificationResult')
      .equals(outcome)
      .toArray();
    return list.sort((a, b) => b.timestampMillis - a.timestampMillis);
  }

  async getById(id: number): Promise<ScanHistoryEntity | undefined> {
    return this.database.scanHistory.get(id);
  }

  async countAll(): Promise<number> {
    return this.database.scanHistory.count();
  }

  async countFlagged(): Promise<number> {
    return this.database.scanHistory
      .where('verificationResult')
      .anyOf(['MATCH', 'NEAR_MATCH'])
      .count();
  }

  async recordScan(entry: Omit<ScanHistoryEntity, 'id'>): Promise<number> {
    return this.database.scanHistory.add(entry);
  }

  async clearAll(): Promise<void> {
    await this.database.scanHistory.clear();
  }
}

export const scanHistoryRepository = new ScanHistoryRepository();
