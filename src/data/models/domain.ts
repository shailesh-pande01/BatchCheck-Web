import { TextNormalizer } from '../../utils/textNormalizer';

export type AlertType = 'NSQ' | 'SPURIOUS';
export type DataClassification = 'DEMO' | 'VERIFIED_OFFICIAL';
export type VerificationOutcome = 'MATCH' | 'NEAR_MATCH' | 'NOT_LISTED';
export type HoldStatus = 'ON_HOLD' | 'REPORTED' | 'RELEASED_AFTER_VERIFICATION';
export type InputSource = 'CAMERA_OCR' | 'MANUAL' | 'DEMO';
export type AppLanguage = 'en' | 'hi' | 'mr';
export type ImportMode = 'MERGE' | 'REPLACE_ALL';

export function parseAlertType(raw: string): AlertType {
  return raw.trim().toUpperCase() === 'SPURIOUS' ? 'SPURIOUS' : 'NSQ';
}

export function parseDataClassification(raw: string): DataClassification {
  const norm = raw.trim().toUpperCase();
  if (norm === 'VERIFIED_OFFICIAL' || norm === 'OFFICIAL' || norm === 'VERIFIED') {
    return 'VERIFIED_OFFICIAL';
  }
  return 'DEMO';
}

export function parseVerificationOutcome(raw: string): VerificationOutcome {
  const norm = raw.trim().toUpperCase();
  if (norm === 'MATCH') return 'MATCH';
  if (norm === 'NEAR_MATCH') return 'NEAR_MATCH';
  return 'NOT_LISTED';
}

export function parseHoldStatus(raw: string): HoldStatus {
  const norm = raw.trim().toUpperCase();
  if (norm === 'REPORTED') return 'REPORTED';
  if (norm === 'RELEASED_AFTER_VERIFICATION') return 'RELEASED_AFTER_VERIFICATION';
  return 'ON_HOLD';
}

export interface MedicineAlertEntity {
  recordId: string;
  medicineName: string;
  strength: string;
  batchNumber: string;
  normalizedBatch: string;
  confusableBatch: string;
  normalizedMedicineName: string;
  manufacturer: string;
  normalizedManufacturer: string;
  manufacturingDate: string;
  expiryDate: string;
  normalizedExpiryDate: string;
  alertMonth: string;
  alertType: AlertType;
  officialSourceTitle: string;
  sourcePdfReference: string;
  sourcePage: number;
  sourceRow: number;
  dataClassification: DataClassification;
  failureReason: string;
  duplicateKey: string;
}

export function getDisplayMedicineName(alert: Pick<MedicineAlertEntity, 'medicineName' | 'strength'>): string {
  return TextNormalizer.combineMedicineDisplay(alert.medicineName, alert.strength);
}

export function isAlertDemo(alert: Pick<MedicineAlertEntity, 'dataClassification'>): boolean {
  return alert.dataClassification !== 'VERIFIED_OFFICIAL';
}

export function getSourceReferenceSummary(
  alert: Pick<MedicineAlertEntity, 'sourcePdfReference' | 'sourcePage' | 'sourceRow' | 'officialSourceTitle'>
): string {
  if (alert.sourcePdfReference.trim()) {
    let summary = alert.sourcePdfReference.trim();
    if (alert.sourcePage > 0) summary += ` • Page ${alert.sourcePage}`;
    if (alert.sourceRow > 0) summary += ` • Row ${alert.sourceRow}`;
    return summary;
  }
  return alert.officialSourceTitle;
}

export interface HoldRecordEntity {
  id?: number;
  medicineName: string;
  batchNumber: string;
  manufacturer: string;
  expiryDate: string;
  verificationResult: VerificationOutcome;
  alertType: string;
  timestampMillis: number;
  reasonForHolding: string;
  sourceReference: string;
  status: HoldStatus;
  statusUpdatedMillis: number;
  isDemoData: boolean;
  matchedAlertId: string | null;
}

export interface ScanHistoryEntity {
  id?: number;
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturer: string;
  manufacturingDate: string;
  expiryDate: string;
  verificationResult: VerificationOutcome;
  reasonSummary: string;
  matchedAlertId: string | null;
  matchedAlertType: string | null;
  sourceReference: string;
  isDemoData: boolean;
  timestampMillis: number;
  databaseVersionUsed: string;
  inputSource: InputSource;
}

export interface DatabaseMetadataEntity {
  id: number;
  versionName: string;
  versionCode: number;
  lastUpdatedMillis: number;
  sourceTitle: string;
  sourceType: DataClassification;
  recordCount: number;
  notes: string;
  lastUpdateCheckMillis: number;
  updateRecommended: boolean;
}

export const METADATA_SINGLETON_ID = 1;

export interface AlertRecordImport {
  recordId: string;
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturer: string;
  manufacturingDate: string;
  expiryDate: string;
  alertMonth: string;
  alertType: AlertType;
  officialSourceTitle: string;
  sourcePdfReference: string;
  sourcePage: number;
  sourceRow: number;
  dataClassification: DataClassification;
  failureReason: string;
}

export interface AlertDatasetImport {
  schemaVersion: number;
  databaseVersionName: string;
  databaseVersionCode: number;
  lastUpdatedIso: string;
  lastUpdatedMillis: number;
  sourceTitle: string;
  sourceType: DataClassification;
  notes: string;
  records: AlertRecordImport[];
}

export interface DashboardStats {
  totalAlerts: number;
  totalScanned: number;
  totalFlaggedMatches: number;
  totalHoldItems: number;
}

export interface DatabaseImportResult {
  success: boolean;
  versionName?: string;
  insertedCount?: number;
  updatedCount?: number;
  skippedDuplicates?: number;
  errorMessage?: string;
}

export interface UpdateCheckResult {
  isRemoteFeedConfigured: boolean;
  updateAvailable: boolean;
  isDatabaseStale: boolean;
  daysSinceLastUpdate: number;
  summaryMessage: string;
}

export interface DemoScenario {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  expectedOutcome: VerificationOutcome;
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  manufacturer: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'demo_1',
    number: 1,
    title: 'Exact Match',
    subtitle: 'SAMPLE TAB 500 mg • B.No. DEMO1234',
    expectedOutcome: 'MATCH',
    medicineName: 'SAMPLE TAB',
    strength: '500 mg',
    batchNumber: 'DEMO1234',
    manufacturingDate: '08/2025',
    expiryDate: '08/2027',
    manufacturer: 'Demo Pharmaceuticals',
  },
  {
    id: 'demo_2',
    number: 2,
    title: 'Second Exact Match',
    subtitle: 'DEMOXYCLIN CAPSULE 250 mg • SYNSP9021 (Spurious)',
    expectedOutcome: 'MATCH',
    medicineName: 'DEMOXYCLIN CAPSULE',
    strength: '250 mg',
    batchNumber: 'SYNSP9021',
    manufacturingDate: '03/2025',
    expiryDate: '02/2027',
    manufacturer: 'Synthetic Health Labs',
  },
  {
    id: 'demo_3',
    number: 3,
    title: 'Near Match (OCR 0/O)',
    subtitle: 'SAMPLE TAB 500 mg • DEM01234 (digit 0 vs O)',
    expectedOutcome: 'NEAR_MATCH',
    medicineName: 'SAMPLE TAB',
    strength: '500 mg',
    batchNumber: 'DEM01234',
    manufacturingDate: '08/2025',
    expiryDate: '08/2027',
    manufacturer: 'Demo Pharmaceuticals',
  },
  {
    id: 'demo_4',
    number: 4,
    title: 'Conflicting Medicine Details',
    subtitle: 'SYNTHOCIN SYRUP 100 ml • B.No. DEMO1234',
    expectedOutcome: 'NEAR_MATCH',
    medicineName: 'SYNTHOCIN SYRUP',
    strength: '100 ml',
    batchNumber: 'DEMO1234',
    manufacturingDate: '11/2025',
    expiryDate: '11/2027',
    manufacturer: 'Example BioLabs',
  },
  {
    id: 'demo_5',
    number: 5,
    title: 'Not Listed',
    subtitle: 'TESTMOL TABLET 650 mg • UNLST4455',
    expectedOutcome: 'NOT_LISTED',
    medicineName: 'TESTMOL TABLET',
    strength: '650 mg',
    batchNumber: 'UNLST4455',
    manufacturingDate: '01/2026',
    expiryDate: '12/2028',
    manufacturer: 'Neutral Demo Formulations',
  },
];

export interface AppSettings {
  language: AppLanguage;
  autoAudioAlertOnMatch: boolean;
}
