import type p5 from 'p5';
import {
  isFullscreen,
  getTargetSize,
  getDisplayScale,
  updateCanvasSize,
} from './sketchUtils';

export type RenderFunction = (g: p5 | p5.Graphics, w: number, h: number) => void;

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
};
