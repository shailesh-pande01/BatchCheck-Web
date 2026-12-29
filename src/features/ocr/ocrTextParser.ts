import { TextNormalizer } from '../../utils/textNormalizer';

export interface ParsedOcrFields {
  medicineName: string;
  strength: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  manufacturer: string;
  rawText: string;
  batchDetected: boolean;
}

const BATCH_LABEL_REGEX =
  /(?:\bbatch\s*(?:no\.?|num(?:ber)?|#)?|\bb[.\s/]*no\.?|\bl[.\s/]*no\.?|\blot\s*(?:no\.?|num(?:ber)?|#)?|\bbt\.?\s*no\.?|\bbn\b)\s*[:\-=#]?\s*(.*)$/i;

const BATCH_TOKEN_REGEX = /^[A-Z0-9][A-Z0-9\-/]{2,19}$/;

const MFG_LABEL_REGEX =
  /(?:\bmfg\.?\s*(?:date|dt\.?)?|\bmfd\.?\s*(?:date|dt\.?)?|\bmanuf(?:acturing)?\.?\s*(?:date|dt\.?)?|\bdom\b|\bp\.?\s*date\b)\s*[:\-=#.]?\s*(.*)$/i;

const EXP_LABEL_REGEX =
  /(?:\bexp(?:iry)?\.?\s*(?:date|dt\.?)?|\buse\s*before|\bbest\s*before|\be\.?\s*d\.?)\s*[:\-=#.]?\s*(.*)$/i;

const DATE_EXTRACT_REGEX =
  /(\d{4}[\-/.\s]\d{1,2}(?:[\-/.\s]\d{1,2})?|\d{1,2}[\-/.\s]\d{1,2}[\-/.\s]\d{4}|\d{1,2}[\-/.\s]\d{2,4}|(?:\d{1,2}[\-/.\s]+)?(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC)[A-Z]*[\-/.\s]+\d{2,4})/gi;

const STRENGTH_REGEX = /\b(\d+(?:\.\d+)?\s*(?:mg|mcg|gm|g|ml|iu|%|l))\b/i;

const MANUFACTURER_PREFIX_REGEX =
  /^(?:mfd\.?\s*by|mfg\.?\s*by|manufactured\s*by|marketed\s*by|mfg\.?\s*in\s*india\s*by)\s*[:\-]?\s*(.+)$/i;

const MANUFACTURER_KEYWORDS = [
  'PHARMA', 'PHARMACEUTICAL', 'LABORATOR', 'LABS', 'REMEDIES',
  'HEALTHCARE', 'FORMULATION', 'BIOSCIENCE', 'BIOCARE', 'BIOLAB',
  'LIFESCIENCE', 'PVT', 'LTD', 'LIMITED', 'INDUSTRIES',
];

const NON_BATCH_WORDS = new Set([
  'MRP', 'RS', 'INR', 'INCL', 'TAX', 'TAXES', 'PRICE', 'TAB', 'TABLET', 'CAP', 'CAPSULE',
  'SYRUP', 'INJ', 'MFG', 'MFD', 'EXP', 'EXPIRY', 'DATE', 'QTY', 'PACK', 'STRIPS', 'STORE',
  'COOL', 'DRY', 'PLACE', 'KEEP', 'REACH', 'CHILDREN', 'SCHEDULE', 'CAUTION', 'WARNING',
  'LIC', 'ML', 'MG', 'GM', 'MCG', 'FOR', 'USE', 'ONLY', 'ORAL', 'NOT', 'INDIA', 'BY',
  'NO', 'NUMBER', 'BATCH', 'LOT', 'ALL', 'OF', 'PER', 'RS.', 'INCL.',
]);

const DOSAGE_KEYWORDS = [
  'TAB', 'TABLET', 'CAP', 'CAPSULE', 'SYRUP', 'SYP', 'INJECTION', 'INJ',
  'SUSPENSION', 'SUSP', 'DROPS', 'CREAM', 'OINTMENT', 'GEL', 'SOLUTION',
];

const IGNORE_NAME_PREFIXES = [
  'M.R.P', 'MRP', 'MFG', 'MFD', 'EXP', 'B.NO', 'BATCH', 'LOT', 'LIC',
  'DL NO', 'M.L.', 'STORE', 'KEEP ', 'CAUTION', 'WARNING', 'SCHEDULE',
  'DOSAGE', 'COMPOSITION', 'EACH ', 'RS.', 'FOR EXTERNAL', 'NOT FOR', 'MARKETED', 'MFD.',
];

function trimTokenEdges(token: string): string {
  return token.replace(/^[.:;,#-]+|[.:;,#-]+$/g, '');
}

function pickBatchToken(segment: string): string {
  if (!segment.trim()) return '';
  const cutAtNextLabel =
    segment
      .split(/\b(?:mfg|mfd|exp|expiry|m\.r\.p|mrp|rs\.?|use\s*before|date)\b/i)[0]
      ?.trim() ?? '';

  const tokens = cutAtNextLabel
    .toUpperCase()
    .split(/[\s,;:]+/)
    .map(trimTokenEdges)
    .filter((t) => t.length > 0);

  for (const token of tokens) {
    if (NON_BATCH_WORDS.has(token)) continue;
    if (/^\d{1,2}\/\d{2,4}$/.test(token)) continue; // skip date
    if (/^\d+(?:\.\d+)?(MG|ML|GM|G|MCG)$/.test(token)) continue; // skip strength
    if (BATCH_TOKEN_REGEX.test(token) && /[A-Z0-9]/.test(token)) {
      const normalized = TextNormalizer.normalizeBatch(token);
      if (normalized.length >= 3 && (/\d/.test(normalized) || normalized.length >= 5)) {
        return normalized;
      }
    }
  }
  return '';
}

function extractBatch(lines: string[]): string {
  for (let i = 0; i < lines.length; i++) {
    const match = BATCH_LABEL_REGEX.exec(lines[i]);
    if (!match) continue;
    const remainder = (match[1] ?? '').trim();

    const fromSameLine = pickBatchToken(remainder);
    if (fromSameLine) return fromSameLine;

    if (i + 1 < lines.length) {
      const nextLine = lines[i + 1];
      if (!MFG_LABEL_REGEX.test(nextLine) && !EXP_LABEL_REGEX.test(nextLine)) {
        const fromNextLine = pickBatchToken(nextLine);
        if (fromNextLine) return fromNextLine;
      }
    }
  }
  return '';
}

function extractFirstDate(segment: string): string | null {
  DATE_EXTRACT_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = DATE_EXTRACT_REGEX.exec(segment)) !== null) {
    const normalized = TextNormalizer.normalizeDateToYearMonth(match[1]);
    if (normalized) {
      return TextNormalizer.formatYearMonthForDisplay(normalized);
    }
  }
  return null;
}

function extractDate(lines: string[], labelRegex: RegExp): string {
  for (let i = 0; i < lines.length; i++) {
    const match = labelRegex.exec(lines[i]);
    if (!match) continue;
    const remainder = (match[1] ?? '').trim();

    const sameLine = extractFirstDate(remainder);
    if (sameLine) return sameLine;

    if (i + 1 < lines.length) {
      const nextLine = extractFirstDate(lines[i + 1]);
      if (nextLine) return nextLine;
    }
  }
  return '';
}

function extractManufacturer(lines: string[]): string {
  for (let i = 0; i < lines.length; i++) {
    const prefixMatch = MANUFACTURER_PREFIX_REGEX.exec(lines[i]);
    if (prefixMatch) {
      const candidate = (prefixMatch[1] ?? '').trim();
      if (candidate.length >= 3) return candidate;
      if (i + 1 < lines.length) return lines[i + 1].trim();
    }
  }

  for (const line of lines) {
    const upper = line.toUpperCase();
    if (
      BATCH_LABEL_REGEX.test(line) ||
      MFG_LABEL_REGEX.test(line) ||
      EXP_LABEL_REGEX.test(line)
    ) {
      continue;
    }
    if (MANUFACTURER_KEYWORDS.some((kw) => upper.includes(kw))) {
      return line.trim();
    }
  }
  return '';
}

function extractMedicineAndStrength(
  lines: string[],
  detectedManufacturer: string
): { medicineName: string; strength: string } {
  let bestLine = '';
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const upper = line.toUpperCase();
    if (
      detectedManufacturer &&
      line.toLowerCase() === detectedManufacturer.toLowerCase()
    ) {
      continue;
    }
    if (IGNORE_NAME_PREFIXES.some((prefix) => upper.startsWith(prefix))) continue;
    if (BATCH_LABEL_REGEX.test(line)) continue;
    if (MFG_LABEL_REGEX.test(line)) continue;
    if (EXP_LABEL_REGEX.test(line)) continue;
    if (line.length < 3 || upper === 'RX') continue;
    if ((line.match(/[A-Za-z]/g)?.length ?? 0) < 3) continue;

    let score = 0;
    if (index <= 2) score += 3;
    if (DOSAGE_KEYWORDS.some((kw) => upper.includes(kw))) score += 5;
    if (STRENGTH_REGEX.test(line)) score += 4;
    if (/^[A-Z0-9\s\-(). /]+$/.test(upper)) score += 1;
    if (line.length > 48) score -= 3;

    if (score > bestScore) {
      bestScore = score;
      bestLine = line;
    }
  }

  if (!bestLine) return { medicineName: '', strength: '' };

  const strengthMatch = STRENGTH_REGEX.exec(bestLine);
  const strength = strengthMatch ? strengthMatch[1].trim().replace(/\s+/g, ' ') : '';
  const cleanName = strengthMatch
    ? (bestLine.slice(0, strengthMatch.index) + bestLine.slice(strengthMatch.index + strengthMatch[0].length))
        .replace(/\s+/g, ' ')
        .replace(/^[\s\-.,/]+|[\s\-.,/]+$/g, '')
    : bestLine.trim();

  return { medicineName: cleanName, strength };
}

/**
 * Rule-based parser that extracts medicine name, strength, batch/lot number, MFG, EXP,
 * and manufacturer from raw on-device OCR text lines.
 * Direct port of Android OcrTextParser.kt. Avoids blindly picking the first number.
 */
export const OcrTextParser = {
  parse(rawText: string): ParsedOcrFields {
    const lines = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .map((line) => line.trim().replace(/\s+/g, ' '))
      .filter((line) => line.length > 0);

    if (lines.length === 0) {
      return {
        medicineName: '',
        strength: '',
        batchNumber: '',
        manufacturingDate: '',
        expiryDate: '',
        manufacturer: '',
        rawText,
        batchDetected: false,
      };
    }

    const batchNumber = extractBatch(lines);
    const manufacturingDate = extractDate(lines, MFG_LABEL_REGEX);
    const expiryDate = extractDate(lines, EXP_LABEL_REGEX);
    const manufacturer = extractManufacturer(lines);
    const { medicineName, strength } = extractMedicineAndStrength(lines, manufacturer);

    return {
      medicineName,
      strength,
      batchNumber,
      manufacturingDate,
      expiryDate,
      manufacturer,
      rawText,
      batchDetected: batchNumber.length > 0,
    };
  },

  mergeParsed(primary: ParsedOcrFields, secondary: ParsedOcrFields): ParsedOcrFields {
    const batchNumber = primary.batchNumber || secondary.batchNumber;
    const rawCombined = !primary.rawText
      ? secondary.rawText
      : !secondary.rawText
        ? primary.rawText
        : secondary.rawText.length > primary.rawText.length
          ? secondary.rawText
          : primary.rawText;

    return {
      medicineName: primary.medicineName || secondary.medicineName,
      strength: primary.strength || secondary.strength,
      batchNumber,
      manufacturingDate: primary.manufacturingDate || secondary.manufacturingDate,
      expiryDate: primary.expiryDate || secondary.expiryDate,
      manufacturer: primary.manufacturer || secondary.manufacturer,
      rawText: rawCombined,
      batchDetected: batchNumber.length > 0,
    };
  },
};
