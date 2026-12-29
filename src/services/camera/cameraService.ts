export interface CameraSession {
  stream: MediaStream;
  track: MediaStreamTrack | null;
  hasTorch: boolean;
  facingMode: 'environment' | 'user';
}

export function isSecureCameraContext(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  );
}

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  );
}

export async function startCameraStream(
  facingMode: 'environment' | 'user' = 'environment'
): Promise<CameraSession> {
  if (!isSecureCameraContext()) {
    throw new Error(
      'Camera access requires HTTPS or localhost. Use the image upload option or manual entry instead.'
    );
  }
  if (!isCameraSupported()) {
    throw new Error(
      'This browser does not support live camera capture. Use the image upload option or manual entry.'
    );
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    });
  } catch (err) {
    // Fallback to relaxed constraint if ideal resolution or facingMode isn't supported
    if (err instanceof DOMException && err.name === 'OverconstrainedError') {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true,
      });
    } else {
      throw err;
    }
  }

  const track = stream.getVideoTracks()[0] ?? null;
  let hasTorch = false;
  if (track && typeof track.getCapabilities === 'function') {
    try {
      const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
      hasTorch = Boolean(caps.torch);
    } catch {
      hasTorch = false;
    }
  }

  return { stream, track, hasTorch, facingMode };
}

export async function setTorchEnabled(
  track: MediaStreamTrack | null,
  enabled: boolean
): Promise<boolean> {
  if (!track || typeof track.applyConstraints !== 'function') return false;
  try {
    await track.applyConstraints({
      advanced: [{ torch: enabled } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore stop failures during teardown
    }
  });
}

export function captureVideoFrameToCanvas(video: HTMLVideoElement): HTMLCanvasElement {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) {
    throw new Error('Camera video stream is not ready yet. Please wait a moment and retry.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas for frame capture.');
  ctx.drawImage(video, 0, 0, width, height);
  return canvas;
}
