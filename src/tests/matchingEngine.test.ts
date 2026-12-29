import { describe, expect, it } from 'vitest';
import { DEMO_SCENARIOS, MedicineAlertEntity } from '../data/models/domain';
import { AlertJsonParser } from '../data/repositories/alertJsonParser';
import { MatchingEngine } from '../features/matching/matchingEngine';

const engine = new MatchingEngine();

const alerts: MedicineAlertEntity[] = [
  AlertJsonParser.toEntity({
    recordId: 'DEMO-001',
    medicineName: 'SAMPLE TAB',
    strength: '500 mg',
    batchNumber: 'DEMO1234',
    manufacturer: 'Demo Pharmaceuticals',
    manufacturingDate: '2025-08',
    expiryDate: '2027-08',
    alertMonth: 'DEMO DATA',
    alertType: 'NSQ',
    officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
    sourcePdfReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
    sourcePage: 1,
    sourceRow: 1,
    dataClassification: 'DEMO',
    failureReason: 'Synthetic test',
  }),
  AlertJsonParser.toEntity({
    recordId: 'DEMO-002',
    medicineName: 'DEMOXYCLIN CAPSULE',
    strength: '250 mg',
    batchNumber: 'SYNSP9021',
    manufacturer: 'Synthetic Health Labs',
    manufacturingDate: '2025-03',
    expiryDate: '2027-02',
    alertMonth: 'DEMO DATA',
    alertType: 'SPURIOUS',
    officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
    sourcePdfReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
    sourcePage: 1,
    sourceRow: 2,
    dataClassification: 'DEMO',
    failureReason: 'Synthetic test',
  }),
  AlertJsonParser.toEntity({
    recordId: 'DEMO-003',
    medicineName: 'MOCKCEPH TABLET',
    strength: '200 mg',
    batchNumber: 'MC1I4082',
    manufacturer: 'Prototype Remedies Ltd',
    manufacturingDate: '2025-06',
    expiryDate: '2027-05',
    alertMonth: 'DEMO DATA',
    alertType: 'NSQ',
    officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
    sourcePdfReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
    sourcePage: 1,
    sourceRow: 3,
    dataClassification: 'DEMO',
    failureReason: 'Synthetic test',
  }),
  AlertJsonParser.toEntity({
    recordId: 'DEMO-004',
    medicineName: 'TESTPRIL TABLET',
    strength: '5 mg',
    batchNumber: 'TPS5S712',
    manufacturer: 'Example Care Formulations',
    manufacturingDate: '2025-01',
    expiryDate: '2027-01',
    alertMonth: 'DEMO DATA',
    alertType: 'NSQ',
    officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
    sourcePdfReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
    sourcePage: 1,
    sourceRow: 4,
    dataClassification: 'DEMO',
    failureReason: 'Synthetic test',
  }),
  AlertJsonParser.toEntity({
    recordId: 'DEMO-005',
    medicineName: 'SAMPLEZOL CAPSULE',
    strength: '20 mg',
    batchNumber: 'SZ8B3309',
    manufacturer: 'Fictional Pharma Works',
    manufacturingDate: '2025-04',
    expiryDate: '2027-04',
    alertMonth: 'DEMO DATA',
    alertType: 'NSQ',
    officialSourceTitle: 'DEMO ALERT – SYNTHETIC DATA ONLY',
    sourcePdfReference: 'SYNTHETIC_DEMO_ONLY_v1.pdf',
    sourcePage: 1,
    sourceRow: 5,
    dataClassification: 'DEMO',
    failureReason: 'Synthetic test',
  }),
];

describe('MatchingEngine (Android parity)', () => {
  it('exact batch and matching details returns MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLE TAB',
        strength: '500 mg',
        batchNumber: 'demo-1234',
        expiryDate: '08/2027',
        manufacturer: 'Demo Pharmaceuticals',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('MATCH');
    expect(res.primaryCandidate?.alert.recordId).toBe('DEMO-001');
  });

  it('exact batch with name and expiry only returns MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLE TAB 500 mg',
        batchNumber: 'DEMO1234',
        expiryDate: 'AUG 2027',
        manufacturer: '',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('MATCH');
  });

  it('exact batch with no identifying details escalates to NEAR_MATCH', () => {
    const res = engine.verify({ batchNumber: 'DEMO1234' }, alerts, 'DEMO-v1', 1000);
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.isExactBatchMatch).toBe(true);
  });

  it('0 and O confusion returns NEAR_MATCH, never MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLE TAB',
        strength: '500 mg',
        batchNumber: 'DEM01234',
        expiryDate: '08/2027',
        manufacturer: 'Demo Pharmaceuticals',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.isConfusableBatchMatch).toBe(true);
  });

  it('1 and I confusion returns NEAR_MATCH, never MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'MOCKCEPH TABLET',
        strength: '200 mg',
        batchNumber: 'MCI14082',
        expiryDate: '05/2027',
        manufacturer: 'Prototype Remedies Ltd',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.alert.recordId).toBe('DEMO-003');
  });

  it('5 and S confusion returns NEAR_MATCH, never MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'TESTPRIL TABLET',
        strength: '5 mg',
        batchNumber: 'TPSS5712',
        expiryDate: '01/2027',
        manufacturer: 'Example Care Formulations',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.alert.recordId).toBe('DEMO-004');
  });

  it('8 and B confusion returns NEAR_MATCH, never MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLEZOL CAPSULE',
        strength: '20 mg',
        batchNumber: 'SZB83309',
        expiryDate: '04/2027',
        manufacturer: 'Fictional Pharma Works',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.alert.recordId).toBe('DEMO-005');
  });

  it('similar batch with edit distance 1 returns NEAR_MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLE TAB',
        strength: '500 mg',
        batchNumber: 'DEMO1235',
        expiryDate: '08/2027',
        manufacturer: 'Demo Pharmaceuticals',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect(res.primaryCandidate?.batchEditDistance).toBe(1);
  });

  it('exact batch with conflicting medicine name returns NEAR_MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SYNTHOCIN SYRUP',
        strength: '100 ml',
        batchNumber: 'DEMO1234',
        expiryDate: '11/2027',
        manufacturer: 'Example BioLabs',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
    expect((res.primaryCandidate?.differences.length ?? 0) > 0).toBe(true);
  });

  it('exact batch with conflicting strength returns NEAR_MATCH', () => {
    const res = engine.verify(
      {
        medicineName: 'SAMPLE TAB',
        strength: '250 mg',
        batchNumber: 'DEMO1234',
        expiryDate: '08/2027',
        manufacturer: 'Demo Pharmaceuticals',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NEAR_MATCH');
  });

  it('no matching record returns NOT_LISTED', () => {
    const res = engine.verify(
      {
        medicineName: 'TESTMOL TABLET',
        strength: '650 mg',
        batchNumber: 'UNLST4455',
        expiryDate: '12/2028',
        manufacturer: 'Neutral Demo Formulations',
      },
      alerts,
      'DEMO-v1',
      1000
    );
    expect(res.kind).toBe('completed');
    if (res.kind !== 'completed') return;
    expect(res.outcome).toBe('NOT_LISTED');
    expect(res.primaryCandidate).toBeNull();
  });

  it('empty or invalid batch returns validation_error', () => {
    expect(engine.verify({ batchNumber: '' }, alerts, 'v1', 0).kind).toBe('validation_error');
    expect(engine.verify({ batchNumber: ' - ' }, alerts, 'v1', 0).kind).toBe('validation_error');
    expect(engine.verify({ batchNumber: 'A' }, alerts, 'v1', 0).kind).toBe('validation_error');
  });

  it('all five demo scenarios produce expected outcomes', () => {
    for (const scenario of DEMO_SCENARIOS) {
      const res = engine.verify(
        {
          medicineName: scenario.medicineName,
          strength: scenario.strength,
          batchNumber: scenario.batchNumber,
          manufacturingDate: scenario.manufacturingDate,
          expiryDate: scenario.expiryDate,
          manufacturer: scenario.manufacturer,
          inputSource: 'DEMO',
        },
        alerts,
        'DEMO-v1',
        1000
      );
      expect(res.kind).toBe('completed');
      if (res.kind !== 'completed') continue;
      expect(res.outcome, `Scenario ${scenario.number} failed`).toBe(scenario.expectedOutcome);
    }
  });
});
