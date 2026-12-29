/**
 * Browser Canvas equivalent of Android ImagePreprocessor.kt.
 * Crops to the central scanning guide box, scales large images for responsive WASM OCR,
 * and generates a glare-dampened grayscale contrast pass for shiny foil strips & dot-matrix ink.
 */
export function loadImageElement(source: Blob | File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let objectUrl: string | null = null;

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };

    if (typeof source === 'string') {
      img.src = source;
    } else {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    }
  });
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function scaleCanvasForOcr(
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement,
  maxDimension = 1600
): HTMLCanvasElement {
  const srcW =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
        ? source.naturalWidth || source.width
        : source.width;
  const srcH =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
        ? source.naturalHeight || source.height
        : source.height;

  const largest = Math.max(srcW, srcH);
  const scale = largest > maxDimension ? maxDimension / largest : 1;
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = createCanvas(targetW, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas;
}

export function cropToGuideBox(
  source: HTMLCanvasElement,
  widthFraction = 0.88,
  heightFraction = 0.44
): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const cropW = Math.min(w, Math.max(Math.min(w, 120), Math.round(w * widthFraction)));
  const cropH = Math.min(h, Math.max(Math.min(h, 90), Math.round(h * heightFraction)));
  const left = Math.max(0, Math.round((w - cropW) / 2));
  const top = Math.max(0, Math.round((h - cropH) / 2));

  const canvas = createCanvas(cropW, cropH);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(source, left, top, cropW, cropH, 0, 0, cropW, cropH);
  return canvas;
}

/**
 * Grayscale + moderate contrast boost & highlight dampening to help read dot-matrix
 * ink on reflective aluminium blister foil (matches Android contrast=1.45, brightness=-28).
 */
export function enhanceContrastForFoil(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(source, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const contrast = 1.45;
  const brightness = -28;

  for (let i = 0; i < data.length; i += 4) {
    // ITU-R BT.709 luminance grayscale
    const gray = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    const adjusted = Math.max(0, Math.min(255, gray * contrast + brightness));
    data[i] = adjusted;
    data[i + 1] = adjusted;
    data[i + 2] = adjusted;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}
