import type p5 from 'p5';
import {
  isFullscreen,
  getTargetSize,
  getDisplayScale,
  updateCanvasSize,
  getShowFps,
} from './sketchUtils';

export type RenderFunction = (g: p5 | p5.Graphics, w: number, h: number) => void;

// FPS counter state
let fpsFrameTimes: number[] = [];
let fpsLastUpdate = 0;
let fpsDisplay = 0;

export interface SketchContext {
  p: p5;
  container: HTMLElement;
  settings: { resolution: number };
  displayScale: number;
  renderScene: RenderFunction;
  filename: string;
}

/**
 * Setup keyboard controls (S to save, space for custom reset)
 */
export const setupKeyPressed = (
  ctx: SketchContext,
  onReset?: () => void
) => {
  ctx.p.keyPressed = () => {
    // if (ctx.p.key === 's' || ctx.p.key === 'S') {
    //   saveAtFullResolution(
    //     ctx.p,
    //     ctx.settings.resolution,
    //     ctx.container.clientWidth,
    //     ctx.container.clientHeight,
    //     ctx.renderScene,
    //     ctx.filename
    //   );
    // }
    if (ctx.p.key === ' ' && onReset) {
      onReset();
    }
  };
};

/**
 * Setup window resize handler for fullscreen mode
 */
export const setupWindowResized = (
  ctx: SketchContext,
  setDisplayScale: (scale: number) => void
) => {
  ctx.p.windowResized = () => {
    if (isFullscreen(ctx.settings.resolution)) {
      const newScale = updateCanvasSize(
        ctx.p,
        ctx.settings.resolution,
        ctx.container.clientWidth,
        ctx.container.clientHeight
      );
      setDisplayScale(newScale);
    }
  };
};

/**
 * Create initial canvas with proper sizing
 */
export const createCanvas = (
  p: p5,
  container: HTMLElement,
  resolution: number
): number => {
  const { width, height } = getTargetSize(resolution, container.clientWidth, container.clientHeight);
  const displayScale = getDisplayScale(resolution, width, height, container.clientWidth, container.clientHeight);

  p.createCanvas(
    isFullscreen(resolution) ? width : width * displayScale,
    isFullscreen(resolution) ? height : height * displayScale
  );

  return displayScale;
};

/**
 * Draw FPS counter on canvas
 */
const drawFpsCounter = (p: p5) => {
  const now = performance.now();
  fpsFrameTimes.push(now);

  // Keep only last 60 frame times
  while (fpsFrameTimes.length > 60) {
    fpsFrameTimes.shift();
  }

  // Update display every 500ms
  if (now - fpsLastUpdate > 500 && fpsFrameTimes.length > 1) {
    const elapsed = fpsFrameTimes[fpsFrameTimes.length - 1] - fpsFrameTimes[0];
    fpsDisplay = Math.round((fpsFrameTimes.length - 1) / (elapsed / 1000));
    fpsLastUpdate = now;
  }

  // Draw FPS counter
  p.push();
  p.resetMatrix();
  p.fill(0, 0, 0, 150);
  p.noStroke();
  p.rect(p.width - 60, 10, 50, 24, 4);
  p.fill(fpsDisplay >= 50 ? '#00ff00' : fpsDisplay >= 30 ? '#ffff00' : '#ff0000');
  p.textSize(14);
  p.textAlign(p.RIGHT, p.CENTER);
  p.textFont('monospace');
  p.text(`${fpsDisplay} fps`, p.width - 15, 22);
  p.pop();
};

/**
 * Standard draw loop wrapper
 */
export const drawWithScale = (
  p: p5,
  container: HTMLElement,
  resolution: number,
  displayScale: number,
  renderScene: RenderFunction,
  onFrame?: () => void
) => {
  const { width, height } = getTargetSize(resolution, container.clientWidth, container.clientHeight);
  p.push();
  p.scale(displayScale);
  renderScene(p, width, height);
  p.pop();
  onFrame?.();

  // Draw FPS counter on top if enabled
  if (getShowFps()) {
    drawFpsCounter(p);
  }
};
