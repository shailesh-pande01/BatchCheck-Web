import { BatchCheckDatabase, db as defaultDb } from '../database/batchCheckDb';
import { HoldRecordEntity, HoldStatus, VerificationOutcome } from '../models/domain';

export interface AddHoldInput {
  medicineName: string;
  batchNumber: string;
  manufacturer: string;
  expiryDate: string;
  verificationResult: VerificationOutcome;
  alertType: string;
  reasonForHolding: string;
  sourceReference: string;
  isDemoData: boolean;
  matchedAlertId: string | null;
}

export class HoldLogRepository {
  constructor(private readonly database: BatchCheckDatabase = defaultDb) {}

  async getAll(): Promise<HoldRecordEntity[]> {
    return this.database.holdRecords.orderBy('timestampMillis').reverse().toArray();
  }

  async getById(id: number): Promise<HoldRecordEntity | undefined> {
    return this.database.holdRecords.get(id);
  }

  async count(): Promise<number> {
    return this.database.holdRecords.count();
  }

  async addToHoldLog(input: AddHoldInput): Promise<number> {
    const now = Date.now();
    return this.database.holdRecords.add({
      medicineName: input.medicineName.trim() || 'Unnamed Medicine',
      batchNumber: input.batchNumber.trim(),
      manufacturer: input.manufacturer.trim() || 'Not specified',
      expiryDate: input.expiryDate.trim() || 'Not specified',
      verificationResult: input.verificationResult,
      alertType: input.alertType.trim() || 'UNCONFIRMED',
      timestampMillis: now,
      reasonForHolding: input.reasonForHolding.trim(),
      sourceReference: input.sourceReference.trim() || 'Not specified',
      status: 'ON_HOLD',
      statusUpdatedMillis: now,
      isDemoData: input.isDemoData,
      matchedAlertId: input.matchedAlertId,
    });
  }

  async updateStatus(id: number, status: HoldStatus): Promise<void> {
    await this.database.holdRecords.update(id, {
      status,
      statusUpdatedMillis: Date.now(),
    });
  }
}

export const holdLogRepository = new HoldLogRepository();
