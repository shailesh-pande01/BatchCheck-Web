const MONTH_MAP: Record<string, number> = {
  JAN: 1,
  JANUARY: 1,
  FEB: 2,
  FEBRUARY: 2,
  MAR: 3,
  MARCH: 3,
  APR: 4,
  APRIL: 4,
  MAY: 5,
  JUN: 6,
  JUNE: 6,
  JUL: 7,
  JULY: 7,
  AUG: 8,
  AUGUST: 8,
  SEP: 9,
  SEPT: 9,
  SEPTEMBER: 9,
  OCT: 10,
  OCTOBER: 10,
  NOV: 11,
  NOVEMBER: 11,
  DEC: 12,
  DECEMBER: 12,
};

const NOISE_WORDS = new Set([
  'TAB', 'TABS', 'TABLET', 'TABLETS',
  'CAP', 'CAPS', 'CAPSULE', 'CAPSULES',
  'SYP', 'SYRUP', 'INJ', 'INJECTION',
  'SUSP', 'SUSPENSION', 'DROPS', 'DROP',
  'ORAL', 'SOLUTION', 'SOL', 'CREAM', 'OINTMENT', 'GEL',
  'IP', 'BP', 'USP',
]);

const MANUFACTURER_NOISE = new Set([
  'PVT', 'LTD', 'LIMITED', 'PRIVATE', 'INC', 'LLP',
  'CO', 'COMPANY', 'CORP', 'CORPORATION', 'MFG', 'BY', 'MFD',
]);

function expandYear(rawYear: number): number {
  return rawYear >= 0 && rawYear <= 99 ? 2000 + rawYear : rawYear;
}

function formatYearMonth(year: number, month: number): string {
  if (year < 1990 || year > 2100 || month < 1 || month > 12) return '';
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

/**
 * Normalizes OCR-extracted and manually entered medicine pack text into deterministic,
 * comparison-safe representations for offline database lookup and matching.
 * Direct port of Android TextNormalizer.kt.
 */
export const TextNormalizer = {
  /**
   * Normalizes a batch number for exact comparison:
   * uppercase, trims, removes whitespace and common punctuation separators.
   */
  normalizeBatch(raw: string): string {
    return raw
      .trim()
      .toUpperCase()
      .replace(/[\s\-_./:;,#'"`()[\]]+/g, '');
  },

  /**
   * Converts visually confusable OCR characters to canonical digits:
   * O -> 0, I -> 1, S -> 5, B -> 8.
   *
   * IMPORTANT: This must NEVER be used to produce a MATCH verdict directly —
   * only to flag a possible NEAR MATCH requiring manual verification.
   */
  normalizeConfusableBatch(raw: string): string {
    const normalized = this.normalizeBatch(raw);
    let result = '';
    for (const ch of normalized) {
      if (ch === 'O') result += '0';
      else if (ch === 'I') result += '1';
      else if (ch === 'S') result += '5';
      else if (ch === 'B') result += '8';
      else result += ch;
    }
    return result;
  },

  /**
   * Returns true if the input batch number is valid for lookup (non-blank, >= 2 alphanumeric chars).
   */
  isValidBatch(raw: string): boolean {
    const normalized = this.normalizeBatch(raw);
    if (normalized.length < 2) return false;
    const alnumMatches = normalized.match(/[A-Z0-9]/g);
    return (alnumMatches?.length ?? 0) >= 2;
  },

  /**
   * Normalizes a medicine name by collapsing spaces, stripping punctuation, and uppercasing.
   */
  normalizeMedicineName(raw: string): string {
    return raw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  /**
   * Normalizes strength text (e.g. "500 MG" -> "500MG").
   */
  normalizeStrength(raw: string): string {
    return raw
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '')
      .replace(/[^A-Z0-9./]+/g, '');
  },

  /**
   * Returns core medicine name tokens excluding dosage form noise words and strength units.
   */
  coreMedicineTokens(raw: string): Set<string> {
    const normalized = this.normalizeMedicineName(raw);
    const tokens = normalized
      .split(' ')
      .filter(
        (token) =>
          token.length >= 2 &&
          !NOISE_WORDS.has(token) &&
          !/^\d+(MG|ML|MCG|GM|G|IU|KG|L)?$/.test(token) &&
          token !== 'MG' &&
          token !== 'ML' &&
          token !== 'MCG' &&
          token !== 'GM' &&
          token !== 'IU'
      );
    return new Set(tokens);
  },

  /**
   * Normalizes manufacturer name by removing punctuation and corporate suffixes.
   */
  normalizeManufacturer(raw: string): string {
    return raw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9\s]+/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 0 && !MANUFACTURER_NOISE.has(token))
      .join(' ');
  },

  /**
   * Normalizes common medicine manufacturing/expiry dates into `YYYY-MM`.
   */
  normalizeDateToYearMonth(raw: string): string {
    const text = raw.trim().toUpperCase();
    if (!text) return '';

    // YYYY-MM-DD or YYYY-MM
    let match = /^(\d{4})[\-/.\s](\d{1,2})(?:[\-/.\s]\d{1,2})?$/.exec(text);
    if (match) {
      return formatYearMonth(Number(match[1]), Number(match[2]));
    }

    // DD/MM/YYYY
    match = /^\d{1,2}[\-/.\s](\d{1,2})[\-/.\s](\d{4})$/.exec(text);
    if (match) {
      return formatYearMonth(Number(match[2]), Number(match[1]));
    }

    // MM/YYYY or MM/YY
    match = /^(\d{1,2})[\-/.\s](\d{2}|\d{4})$/.exec(text);
    if (match) {
      return formatYearMonth(expandYear(Number(match[2])), Number(match[1]));
    }

    // DD MMM YYYY or MMM YYYY or MMM-YY
    match = /^(?:\d{1,2}[\-/.\s]+)?([A-Z]{3,9})[\-/.\s]+(\d{2}|\d{4})$/.exec(text);
    if (match) {
      const month = MONTH_MAP[match[1]];
      if (!month) return '';
      return formatYearMonth(expandYear(Number(match[2])), month);
    }

    // YYYY MMM
    match = /^(\d{4})[\-/.\s]+([A-Z]{3,9})$/.exec(text);
    if (match) {
      const month = MONTH_MAP[match[2]];
      if (!month) return '';
      return formatYearMonth(Number(match[1]), month);
    }

    return '';
  },

  /**
   * Converts a `YYYY-MM` string to friendly `MM/YYYY` display format, or returns original.
   */
  formatYearMonthForDisplay(raw: string): string {
    const ym = this.normalizeDateToYearMonth(raw);
    if (!ym) return raw.trim() || '—';
    const parts = ym.split('-');
    return parts.length === 2 ? `${parts[1]}/${parts[0]}` : raw;
  },

  /**
   * Combines medicine name and optional strength cleanly for display.
   */
  combineMedicineDisplay(name: string, strength: string): string {
    const n = name.trim();
    const s = strength.trim();
    if (!s) return n;
    const normalizedName = n.toUpperCase().replace(/\s+/g, '');
    const normalizedStrength = s.toUpperCase().replace(/\s+/g, '');
    return normalizedName.includes(normalizedStrength) ? n : `${n} ${s}`.trim();
  },
};
