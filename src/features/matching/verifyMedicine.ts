import { ensureDatabaseSeeded } from '../../data/repositories/databaseSeeder';
import { alertRepository } from '../../data/repositories/alertRepository';
import { scanHistoryRepository } from '../../data/repositories/scanHistoryRepository';
import {
  defaultMatchingEngine,
  ScannedMedicineInput,
  VerificationResult,
} from '../matching/matchingEngine';

export async function verifyMedicineOffline(
  input: ScannedMedicineInput,
  saveToHistory = true
): Promise<VerificationResult> {
  await ensureDatabaseSeeded();

  const [alerts, metadata] = await Promise.all([
    alertRepository.getAllAlerts(),
    alertRepository.getMetadata(),
  ]);

  const versionName = metadata?.versionName ?? 'UNKNOWN';
  const lastUpdatedMillis = metadata?.lastUpdatedMillis ?? 0;

  const result = defaultMatchingEngine.verify(input, alerts, versionName, lastUpdatedMillis);

  if (saveToHistory && result.kind === 'completed') {
    const primary = result.primaryCandidate;
    await scanHistoryRepository.recordScan({
      medicineName:
        result.scannedInput.medicineName.trim() ||
        primary?.alert.medicineName ||
        'Unnamed Medicine',
      strength: result.scannedInput.strength,
      batchNumber: result.scannedInput.batchNumber,
      manufacturer:
        result.scannedInput.manufacturer.trim() || primary?.alert.manufacturer || '',
      manufacturingDate: result.scannedInput.manufacturingDate,
      expiryDate: result.scannedInput.expiryDate,
      verificationResult: result.outcome,
      reasonSummary: result.reasonSummary,
      matchedAlertId: primary?.alert.recordId ?? null,
      matchedAlertType: primary?.alert.alertType ?? null,
      sourceReference: primary
        ? primary.alert.sourcePdfReference
          ? `${primary.alert.sourcePdfReference}${primary.alert.sourcePage > 0 ? ` • Page ${primary.alert.sourcePage}` : ''}${primary.alert.sourceRow > 0 ? ` • Row ${primary.alert.sourceRow}` : ''}`
          : primary.alert.officialSourceTitle
        : '',
      isDemoData: primary ? primary.alert.dataClassification !== 'VERIFIED_OFFICIAL' : false,
      timestampMillis: result.verifiedAtMillis,
      databaseVersionUsed: versionName,
      inputSource: result.scannedInput.inputSource,
    });
  }

  return result;
}
