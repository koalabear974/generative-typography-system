import type p5 from 'p5';
import GIF from 'gif.js';

const SPECIAL_CHARS = [
  ...'/////----___...~~~****'.split(''),
  '!','@','#','$','%','&','(',')','+','[',']','{','}','|',';',':','?','=',',',
];
const ALPHA_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.split('');

export const randomizeText = (length?: number): string => {
  const len = length ?? (4 + Math.floor(Math.random() * 6));
  return Array.from({ length: len }, () =>
    Math.random() < 0.72 ? SPECIAL_CHARS[Math.floor(Math.random() * SPECIAL_CHARS.length)]
                         : ALPHA_CHARS[Math.floor(Math.random() * ALPHA_CHARS.length)]
  ).join('');
};

// Persistent settings via localStorage
const SETTINGS_KEY_PREFIX = 'sketch-settings-';

/**
 * Create a settings object that auto-saves to localStorage on every change.
 * Loads previously saved values on creation, falling back to defaults.
 */
export const createPersistentSettings = <T extends Record<string, unknown>>(
  sketchId: string,
  defaults: T
): T => {
  let saved: Partial<T> = {};
  try {
    const stored = localStorage.getItem(SETTINGS_KEY_PREFIX + sketchId);
    if (stored) {
      saved = JSON.parse(stored);
    }
  } catch {
    // ignore corrupt data
  }

  // Merge: only apply saved values whose key exists in defaults and type matches
  const merged = { ...defaults } as Record<string, unknown>;
  for (const key of Object.keys(defaults)) {
    if (key in saved && typeof (saved as Record<string, unknown>)[key] === typeof (defaults as Record<string, unknown>)[key]) {
      merged[key] = (saved as Record<string, unknown>)[key];
    }
  }

  let saving = false;
  return new Proxy(merged as T, {
    set(target, prop, value) {
      const result = Reflect.set(target, prop, value);
      if (!saving) {
        saving = true;
        try {
          localStorage.setItem(SETTINGS_KEY_PREFIX + sketchId, JSON.stringify(target));
        } catch {
          // storage full or unavailable
        }
        saving = false;
      }
      return result;
    },
  });
};

// FPS counter toggle state
let showFpsCounter = false;

export const getShowFps = (): boolean => showFpsCounter;
export const setShowFps = (show: boolean): void => { showFpsCounter = show; };

// Video capture state
let mediaRecorder: MediaRecorder | null = null;
let gifEncoder: GIF | null = null;
let gifCaptureInterval: number | null = null;
let recordedChunks: Blob[] = [];
let isCapturing = false;
let isRendering = false;
let captureStartTime = 0;
let captureDuration = 0;
let captureFilename = 'video';
let captureOnComplete: (() => void) | undefined;
let currentCaptureFormat: string = 'webm';

// Font options - IBM Plex Mono loaded separately
export const FONTS = [
  'IBM Plex Mono',
  'MNKY Klaus',
  'monospace',
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Verdana',
  'Impact',
  'Comic Sans MS',
  'Trebuchet MS',
  'Arial Black',
  'Palatino',
  'Lucida Console',
  'sans-serif',
  'serif',
];

// Resolution presets: [width, height, label] - 0,0 means fullscreen
export const RESOLUTIONS: [number, number, string][] = [
  // Dynamic
  [0, 0, 'Fullscreen'],
  // Square
  [512, 512, '512x512'],
  [800, 800, '800x800'],
  [1024, 1024, '1024x1024'],
  [1080, 1080, '1080x1080 (Instagram)'],
  [2048, 2048, '2048x2048'],
  // HD
  [1280, 720, '1280x720 (HD)'],
  [1920, 1080, '1920x1080 (Full HD)'],
  [2560, 1440, '2560x1440 (2K)'],
  [3840, 2160, '3840x2160 (4K)'],
  // Social
  [1200, 630, '1200x630 (Facebook)'],
  [1500, 500, '1500x500 (Twitter Header)'],
  [1080, 1920, '1080x1920 (Story)'],
  // Web/Device
  [1728, 1117, '1728x1117 (Website Hero)'],
  [3456, 2234, '3456x2234 (Website Hero x2)'],
  [834, 1194, '834x1194 (Tablet)'],
  [1668, 2388, '1668x2388 (Tablet x2)'],
  [393, 852, '393x852 (Phone)'],
  [786, 1704, '786x1704 (Phone x2)'],
  // Print
  [2480, 3508, 'A4 (300dpi)'],
  [3508, 4961, 'A3 (300dpi)'],
];

export const RESOLUTION_LABELS = RESOLUTIONS.map(r => r[2]);

// Padding for QuickSettings panel
export const QS_PANEL_WIDTH = 220;
export const QS_PANEL_MARGIN = 40;

/**
 * Check if resolution is fullscreen (0,0)
 */
export const isFullscreen = (resolutionIndex: number): boolean => {
  const [w, h] = RESOLUTIONS[resolutionIndex];
  return w === 0 || h === 0;
};

/**
 * Get target size for a resolution, accounting for fullscreen
 */
export const getTargetSize = (
  resolutionIndex: number,
  containerWidth: number,
  containerHeight: number
): { width: number; height: number } => {
  const [w, h] = RESOLUTIONS[resolutionIndex];
  if (w === 0 || h === 0) {
    // Fullscreen - use 100% of container
    return {
      width: containerWidth,
      height: containerHeight,
    };
  }
  return { width: w, height: h };
};

/**
 * Calculate display scale to fit canvas in container
 */
export const getDisplayScale = (
  resolutionIndex: number,
  targetWidth: number,
  targetHeight: number,
  containerWidth: number,
  containerHeight: number
): number => {
  if (isFullscreen(resolutionIndex)) {
    return 1;
  }
  const maxW = fullViewActive ? containerWidth : containerWidth - QS_PANEL_WIDTH;
  const maxH = fullViewActive ? containerHeight : containerHeight - QS_PANEL_MARGIN;
  return Math.min(maxW / targetWidth, maxH / targetHeight, 1);
};

/**
 * Update canvas size based on resolution settings
 */
export const updateCanvasSize = (
  p: p5,
  resolutionIndex: number,
  containerWidth: number,
  containerHeight: number
): number => {
  const { width, height } = getTargetSize(resolutionIndex, containerWidth, containerHeight);
  const displayScale = getDisplayScale(resolutionIndex, width, height, containerWidth, containerHeight);

  if (isFullscreen(resolutionIndex)) {
    p.resizeCanvas(width, height);
  } else {
    p.resizeCanvas(width * displayScale, height * displayScale);
  }

  return displayScale;
};

/**
 * Save canvas at full resolution using an offscreen graphics buffer
 */
export const saveAtFullResolution = (
  p: p5,
  resolutionIndex: number,
  containerWidth: number,
  containerHeight: number,
  renderScene: (g: p5 | p5.Graphics, w: number, h: number) => void,
  filename: string = 'sketch'
): void => {
  const { width, height } = getTargetSize(resolutionIndex, containerWidth, containerHeight);
  const pg = p.createGraphics(width, height);
  renderScene(pg, width, height);
  p.save(pg, filename, 'png');
  pg.remove();
};

/**
 * Video capture duration options in seconds
 */
export const VIDEO_DURATIONS = [3, 5, 10, 15, 30, 60];
export const VIDEO_DURATION_LABELS = VIDEO_DURATIONS.map(d => `${d}s`);

/**
 * Video format options
 * Note: Only GIF supports transparency. WebM via MediaRecorder doesn't preserve alpha channel.
 */
export const VIDEO_FORMATS = [
  { label: 'WebM', mimeType: 'video/webm', extension: 'webm', type: 'video' },
  { label: 'WebM (VP9)', mimeType: 'video/webm;codecs=vp9', extension: 'webm', type: 'video' },
  { label: 'GIF (alpha)', mimeType: 'image/gif', extension: 'gif', type: 'gif' },
];
export const VIDEO_FORMAT_LABELS = VIDEO_FORMATS.map(f => f.label);

/**
 * FPS options for GIF export
 */
export const GIF_FPS_OPTIONS = [10, 15, 20, 30, 60];
export const GIF_FPS_LABELS = GIF_FPS_OPTIONS.map(f => `${f} fps`);

/**
 * Check if video capture is currently active
 */
export const isVideoCapturing = (): boolean => isCapturing;

/**
 * Check if GIF is currently rendering
 */
export const isGifRendering = (): boolean => isRendering;

/**
 * Get current capture progress (0-1)
 */
export const getCaptureProgress = (): number => {
  if (!isCapturing || captureDuration === 0) return 0;
  const elapsed = (Date.now() - captureStartTime) / 1000;
  return Math.min(elapsed / captureDuration, 1);
};

/**
 * Get remaining capture time in seconds
 */
export const getCaptureTimeRemaining = (): number => {
  if (!isCapturing || captureDuration === 0) return 0;
  const elapsed = (Date.now() - captureStartTime) / 1000;
  return Math.max(captureDuration - elapsed, 0);
};

/**
 * Start GIF capture
 */
const startGifCapture = (
  canvas: HTMLCanvasElement,
  durationSeconds: number,
  fps: number,
  filename: string,
  transparent: boolean = false
): void => {
  const delay = 1000 / fps;

  // GIF transparency: use null as transparent color
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gifOptions: any = {
    workers: 2,
    quality: 10,
    width: canvas.width,
    height: canvas.height,
    workerScript: '/gif.worker.js',
  };

  if (transparent) {
    gifOptions.transparent = 'rgba(0,0,0,0)';
  }

  gifEncoder = new GIF(gifOptions);

  gifEncoder.on('finished', (blob: Blob) => {
    isRendering = false;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.gif`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (captureOnComplete) {
      captureOnComplete();
    }

    console.log('GIF capture saved');
  });

  // Capture frames at the specified interval
  gifCaptureInterval = window.setInterval(() => {
    if (gifEncoder && isCapturing) {
      gifEncoder.addFrame(canvas, { copy: true, delay });
    }
  }, delay);

  // Auto-stop after duration
  setTimeout(() => {
    if (isCapturing && currentCaptureFormat === 'gif') {
      stopVideoCapture();
    }
  }, durationSeconds * 1000);

  console.log(`Started GIF capture: ${durationSeconds}s at ${fps}fps`);
};

/**
 * Start video capture using MediaRecorder API or GIF encoder
 */
export const startVideoCapture = (
  canvas: HTMLCanvasElement,
  durationSeconds: number,
  formatIndex: number = 0,
  gifFpsIndex: number = 1,
  filename: string = 'video',
  onComplete?: () => void,
  transparent: boolean = false
): void => {
  if (isCapturing || isRendering) {
    console.warn('Video capture or rendering already in progress');
    return;
  }

  // Get format from index, with fallback
  const format = VIDEO_FORMATS[formatIndex] || VIDEO_FORMATS[0];

  isCapturing = true;
  captureStartTime = Date.now();
  captureDuration = durationSeconds;
  captureFilename = filename;
  captureOnComplete = onComplete;
  currentCaptureFormat = format.type;

  // Handle GIF separately
  if (format.type === 'gif') {
    const fps = GIF_FPS_OPTIONS[gifFpsIndex] || 15;
    startGifCapture(canvas, durationSeconds, fps, filename, transparent);
    return;
  }

  // Get canvas stream at 60fps for video
  const stream = canvas.captureStream(60);

  // Check if the requested format is supported, fallback to basic webm
  let mimeType = format.mimeType;
  let extension = format.extension;

  if (!MediaRecorder.isTypeSupported(mimeType)) {
    console.warn(`Format ${mimeType} not supported, falling back to video/webm`);
    mimeType = 'video/webm';
    extension = 'webm';
  }

  mediaRecorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8000000, // 8 Mbps for good quality
  });

  recordedChunks = [];

  // Store extension for use in onstop
  const fileExtension = extension;

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: mimeType });
    const url = URL.createObjectURL(blob);

    // Create download link and trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = `${captureFilename}.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Cleanup
    URL.revokeObjectURL(url);
    recordedChunks = [];

    if (captureOnComplete) {
      captureOnComplete();
    }

    console.log('Video capture saved');
  };

  mediaRecorder.start(100); // Collect data every 100ms

  // Auto-stop after duration
  setTimeout(() => {
    if (isCapturing && currentCaptureFormat !== 'gif') {
      stopVideoCapture();
    }
  }, durationSeconds * 1000);

  console.log(`Started video capture: ${durationSeconds}s (${format.label})`);
};

/**
 * Stop video capture and save the file
 */
// Full view state
let fullViewActive = false;
let fullViewExitButton: HTMLButtonElement | null = null;
let fullViewOriginalStyles: { [key: string]: string } | null = null;

export const isFullView = (): boolean => fullViewActive;

/**
 * Toggle 100% full view mode.
 * Hides all UI chrome and shows canvas only with a floating exit button.
 */
export const toggleFullView = (
  container: HTMLElement,
  p: p5,
  settings: { resolution: number },
  setDisplayScale: (scale: number) => void
): void => {
  if (fullViewActive) {
    exitFullView(container, p, settings, setDisplayScale);
  } else {
    enterFullView(container, p, settings, setDisplayScale);
  }
};

const enterFullView = (
  container: HTMLElement,
  p: p5,
  settings: { resolution: number },
  setDisplayScale: (scale: number) => void
): void => {
  fullViewActive = true;

  // Save original container styles
  fullViewOriginalStyles = {
    position: container.style.position,
    top: container.style.top,
    left: container.style.left,
    width: container.style.width,
    height: container.style.height,
    zIndex: container.style.zIndex,
  };

  // Make container fill the viewport
  container.style.position = 'fixed';
  container.style.top = '0';
  container.style.left = '0';
  container.style.width = '100vw';
  container.style.height = '100vh';
  container.style.zIndex = '9999';

  // Hide all QuickSettings panels inside the container
  const qsPanels = container.querySelectorAll('.qs_main');
  qsPanels.forEach((panel) => {
    (panel as HTMLElement).style.display = 'none';
  });

  // Resize canvas to fill screen
  setTimeout(() => {
    setDisplayScale(updateCanvasSize(p, settings.resolution, window.innerWidth, window.innerHeight));
  }, 50);

  // Create floating exit button
  fullViewExitButton = document.createElement('button');
  fullViewExitButton.textContent = 'Exit Full View';
  Object.assign(fullViewExitButton.style, {
    position: 'fixed',
    top: '16px',
    right: '16px',
    zIndex: '10000',
    padding: '8px 16px',
    background: 'rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(8px)',
    color: '#fff',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontFamily: 'system-ui, sans-serif',
    transition: 'opacity 0.2s',
    opacity: '0.6',
  });
  fullViewExitButton.addEventListener('mouseenter', () => {
    if (fullViewExitButton) fullViewExitButton.style.opacity = '1';
  });
  fullViewExitButton.addEventListener('mouseleave', () => {
    if (fullViewExitButton) fullViewExitButton.style.opacity = '0.6';
  });
  fullViewExitButton.addEventListener('click', () => {
    exitFullView(container, p, settings, setDisplayScale);
  });
  document.body.appendChild(fullViewExitButton);
};

const exitFullView = (
  container: HTMLElement,
  p: p5,
  settings: { resolution: number },
  setDisplayScale: (scale: number) => void
): void => {
  fullViewActive = false;

  // Restore container styles
  if (fullViewOriginalStyles) {
    container.style.position = fullViewOriginalStyles.position;
    container.style.top = fullViewOriginalStyles.top;
    container.style.left = fullViewOriginalStyles.left;
    container.style.width = fullViewOriginalStyles.width;
    container.style.height = fullViewOriginalStyles.height;
    container.style.zIndex = fullViewOriginalStyles.zIndex;
    fullViewOriginalStyles = null;
  }

  // Show all QuickSettings panels
  const qsPanels = container.querySelectorAll('.qs_main');
  qsPanels.forEach((panel) => {
    (panel as HTMLElement).style.display = '';
  });

  // Remove the floating exit button
  if (fullViewExitButton) {
    fullViewExitButton.remove();
    fullViewExitButton = null;
  }

  // Resize canvas back to container size
  setTimeout(() => {
    setDisplayScale(updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight));
  }, 50);
};

export const stopVideoCapture = (): void => {
  if (!isCapturing) return;

  // Handle GIF stop
  if (currentCaptureFormat === 'gif') {
    if (gifCaptureInterval) {
      clearInterval(gifCaptureInterval);
      gifCaptureInterval = null;
    }
    if (gifEncoder) {
      isRendering = true;
      gifEncoder.render();
      // gifEncoder will be nulled after render completes in the 'finished' callback
    }
    isCapturing = false;
    captureDuration = 0;
    console.log('GIF capture stopped, rendering...');
    return;
  }

  // Handle video stop
  if (!mediaRecorder) return;

  mediaRecorder.stop();
  isCapturing = false;
  mediaRecorder = null;
  captureDuration = 0;

  console.log('Video capture stopped');
};
