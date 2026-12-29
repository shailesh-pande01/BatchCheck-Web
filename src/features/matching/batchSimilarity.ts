import { TextNormalizer } from '../../utils/textNormalizer';

export interface ConfusionDetail {
  position: number;
  scannedChar: string;
  alertChar: string;
}

export function formatConfusionDetail(detail: ConfusionDetail): string {
  return `'${detail.scannedChar}' ↔ '${detail.alertChar}' (pos ${detail.position + 1})`;
}

/**
 * Pure TypeScript similarity utilities for OCR-resilient batch and metadata comparison.
 * Direct port of Android BatchSimilarity.kt.
 */
export const BatchSimilarity = {
  /**
   * Optimal String Alignment (restricted Damerau-Levenshtein) distance.
   * Captures substitutions, insertions, deletions, and adjacent character swaps.
   */
  damerauLevenshtein(a: string, b: string): number {
    if (a === b) return 0;
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;

    const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
      new Array<number>(b.length + 1).fill(0)
    );
    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let value = Math.min(
          Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
          dp[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          value = Math.min(value, dp[i - 2][j - 2] + 1);
        }
        dp[i][j] = value;
      }
    }
    return dp[a.length][b.length];
  },

  /**
   * Returns normalized string similarity in [0.0, 1.0].
   */
  similarityRatio(a: string, b: string): number {
    if (a.length === 0 && b.length === 0) return 1.0;
    if (a.length === 0 || b.length === 0) return 0.0;
    const maxLen = Math.max(a.length, b.length);
    return 1.0 - this.damerauLevenshtein(a, b) / maxLen;
  },

  /**
   * Detects specific OCR look-alike substitutions (0/O, 1/I, 5/S, 8/B) when lengths match.
   */
  findConfusablePairs(scannedNorm: string, alertNorm: string): ConfusionDetail[] {
    if (scannedNorm.length !== alertNorm.length) return [];
    const pairs: ConfusionDetail[] = [];
    for (let i = 0; i < scannedNorm.length; i++) {
      const s = scannedNorm[i];
      const a = alertNorm[i];
      if (s !== a && this.isConfusablePair(s, a)) {
        pairs.push({ position: i, scannedChar: s, alertChar: a });
      }
    }
    return pairs;
  },

  isConfusablePair(a: string, b: string): boolean {
    const upA = a.toUpperCase();
    const upB = b.toUpperCase();
    const key = [upA, upB].sort().join('');
    return key === '0O' || key === '1I' || key === '5S' || key === '8B';
  },

  /**
   * Computes medicine name similarity using both full normalized string and core drug tokens.
   */
  medicineNameSimilarity(scannedName: string, alertName: string): number {
    const normA = TextNormalizer.normalizeMedicineName(scannedName);
    const normB = TextNormalizer.normalizeMedicineName(alertName);
    if (!normA || !normB) return 0.0;
    if (normA === normB) return 1.0;

    const coreA = TextNormalizer.coreMedicineTokens(scannedName);
    const coreB = TextNormalizer.coreMedicineTokens(alertName);

    const stringSim = this.similarityRatio(normA, normB);
    if (coreA.size === 0 || coreB.size === 0) return stringSim;

    const sortedA = Array.from(coreA).sort().join(' ');
    const sortedB = Array.from(coreB).sort().join(' ');
    const coreStringSim = this.similarityRatio(sortedA, sortedB);

    let intersection = 0;
    for (const token of coreA) {
      if (coreB.has(token)) intersection++;
    }
    const union = coreA.size + coreB.size - intersection;
    const jaccard = union > 0 ? intersection / union : 0.0;

    const aInB = Array.from(coreA).every((token) => coreB.has(token));
    const bInA = Array.from(coreB).every((token) => coreA.has(token));
    const containsBoost = aInB || bInA ? 0.88 : 0.0;

    return Math.max(Math.max(stringSim, coreStringSim), Math.max(jaccard, containsBoost));
  },

  /**
   * Computes manufacturer similarity ignoring corporate suffixes (Pvt, Ltd, Inc, etc.).
   */
  manufacturerSimilarity(scannedMaker: string, alertMaker: string): number {
    const normA = TextNormalizer.normalizeManufacturer(scannedMaker);
    const normB = TextNormalizer.normalizeManufacturer(alertMaker);
    if (!normA || !normB) return 0.0;
    if (normA === normB) return 1.0;

    const tokensA = new Set(normA.split(' ').filter((t) => t.length >= 2));
    const tokensB = new Set(normB.split(' ').filter((t) => t.length >= 2));
    let jaccard = 0.0;
    if (tokensA.size > 0 && tokensB.size > 0) {
      let intersection = 0;
      for (const token of tokensA) {
        if (tokensB.has(token)) intersection++;
      }
      const union = tokensA.size + tokensB.size - intersection;
      jaccard = union > 0 ? intersection / union : 0.0;
    }

    const strSim = this.similarityRatio(normA, normB);
    return Math.max(strSim, jaccard);
  },

  /**
   * Extracts numeric+unit strength token from free text if present (e.g. "500MG").
   */
  extractNormalizedStrength(text: string): string {
    const match = /\b(\d+(?:\.\d+)?)\s*(MG|MCG|GM|G|ML|IU|L)\b/i.exec(text);
    if (!match) return '';
    const value = match[1];
    const unitRaw = match[2].toUpperCase();
    const unit = unitRaw === 'GM' ? 'G' : unitRaw;
    return `${value}${unit}`;
  },
};
