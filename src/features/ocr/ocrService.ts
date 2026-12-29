import { createWorker, type Worker } from 'tesseract.js';
import {
  cropToGuideBox,
  enhanceContrastForFoil,
  loadImageElement,
  scaleCanvasForOcr,
} from './imagePreprocessor';
import { OcrTextParser, ParsedOcrFields } from './ocrTextParser';

export type OcrLanguage = 'eng' | 'hin' | 'mar';

export interface OcrProgressUpdate {
  stage: string;
  progress: number; // 0..1
}

/**
 * 100% offline browser OCR service backed by Tesseract.js Web Worker + locally bundled
 * WebAssembly core & traineddata files served from /ocr/ (ZERO external CDN calls).
 */
class OfflineOcrService {
  private worker: Worker | null = null;
  private activeLang: OcrLanguage | null = null;
  private initPromise: Promise<Worker> | null = null;

  private async getWorker(
    lang: OcrLanguage,
    onProgress?: (update: OcrProgressUpdate) => void
  ): Promise<Worker> {
    if (this.worker && this.activeLang === lang) {
      return this.worker;
    }

    if (this.worker && this.activeLang !== lang) {
      await this.terminate();
    }

    if (!this.initPromise) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const langSpec = lang === 'eng' ? 'eng' : `eng+${lang}`;

      this.initPromise = (async () => {
        onProgress?.({ stage: 'Loading offline OCR engine…', progress: 0.1 });
        const worker = await createWorker(langSpec, 1, {
          workerPath: `${origin}/ocr/worker.min.js`,
          corePath: `${origin}/ocr/core/tesseract-core-lstm.wasm.js`,
          langPath: `${origin}/ocr/lang`,
          workerBlobURL: false,
          gzip: true,
          cacheMethod: 'write',
          logger: (msg) => {
            if (msg.status === 'recognizing text') {
              onProgress?.({
                stage: 'Recognizing medicine label text…',
                progress: 0.3 + msg.progress * 0.65,
              });
            } else if (msg.status) {
              onProgress?.({ stage: msg.status, progress: Math.min(0.3, msg.progress * 0.3) });
            }
          },
        });
        this.worker = worker;
        this.activeLang = lang;
        return worker;
      })().catch((err) => {
        this.initPromise = null;
        throw err;
      });
    }

    return this.initPromise;
  }

  /**
   * Executes the 3-pass OCR workflow matching Android MedicineOcrProcessor.kt:
   * 1. Guide-box cropped region (fast, suppresses table clutter)
   * 2. Contrast-enhanced grayscale crop (foil glare / dot-matrix print)
   * 3. Full image frame fallback (if batch or medicine name was outside guide box)
   */
  async recognizeMedicinePack(
    source: HTMLCanvasElement | Blob | File,
    lang: OcrLanguage = 'eng',
    onProgress?: (update: OcrProgressUpdate) => void,
    skipCrop = false
  ): Promise<ParsedOcrFields> {
    const baseCanvas =
      source instanceof HTMLCanvasElement
        ? scaleCanvasForOcr(source)
        : scaleCanvasForOcr(await loadImageElement(source));

    const worker = await this.getWorker(lang, onProgress);

    // Pass 1: Cropped guide region (for live camera frames) or full image (for gallery uploads)
    const primaryCanvas = skipCrop ? baseCanvas : cropToGuideBox(baseCanvas);
    onProgress?.({ stage: 'Pass 1/3: Scanning label text…', progress: 0.25 });
    const pass1 = await worker.recognize(primaryCanvas);
    const parsed1 = OcrTextParser.parse(pass1.data.text || '');

    if (parsed1.batchDetected && parsed1.medicineName) {
      onProgress?.({ stage: 'Complete', progress: 1 });
      return parsed1;
    }

    // Pass 2: Contrast-enhanced grayscale for reflective foil & dot-matrix ink
    onProgress?.({ stage: 'Pass 2/3: Enhancing glare & contrast…', progress: 0.55 });
    const enhancedCanvas = enhanceContrastForFoil(primaryCanvas);
    const pass2 = await worker.recognize(enhancedCanvas);
    const parsed2 = OcrTextParser.parse(pass2.data.text || '');

    const bestSoFar = OcrTextParser.mergeParsed(parsed1, parsed2);
    if (bestSoFar.batchDetected && bestSoFar.medicineName) {
      onProgress?.({ stage: 'Complete', progress: 1 });
      return bestSoFar;
    }

    // Pass 3: Full captured frame fallback
    if (!skipCrop) {
      onProgress?.({ stage: 'Pass 3/3: Checking full image frame…', progress: 0.8 });
      const pass3 = await worker.recognize(baseCanvas);
      const parsed3 = OcrTextParser.parse(pass3.data.text || '');
      onProgress?.({ stage: 'Complete', progress: 1 });
      return OcrTextParser.mergeParsed(bestSoFar, parsed3);
    }

    onProgress?.({ stage: 'Complete', progress: 1 });
    return bestSoFar;
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      try {
        await this.worker.terminate();
      } catch {
        // Ignore termination failures
      }
      this.worker = null;
      this.activeLang = null;
      this.initPromise = null;
    }
  }
}

export const offlineOcrService = new OfflineOcrService();
