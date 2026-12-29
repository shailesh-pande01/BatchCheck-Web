import {
  getDisplayMedicineName,
  InputSource,
  MedicineAlertEntity,
  VerificationOutcome,
} from '../../data/models/domain';
import { TextNormalizer } from '../../utils/textNormalizer';
import { BatchSimilarity, formatConfusionDetail } from './batchSimilarity';

export interface ScannedMedicineInput {
  medicineName?: string;
  strength?: string;
  batchNumber: string;
  manufacturingDate?: string;
  expiryDate?: string;
  manufacturer?: string;
  inputSource?: InputSource;
  rawOcrText?: string;
}

export interface NormalizedScannedInput {
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  manufacturer: string;
  inputSource: InputSource;
  rawOcrText: string;
  combinedDisplayName: string;
}

export type FieldStatus =
  | 'MATCHES'
  | 'CONFLICTS'
  | 'SIMILAR_OCR_CONFUSION'
  | 'SIMILAR_FUZZY'
  | 'MISSING'
  | 'UNCERTAIN';

export interface FieldComparison {
  fieldName: string;
  scannedValue: string;
  alertValue: string;
  status: FieldStatus;
  note: string;
}

export interface MatchCandidate {
  alert: MedicineAlertEntity;
  outcome: VerificationOutcome;
  isExactBatchMatch: boolean;
  isConfusableBatchMatch: boolean;
  batchEditDistance: number;
  batchSimilarity: number;
  overallScore: number;
  reasonSummary: string;
  fieldComparisons: FieldComparison[];
  differences: string[];
}

export type VerificationResult =
  | {
      kind: 'validation_error';
      message: string;
    }
  | {
      kind: 'completed';
      outcome: VerificationOutcome;
      scannedInput: NormalizedScannedInput;
      primaryCandidate: MatchCandidate | null;
      otherCandidates: MatchCandidate[];
      databaseVersionName: string;
      databaseLastUpdatedMillis: number;
      reasonSummary: string;
      verifiedAtMillis: number;
    };

/**
 * UI-independent three-tier offline verification engine (direct port of MatchingEngine.kt):
 *
 * - Tier A: Exact normalized batch match + agreeing identifying details -> MATCH.
 *           If identifying details conflict or are insufficient -> NEAR MATCH.
 * - Tier B: Similarity / OCR confusion match (0<->O, 1<->I, 5<->S, 8<->B, edit distance)
 *           -> NEAR MATCH ONLY (never produces MATCH on its own).
 * - Tier C: No sufficiently close record -> NOT LISTED.
 */
export class MatchingEngine {
  verify(
    rawInput: ScannedMedicineInput,
    alerts: MedicineAlertEntity[],
    databaseVersionName: string,
    databaseLastUpdatedMillis: number
  ): VerificationResult {
    const input: NormalizedScannedInput = {
      medicineName: rawInput.medicineName ?? '',
      strength: rawInput.strength ?? '',
      batchNumber: rawInput.batchNumber ?? '',
      manufacturingDate: rawInput.manufacturingDate ?? '',
      expiryDate: rawInput.expiryDate ?? '',
      manufacturer: rawInput.manufacturer ?? '',
      inputSource: rawInput.inputSource ?? 'MANUAL',
      rawOcrText: rawInput.rawOcrText ?? '',
      combinedDisplayName: TextNormalizer.combineMedicineDisplay(
        rawInput.medicineName ?? '',
        rawInput.strength ?? ''
      ),
    };

    if (!TextNormalizer.isValidBatch(input.batchNumber)) {
      return {
        kind: 'validation_error',
        message: 'Please enter a valid batch number (at least 2 letters or digits).',
      };
    }

    const scannedBatchNorm = TextNormalizer.normalizeBatch(input.batchNumber);
    const scannedConfusable = TextNormalizer.normalizeConfusableBatch(input.batchNumber);

    const candidates: MatchCandidate[] = [];
    for (const alert of alerts) {
      const candidate = this.evaluateAlert(input, scannedBatchNorm, scannedConfusable, alert);
      if (candidate !== null) {
        candidates.push(candidate);
      }
    }

    if (candidates.length === 0) {
      return {
        kind: 'completed',
        outcome: 'NOT_LISTED',
        scannedInput: { ...input, batchNumber: scannedBatchNorm },
        primaryCandidate: null,
        otherCandidates: [],
        databaseVersionName,
        databaseLastUpdatedMillis,
        reasonSummary: 'No matching or closely similar batch found in the local alert database.',
        verifiedAtMillis: Date.now(),
      };
    }

    candidates.sort((a, b) => {
      if ((a.outcome === 'MATCH') !== (b.outcome === 'MATCH')) {
        return a.outcome === 'MATCH' ? -1 : 1;
      }
      if (a.isExactBatchMatch !== b.isExactBatchMatch) {
        return a.isExactBatchMatch ? -1 : 1;
      }
      if (a.isConfusableBatchMatch !== b.isConfusableBatchMatch) {
        return a.isConfusableBatchMatch ? -1 : 1;
      }
      if (a.batchEditDistance !== b.batchEditDistance) {
        return a.batchEditDistance - b.batchEditDistance;
      }
      if (a.overallScore !== b.overallScore) {
        return b.overallScore - a.overallScore;
      }
      return a.alert.recordId.localeCompare(b.alert.recordId);
    });

    const primary = candidates[0];
    // Hard safety invariant: fuzzy/non-exact batch matches can NEVER produce MATCH.
    const finalOutcome: VerificationOutcome =
      !primary.isExactBatchMatch && primary.outcome === 'MATCH' ? 'NEAR_MATCH' : primary.outcome;

    return {
      kind: 'completed',
      outcome: finalOutcome,
      scannedInput: { ...input, batchNumber: scannedBatchNorm },
      primaryCandidate: { ...primary, outcome: finalOutcome },
      otherCandidates: candidates.slice(1, 5),
      databaseVersionName,
      databaseLastUpdatedMillis,
      reasonSummary: primary.reasonSummary,
      verifiedAtMillis: Date.now(),
    };
  }

  private evaluateAlert(
    input: NormalizedScannedInput,
    scannedBatchNorm: string,
    scannedConfusable: string,
    alert: MedicineAlertEntity
  ): MatchCandidate | null {
    const alertBatchNorm = alert.normalizedBatch || TextNormalizer.normalizeBatch(alert.batchNumber);
    const alertConfusable =
      alert.confusableBatch || TextNormalizer.normalizeConfusableBatch(alert.batchNumber);

    const isExactBatch = scannedBatchNorm === alertBatchNorm;
    const isConfusableExact = !isExactBatch && scannedConfusable === alertConfusable;
    const editDistance = BatchSimilarity.damerauLevenshtein(scannedBatchNorm, alertBatchNorm);
    const batchSim = BatchSimilarity.similarityRatio(scannedBatchNorm, alertBatchNorm);

    const alertDisplayName = getDisplayMedicineName(alert);
    const nameSim = BatchSimilarity.medicineNameSimilarity(
      input.combinedDisplayName,
      alertDisplayName
    );
    const scannedExpNorm = TextNormalizer.normalizeDateToYearMonth(input.expiryDate);
    const alertExpNorm =
      alert.normalizedExpiryDate || TextNormalizer.normalizeDateToYearMonth(alert.expiryDate);
    const expMatches = Boolean(scannedExpNorm && alertExpNorm && scannedExpNorm === alertExpNorm);

    const maxLen = Math.max(scannedBatchNorm.length, alertBatchNorm.length);
    const isCloseFuzzy =
      isExactBatch ||
      isConfusableExact ||
      (maxLen >= 8 && editDistance <= 2 && batchSim >= 0.75) ||
      (maxLen >= 5 && editDistance === 1) ||
      (maxLen >= 3 && maxLen <= 4 && editDistance === 1 && (nameSim >= 0.5 || expMatches));

    if (!isCloseFuzzy) return null;

    const differences: string[] = [];
    const comparisons: FieldComparison[] = [];

    // 1. Batch comparison
    if (isExactBatch) {
      comparisons.push({
        fieldName: 'Batch Number',
        scannedValue: scannedBatchNorm,
        alertValue: alertBatchNorm,
        status: 'MATCHES',
        note: 'Exact normalized match',
      });
    } else if (isConfusableExact) {
      const pairs = BatchSimilarity.findConfusablePairs(scannedBatchNorm, alertBatchNorm);
      const pairDesc = pairs.map(formatConfusionDetail).join(', ');
      const note = pairDesc
        ? `Possible OCR confusion: ${pairDesc}`
        : 'Matches after OCR look-alike normalization (0↔O, 1↔I, 5↔S, 8↔B)';
      comparisons.push({
        fieldName: 'Batch Number',
        scannedValue: scannedBatchNorm,
        alertValue: alertBatchNorm,
        status: 'SIMILAR_OCR_CONFUSION',
        note,
      });
      differences.push(
        `Batch number differs by look-alike characters (${scannedBatchNorm} vs ${alertBatchNorm}): ${note}`
      );
    } else {
      comparisons.push({
        fieldName: 'Batch Number',
        scannedValue: scannedBatchNorm,
        alertValue: alertBatchNorm,
        status: 'SIMILAR_FUZZY',
        note: `Edit distance: ${editDistance}`,
      });
      differences.push(
        `Batch number is similar (${scannedBatchNorm} vs ${alertBatchNorm}, ${editDistance} char difference)`
      );
    }

    // 2. Medicine name (+ strength) comparison
    const scannedNameDisplay = input.combinedDisplayName.trim();
    const alertNameDisplay = alertDisplayName.trim();
    const scannedStrength = BatchSimilarity.extractNormalizedStrength(
      input.strength.trim() || input.medicineName
    );
    const alertStrength = BatchSimilarity.extractNormalizedStrength(
      alert.strength.trim() || alert.medicineName
    );
    const strengthConflicts = Boolean(
      scannedStrength && alertStrength && scannedStrength !== alertStrength
    );

    let nameStatus: FieldStatus;
    if (!scannedNameDisplay) {
      nameStatus = 'MISSING';
    } else if (strengthConflicts) {
      differences.push(`Strength differs (${scannedStrength} vs ${alertStrength})`);
      nameStatus = 'CONFLICTS';
    } else if (nameSim >= 0.72) {
      nameStatus = 'MATCHES';
    } else if (nameSim >= 0.45) {
      differences.push(
        `Medicine name only partially matches (${scannedNameDisplay} vs ${alertNameDisplay})`
      );
      nameStatus = 'UNCERTAIN';
    } else {
      differences.push(`Medicine name differs (${scannedNameDisplay} vs ${alertNameDisplay})`);
      nameStatus = 'CONFLICTS';
    }

    comparisons.push({
      fieldName: 'Medicine Name',
      scannedValue: scannedNameDisplay || 'Not provided',
      alertValue: alertNameDisplay,
      status: nameStatus,
      note:
        nameStatus === 'MATCHES'
          ? 'Matches alert record'
          : nameStatus === 'MISSING'
            ? 'Missing on scan — verify label manually'
            : nameStatus === 'CONFLICTS'
              ? strengthConflicts
                ? 'Strength mismatch'
                : 'Name mismatch'
              : `Partial match (${Math.floor(nameSim * 100)}%)`,
    });

    // 3. Manufacturer comparison
    const scannedMaker = input.manufacturer.trim();
    const makerSim = BatchSimilarity.manufacturerSimilarity(scannedMaker, alert.manufacturer);
    let makerStatus: FieldStatus;
    if (!scannedMaker) {
      makerStatus = 'MISSING';
    } else if (makerSim >= 0.65) {
      makerStatus = 'MATCHES';
    } else {
      differences.push(`Manufacturer differs (${scannedMaker} vs ${alert.manufacturer})`);
      makerStatus = 'CONFLICTS';
    }

    comparisons.push({
      fieldName: 'Manufacturer',
      scannedValue: scannedMaker || 'Not provided',
      alertValue: alert.manufacturer,
      status: makerStatus,
      note:
        makerStatus === 'MATCHES'
          ? 'Matches alert record'
          : makerStatus === 'MISSING'
            ? 'Not provided'
            : 'Different manufacturer',
    });

    // 4. Expiry date comparison
    const scannedExpRaw = input.expiryDate.trim();
    let expStatus: FieldStatus;
    if (!scannedExpRaw || !alert.expiryDate.trim()) {
      expStatus = 'MISSING';
    } else if (!scannedExpNorm || !alertExpNorm) {
      differences.push(
        `Expiry date format could not be verified (${scannedExpRaw} vs ${alert.expiryDate})`
      );
      expStatus = 'UNCERTAIN';
    } else if (scannedExpNorm === alertExpNorm) {
      expStatus = 'MATCHES';
    } else {
      differences.push(
        `Expiry date differs (${TextNormalizer.formatYearMonthForDisplay(scannedExpNorm)} vs ${TextNormalizer.formatYearMonthForDisplay(alertExpNorm)})`
      );
      expStatus = 'CONFLICTS';
    }

    comparisons.push({
      fieldName: 'Expiry Date',
      scannedValue: scannedExpRaw
        ? TextNormalizer.formatYearMonthForDisplay(scannedExpRaw)
        : 'Not provided',
      alertValue: TextNormalizer.formatYearMonthForDisplay(alert.expiryDate),
      status: expStatus,
      note:
        expStatus === 'MATCHES'
          ? 'Matches alert record'
          : expStatus === 'MISSING'
            ? 'Not provided'
            : expStatus === 'CONFLICTS'
              ? 'Different expiry date'
              : 'Could not compare date format',
    });

    // Decision rules (strict safety bias: never emit MATCH on uncertainty or fuzzy-only!)
    const hasConflictOrUncertainty =
      nameStatus === 'CONFLICTS' ||
      nameStatus === 'UNCERTAIN' ||
      makerStatus === 'CONFLICTS' ||
      expStatus === 'CONFLICTS' ||
      expStatus === 'UNCERTAIN';

    const agreeingSecondaryCount =
      (makerStatus === 'MATCHES' ? 1 : 0) + (expStatus === 'MATCHES' ? 1 : 0);

    const isConfirmedExactMatch =
      isExactBatch &&
      !hasConflictOrUncertainty &&
      nameStatus === 'MATCHES' &&
      agreeingSecondaryCount >= 1;

    const outcome: VerificationOutcome = isConfirmedExactMatch ? 'MATCH' : 'NEAR_MATCH';

    let reasonSummary: string;
    if (outcome === 'MATCH') {
      reasonSummary = 'Exact batch match with agreeing medicine name and identifying details.';
    } else if (isExactBatch && hasConflictOrUncertainty) {
      reasonSummary =
        'Exact batch number matched, but identifying details conflict or need confirmation.';
    } else if (isExactBatch) {
      reasonSummary =
        'Exact batch number matched, but insufficient identifying details were provided to confirm automatically.';
    } else if (isConfusableExact) {
      reasonSummary =
        'Batch looks identical after OCR look-alike checks (0↔O, 1↔I, 5↔S, 8↔B). Manual verification required.';
    } else {
      reasonSummary = `Batch is closely similar (${editDistance} character difference) to a flagged alert. Manual verification required.`;
    }

    const overallScore =
      batchSim * 0.6 +
      nameSim * 0.25 +
      (makerStatus === 'MATCHES' ? 0.08 : 0.0) +
      (expStatus === 'MATCHES' ? 0.07 : 0.0);

    return {
      alert,
      outcome,
      isExactBatchMatch: isExactBatch,
      isConfusableBatchMatch: isConfusableExact,
      batchEditDistance: editDistance,
      batchSimilarity: batchSim,
      overallScore,
      reasonSummary,
      fieldComparisons: comparisons,
      differences,
    };
  }
}

export const defaultMatchingEngine = new MatchingEngine();
