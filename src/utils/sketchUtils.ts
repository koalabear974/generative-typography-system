import type p5 from 'p5';

// Font options - IBM Plex Mono loaded separately
export const FONTS = [
  'IBM Plex Mono',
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
  const maxW = containerWidth - QS_PANEL_WIDTH;
  const maxH = containerHeight - QS_PANEL_MARGIN;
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
