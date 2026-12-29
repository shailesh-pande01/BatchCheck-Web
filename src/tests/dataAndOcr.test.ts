import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { BatchCheckDatabase } from '../data/database/batchCheckDb';
import { AlertJsonParser } from '../data/repositories/alertJsonParser';
import { AlertRepository } from '../data/repositories/alertRepository';
import { ensureDatabaseSeeded } from '../data/repositories/databaseSeeder';
import { HoldLogRepository } from '../data/repositories/holdLogRepository';
import { ScanHistoryRepository } from '../data/repositories/scanHistoryRepository';
import { OcrTextParser } from '../features/ocr/ocrTextParser';
import { TextNormalizer } from '../utils/textNormalizer';

describe('TextNormalizer & OcrTextParser', () => {
  it('strips spaces and punctuation and maps confusable chars', () => {
    expect(TextNormalizer.normalizeBatch(' demo - 1234 ')).toBe('DEMO1234');
    expect(TextNormalizer.normalizeBatch('AB/12.CD_34')).toBe('AB12CD34');
    expect(TextNormalizer.normalizeConfusableBatch('DEMO1234')).toBe('DEM01234');
    expect(TextNormalizer.normalizeConfusableBatch('1I5S8B0O')).toBe('11558800');
  });

  it('normalizes multiple medicine date formats to YYYY-MM', () => {
    expect(TextNormalizer.normalizeDateToYearMonth('08/2027')).toBe('2027-08');
    expect(TextNormalizer.normalizeDateToYearMonth('8-27')).toBe('2027-08');
    expect(TextNormalizer.normalizeDateToYearMonth('AUG 2027')).toBe('2027-08');
    expect(TextNormalizer.normalizeDateToYearMonth('2027-08-15')).toBe('2027-08');
    expect(TextNormalizer.normalizeDateToYearMonth('15/12/2025')).toBe('2025-12');
    expect(TextNormalizer.normalizeDateToYearMonth('invalid-date')).toBe('');
    expect(TextNormalizer.formatYearMonthForDisplay('2027-08')).toBe('08/2027');
  });

  it('extracts standard medicine label fields from OCR text', () => {
    const raw = `
      SAMPLE TAB 500 mg
      B.No. DEMO1234
      MFG 08/2025
      EXP 08/2027
      Mfd. by Demo Pharmaceuticals
    `;
    const parsed = OcrTextParser.parse(raw);
    expect(parsed.batchDetected).toBe(true);
    expect(parsed.batchNumber).toBe('DEMO1234');
    expect(parsed.medicineName).toBe('SAMPLE TAB');
    expect(parsed.strength).toBe('500 mg');
    expect(parsed.manufacturingDate).toBe('08/2025');
    expect(parsed.expiryDate).toBe('08/2027');
    expect(parsed.manufacturer).toBe('Demo Pharmaceuticals');
  });

  it('handles LOT variation, next-line batch, and ignores MRP numbers', () => {
    const raw = `
      MRP Rs. 125.00
      DEMOXYCLIN CAPSULE 250mg
      LOT NO:
      SYNSP9021
      MFD: MAR 2025
      EXPIRY: 02/27
      Synthetic Health Labs
    `;
    const parsed = OcrTextParser.parse(raw);
    expect(parsed.batchDetected).toBe(true);
    expect(parsed.batchNumber).toBe('SYNSP9021');
    expect(parsed.manufacturingDate).toBe('03/2025');
    expect(parsed.expiryDate).toBe('02/2027');
    expect(parsed.medicineName).toContain('DEMOXYCLIN');
  });

  it('returns batchDetected=false when no batch label is present', () => {
    const raw = `
      Store in a cool dry place
      MRP Rs. 45.00
      Keep out of reach of children
    `;
    const parsed = OcrTextParser.parse(raw);
    expect(parsed.batchDetected).toBe(false);
    expect(parsed.batchNumber).toBe('');
  });
});

describe('AlertJsonParser', () => {
  it('parses valid dataset and produces identical duplicate keys for normalized equivalents', () => {
    const json = JSON.stringify({
      schemaVersion: 1,
      databaseVersionName: 'DEMO-TEST-v1',
      databaseVersionCode: 1,
      lastUpdated: '2026-12-01',
      sourceTitle: 'Test Synthetic Source',
      sourceType: 'DEMO',
      records: [
        {
          recordId: 'T-1',
          medicineName: 'SAMPLE TAB',
          strength: '500 mg',
          batchNumber: 'demo-1234',
          manufacturer: 'Demo Pharma',
          manufacturingDate: '08/2025',
          expiryDate: 'AUG 2027',
          alertMonth: 'DEMO DATA',
          alertType: 'NSQ',
          officialSourceTitle: 'DEMO ALERT',
          sourcePdfReference: 'TEST.pdf',
          sourcePage: 1,
          sourceRow: 2,
          dataClassification: 'DEMO',
        },
        {
          recordId: 'T-2',
          medicineName: 'SAMPLE TAB',
          strength: '500 mg',
          batchNumber: 'DEMO1234',
          manufacturer: 'Demo Pharma',
          manufacturingDate: '2025-08',
          expiryDate: '2027-08',
          alertMonth: 'DEMO DATA',
          alertType: 'NSQ',
          officialSourceTitle: 'DEMO ALERT',
          dataClassification: 'DEMO',
        },
      ],
    });

    const parsed = AlertJsonParser.parse(json);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const e1 = AlertJsonParser.toEntity(parsed.dataset.records[0]);
    const e2 = AlertJsonParser.toEntity(parsed.dataset.records[1]);
    expect(e1.normalizedBatch).toBe('DEMO1234');
    expect(e1.normalizedExpiryDate).toBe('2027-08');
    expect(e1.duplicateKey).toBe(e2.duplicateKey);
  });

  it('rejects invalid schema, empty input, malformed JSON, and bad calendar dates', () => {
    expect(AlertJsonParser.parse('{"schemaVersion": 99, "records": []}').success).toBe(false);
    expect(AlertJsonParser.parse('').success).toBe(false);
    expect(AlertJsonParser.parse('{not valid json').success).toBe(false);
    expect(
      AlertJsonParser.parse(
        JSON.stringify({
          schemaVersion: 1,
          databaseVersionName: 'v1',
          databaseVersionCode: 1,
          lastUpdated: '2026-02-31',
          sourceTitle: 'Bad Date',
          sourceType: 'DEMO',
          records: [
            {
              recordId: 'X-1',
              medicineName: 'TEST',
              batchNumber: 'AB12',
              manufacturer: 'Demo',
              alertMonth: 'DEMO',
              alertType: 'NSQ',
              officialSourceTitle: 'DEMO',
              dataClassification: 'DEMO',
            },
          ],
        })
      ).success
    ).toBe(false);
  });
});

describe('IndexedDB Persistence (Dexie)', () => {
  let testDb: BatchCheckDatabase;
  let alertRepo: AlertRepository;
  let holdRepo: HoldLogRepository;
  let historyRepo: ScanHistoryRepository;
  const demoJson = readFileSync(resolve('public/demo_alerts.json'), 'utf-8');

  beforeEach(async () => {
    testDb = new BatchCheckDatabase(`BatchCheckTest_${Date.now()}_${Math.random()}`);
    alertRepo = new AlertRepository(testDb);
    holdRepo = new HoldLogRepository(testDb);
    historyRepo = new ScanHistoryRepository(testDb);
    await testDb.open();
  });

  it('seeds bundled demo_alerts.json once and keeps all 10 records', async () => {
    await ensureDatabaseSeeded(testDb, demoJson);
    expect(await alertRepo.getAlertCount()).toBe(10);
    const meta = await alertRepo.getMetadata();
    expect(meta?.versionName).toBe('DEMO-2026.12-v1');
    expect(meta?.sourceType).toBe('DEMO');

    // Second seed attempt must not overwrite modified data
    const singleUpdate = JSON.stringify({
      schemaVersion: 1,
      databaseVersionName: 'CUSTOM-v2',
      databaseVersionCode: 2,
      lastUpdated: '2026-12-20',
      sourceTitle: 'Custom Test',
      sourceType: 'DEMO',
      records: [
        {
          recordId: 'CUST-001',
          medicineName: 'CUSTOM TAB',
          strength: '100 mg',
          batchNumber: 'CST9999',
          manufacturer: 'Custom Labs',
          expiryDate: '2028-01',
          alertMonth: 'DEMO DATA',
          alertType: 'NSQ',
          officialSourceTitle: 'CUSTOM',
          dataClassification: 'DEMO',
        },
      ],
    });
    await alertRepo.importFromJsonString(singleUpdate, 'MERGE');
    expect(await alertRepo.getAlertCount()).toBe(11);

    await ensureDatabaseSeeded(testDb, demoJson);
    expect(await alertRepo.getAlertCount()).toBe(11);
  });

  it('prevents duplicates on merge and preserves data on rejected import', async () => {
    await alertRepo.importFromJsonString(demoJson, 'REPLACE_ALL');
    expect(await alertRepo.getAlertCount()).toBe(10);

    // Import same normalized batch/name/expiry under a new recordId -> skipped duplicate
    const dupImport = JSON.stringify({
      schemaVersion: 1,
      databaseVersionName: 'DEMO-DUP-TEST',
      databaseVersionCode: 2,
      lastUpdated: '2026-12-21',
      sourceTitle: 'Dup Test',
      sourceType: 'DEMO',
      records: [
        {
          recordId: 'DUP-999',
          medicineName: 'SAMPLE TAB',
          strength: '500 mg',
          batchNumber: 'demo-1234',
          manufacturer: 'Demo Pharmaceuticals',
          expiryDate: 'AUG 2027',
          alertMonth: 'DEMO DATA',
          alertType: 'NSQ',
          officialSourceTitle: 'DEMO',
          dataClassification: 'DEMO',
        },
      ],
    });
    const dupRes = await alertRepo.importFromJsonString(dupImport, 'MERGE');
    expect(dupRes.success).toBe(true);
    expect(dupRes.skippedDuplicates).toBe(1);
    expect(await alertRepo.getAlertCount()).toBe(10);

    // Malformed import must leave all 10 records untouched
    const badRes = await alertRepo.importFromJsonString('{"schemaVersion": 99}', 'REPLACE_ALL');
    expect(badRes.success).toBe(false);
    expect(await alertRepo.getAlertCount()).toBe(10);
  });

  it('searches alerts by normalized batch and medicine name', async () => {
    await alertRepo.importFromJsonString(demoJson, 'REPLACE_ALL');
    const byBatch = await alertRepo.searchAlerts('demo-1234');
    expect(byBatch.some((r) => r.recordId === 'DEMO-001')).toBe(true);
    const byMaker = await alertRepo.searchAlerts('Synthetic Health');
    expect(byMaker.length).toBeGreaterThanOrEqual(1);
  });

  it('persists hold log status changes and scan history stats', async () => {
    const holdId = await holdRepo.addToHoldLog({
      medicineName: 'SAMPLE TAB 500 mg',
      batchNumber: 'DEMO1234',
      manufacturer: 'Demo Pharmaceuticals',
      expiryDate: '08/2027',
      verificationResult: 'MATCH',
      alertType: 'NSQ',
      reasonForHolding: 'Exact match detected',
      sourceReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
      isDemoData: true,
      matchedAlertId: 'DEMO-001',
    });
    expect(await holdRepo.count()).toBe(1);
    let saved = await holdRepo.getById(holdId);
    expect(saved?.status).toBe('ON_HOLD');

    await holdRepo.updateStatus(holdId, 'REPORTED');
    saved = await holdRepo.getById(holdId);
    expect(saved?.status).toBe('REPORTED');

    await historyRepo.recordScan({
      medicineName: 'SAMPLE TAB',
      strength: '500 mg',
      batchNumber: 'DEMO1234',
      manufacturer: 'Demo Pharmaceuticals',
      manufacturingDate: '08/2025',
      expiryDate: '08/2027',
      verificationResult: 'MATCH',
      reasonSummary: 'Exact match',
      matchedAlertId: 'DEMO-001',
      matchedAlertType: 'NSQ',
      sourceReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
      isDemoData: true,
      timestampMillis: Date.now(),
      databaseVersionUsed: 'DEMO-2026.12-v1',
      inputSource: 'DEMO',
    });
    await historyRepo.recordScan({
      medicineName: 'SAMPLE TAB',
      strength: '500 mg',
      batchNumber: 'DEM01234',
      manufacturer: 'Demo Pharmaceuticals',
      manufacturingDate: '08/2025',
      expiryDate: '08/2027',
      verificationResult: 'NEAR_MATCH',
      reasonSummary: '0/O confusion',
      matchedAlertId: 'DEMO-001',
      matchedAlertType: 'NSQ',
      sourceReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
      isDemoData: true,
      timestampMillis: Date.now() + 1,
      databaseVersionUsed: 'DEMO-2026.12-v1',
      inputSource: 'DEMO',
    });
    await historyRepo.recordScan({
      medicineName: 'TESTMOL TABLET',
      strength: '650 mg',
      batchNumber: 'UNLST4455',
      manufacturer: 'Neutral Demo Formulations',
      manufacturingDate: '01/2026',
      expiryDate: '12/2028',
      verificationResult: 'NOT_LISTED',
      reasonSummary: 'Not found',
      matchedAlertId: null,
      matchedAlertType: null,
      sourceReference: '',
      isDemoData: false,
      timestampMillis: Date.now() + 2,
      databaseVersionUsed: 'DEMO-2026.12-v1',
      inputSource: 'MANUAL',
    });

    expect(await historyRepo.countAll()).toBe(3);
    expect(await historyRepo.countFlagged()).toBe(2);

    await historyRepo.clearAll();
    expect(await historyRepo.countAll()).toBe(0);
    // Hold log stays intact
    expect(await holdRepo.count()).toBe(1);
  });
});
