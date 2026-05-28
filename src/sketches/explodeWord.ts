import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';
import { RESOLUTION_LABELS, updateCanvasSize, saveAtFullResolution, VIDEO_DURATION_LABELS, VIDEO_DURATIONS, VIDEO_FORMAT_LABELS, GIF_FPS_LABELS, startVideoCapture, isVideoCapturing, isGifRendering, getShowFps, setShowFps, toggleFullView, createPersistentSettings, randomizeText } from '../utils/sketchUtils';
import { createCanvas, setupKeyPressed, setupWindowResized, drawWithScale } from '../utils/createSketch';
import { setupPresetsPanel } from '../utils/presetsPanel';

const FONT_OPTIONS = [
  'IBM Plex Mono',
  'MNKY Elsa',
  'MNKY Klaus',
  'Roboto Mono',
  'Arial',
  'Helvetica',
  'Times New Roman',
  'Georgia',
  'Courier New',
  'Verdana',
  'Impact',
];

const FONT_WEIGHT_OPTIONS = [
  { label: 'Thin', value: '100' },
  { label: 'Regular', value: 'normal' },
  { label: 'Medium', value: '500' },
  { label: 'Bold', value: 'bold' },
];

// Easing functions for animation
const EASING_OPTIONS = [
  { label: 'Linear', fn: (t: number) => t },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Ease In Out Cubic', fn: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 },
  { label: 'Ease In Out Quart', fn: (t: number) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2 },
  { label: 'Ease Out Quad', fn: (t: number) => 1 - (1 - t) * (1 - t) },
  { label: 'Ease Out Cubic', fn: (t: number) => 1 - Math.pow(1 - t, 3) },
  { label: 'Ease Out Quart', fn: (t: number) => 1 - Math.pow(1 - t, 4) },
  { label: 'Ease Out Expo', fn: (t: number) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t) },
  { label: 'Ease Out Back', fn: (t: number) => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } },
  { label: 'Ease Out Elastic', fn: (t: number) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1 },
];

interface Cube {
  // Position in grid (relative to center)
  originX: number;
  originY: number;
  // Target position when exploded (random screen position)
  targetX: number;
  targetY: number;
  // Current animated position (used during floating and reverse)
  currentX: number;
  currentY: number;
  // Size
  size: number;
  // Color from original pixel
  color: [number, number, number, number];
  // Floating animation during hold
  floatVelocityX: number; // Current velocity for smooth movement
  floatVelocityY: number;
  rotation: number; // Current rotation
  rotationSpeed: number; // Rotation speed (can be negative)
}

const explodeWordSketch: SketchConfig = {
  id: 'explode-word',
  name: 'Explode Word',
  description: 'Word explodes into cubes on hover',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'typo',
      resolution: 0,
      fontSize: 150,
      cubeSize: 4,
      explodeArea: 60, // Percentage of screen the explosion will cover
      transitionSpeed: 0.2, // Font to squares transition
      explodeSpeed: 0.005, // Explosion speed (slower)
      holdDelay: 0.2, // Seconds to hold when fully exploded
      easingIndex: 7, // Ease In Out Cubic
      bgColor: '#000000',
      transparentBg: false,
      textColor: '#ffffff',
      fontIndex: 5, // Helvetica
      fontWeightIndex: 3, // Bold
      videoDuration: 0,
      videoFormat: 0,
      gifFps: 1,
    };

    const settings = createPersistentSettings('explode-word', defaults);
    let cubes: Cube[] = [];
    let isHovering = false;
    // Animation progress: 0 = font, 0.5 = squares, 1 = exploded
    let animProgress = 0;
    let holdTimer = 0; // Timer for hold delay when exploded
    let isFloating = false; // Track if cubes are in floating mode
    let textGraphics: p5.Graphics | null = null;
    let needsRebuild = true;

    // Build cubes from text
    const buildCubes = (w: number, h: number) => {
      cubes = [];

      // Create offscreen graphics to render text
      if (textGraphics) textGraphics.remove();
      textGraphics = p.createGraphics(w, h);
      textGraphics.pixelDensity(1);

      // Draw text
      const ctx = textGraphics.drawingContext as CanvasRenderingContext2D;
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      ctx.font = `${fontWeight} ${settings.fontSize}px "${FONT_OPTIONS[settings.fontIndex]}"`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = settings.textColor;
      ctx.fillText(settings.text, w / 2, h / 2);

      // Load pixels
      textGraphics.loadPixels();
      const pixels = textGraphics.pixels;

      // Sample pixels and create cubes
      const step = settings.cubeSize;
      const centerX = w / 2;
      const centerY = h / 2;

      // Calculate explosion area based on percentage setting
      const margin = step * 2;
      const areaMultiplier = settings.explodeArea / 100;
      const maxX = (w / 2 - margin) * areaMultiplier;
      const maxY = (h / 2 - margin) * areaMultiplier;

      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const idx = (y * w + x) * 4;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          const a = pixels[idx + 3];

          // Only create cube if pixel is not transparent
          if (a > 50) {
            // Spread cubes with fuzzy/organic distribution
            // Use gaussian-like distribution for softer edges
            const angle = p.random(p.TWO_PI);
            // Use multiple random values averaged for gaussian-like distribution (softer edges)
            const gaussianRandom = (p.random() + p.random() + p.random()) / 3;
            const targetX = Math.cos(angle) * gaussianRandom * maxX * 2;
            const targetY = Math.sin(angle) * gaussianRandom * maxY * 2;
            const originX = x - centerX;
            const originY = y - centerY;

            cubes.push({
              originX,
              originY,
              targetX,
              targetY,
              currentX: originX, // Start at origin
              currentY: originY,
              size: step,
              color: [r, g, b, a],
              // Floating animation properties - random velocity
              floatVelocityX: p.random(-0.5, 0.5),
              floatVelocityY: p.random(-0.5, 0.5),
              rotation: 0,
              rotationSpeed: p.random(-0.02, 0.02),
            });
          }
        }
      }

      needsRebuild = false;
    };

    // ============================================
    // QUICK SETTINGS PANEL CONFIGURATION
    // ============================================
    const setupQuickSettings = (setDisplayScale: (scale: number) => void) => {
      const panel = QuickSettings.create(0, 0, 'Explode Word', container)
        .addText('Text', settings.text, (v) => { settings.text = v || 'TYPO'; needsRebuild = true; })
        .addButton('⟳ Randomize Text', () => { settings.text = randomizeText(); panel.setValue('Text', settings.text); needsRebuild = true; })
        .addDropDown('Font', FONT_OPTIONS, (v) => { settings.fontIndex = v.index; needsRebuild = true; })
        .addDropDown('Font Weight', FONT_WEIGHT_OPTIONS.map(o => o.label), (v) => { settings.fontWeightIndex = v.index; needsRebuild = true; })
        .addRange('Font Size', 50, 400, settings.fontSize, 10, (v) => { settings.fontSize = v; needsRebuild = true; })
        .addRange('Cube Size', 2, 20, settings.cubeSize, 1, (v) => { settings.cubeSize = v; needsRebuild = true; })
        .addRange('Explode Area %', 10, 100, settings.explodeArea, 5, (v) => { settings.explodeArea = v; needsRebuild = true; })
        .addRange('Transition Speed', 0.02, 0.2, settings.transitionSpeed, 0.01, (v) => { settings.transitionSpeed = v; })
        .addRange('Explode Speed', 0.005, 0.05, settings.explodeSpeed, 0.005, (v) => { settings.explodeSpeed = v; })
        .addRange('Hold Delay', 0, 3, settings.holdDelay, 0.1, (v) => { settings.holdDelay = v; })
        .addDropDown('Easing', EASING_OPTIONS.map(e => e.label), (v) => { settings.easingIndex = v.index; })
        .setCollapsible(true)
        .setDraggable(true);

      // Set initial dropdown values from settings
      panel.setValue('Font', { index: settings.fontIndex });
      panel.setValue('Font Weight', { index: settings.fontWeightIndex });
      panel.setValue('Easing', { index: settings.easingIndex });

      const colorsPanel = QuickSettings.create(200, 0, 'Colors & Actions', container)
        .addDropDown('Resolution', RESOLUTION_LABELS, (v) => {
          settings.resolution = v.index;
          setDisplayScale(updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight));
          needsRebuild = true;
        })
        .addButton('100% View', () => { toggleFullView(container, p, settings, setDisplayScale); })
        .addColor('Background', settings.bgColor, (v) => {
          settings.bgColor = v;
          colorsPanel.setValue('BG Hex', v);
        })
        .addText('BG Hex', settings.bgColor, (v) => {
          // Validate hex color
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.bgColor = v;
            colorsPanel.setValue('Background', v);
          }
        })
        .addBoolean('Transparent BG', settings.transparentBg, (v) => { settings.transparentBg = v; })
        .addColor('Text Color', settings.textColor, (v) => {
          settings.textColor = v;
          colorsPanel.setValue('Text Hex', v);
          needsRebuild = true;
        })
        .addText('Text Hex', settings.textColor, (v) => {
          // Validate hex color
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.textColor = v;
            colorsPanel.setValue('Text Color', v);
            needsRebuild = true;
          }
        })
        .addBoolean('Show FPS', getShowFps(), (v) => { setShowFps(v); })
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'explode-word'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'explode-word', undefined, settings.transparentBg);
          }
        })
        .addButton('Reset', () => {
          const { resolution } = settings;
          Object.assign(settings, defaults, { resolution });
          needsRebuild = true;
          animProgress = 0;
          panel.setValue('Text', defaults.text);
          panel.setValue('Font', { index: defaults.fontIndex, label: FONT_OPTIONS[defaults.fontIndex], value: FONT_OPTIONS[defaults.fontIndex] });
          panel.setValue('Font Weight', { index: defaults.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label });
          panel.setValue('Font Size', defaults.fontSize);
          panel.setValue('Cube Size', defaults.cubeSize);
          panel.setValue('Explode Area %', defaults.explodeArea);
          panel.setValue('Transition Speed', defaults.transitionSpeed);
          panel.setValue('Explode Speed', defaults.explodeSpeed);
          panel.setValue('Hold Delay', defaults.holdDelay);
          panel.setValue('Easing', { index: defaults.easingIndex, label: EASING_OPTIONS[defaults.easingIndex].label, value: EASING_OPTIONS[defaults.easingIndex].label });
          colorsPanel.setValue('Background', defaults.bgColor);
          colorsPanel.setValue('BG Hex', defaults.bgColor);
          colorsPanel.setValue('Transparent BG', defaults.transparentBg);
          colorsPanel.setValue('Text Color', defaults.textColor);
          colorsPanel.setValue('Text Hex', defaults.textColor);
        })
        .setCollapsible(true)
        .setDraggable(true)
        .collapse();

      colorsPanel.setValue('Resolution', { index: settings.resolution });
      colorsPanel.setValue('Video Format', { index: settings.videoFormat });
      colorsPanel.setValue('Video Duration', { index: settings.videoDuration });
      colorsPanel.setValue('GIF FPS', { index: settings.gifFps });

      setupPresetsPanel(container, 'explode-word', settings, 400, 0, () =>
        generateExplodeWordHTML(settings, FONT_OPTIONS, FONT_WEIGHT_OPTIONS, EASING_OPTIONS)
      );
    };

    let displayScale = 1;

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      if (settings.transparentBg) {
        g.clear();
      } else {
        g.background(settings.bgColor);
      }

      // Rebuild cubes if needed
      if (needsRebuild || cubes.length === 0) {
        buildCubes(w, h);
      }

      // Update animation progress using linear increments
      // Target: 0 = not hovering (font), 1 = hovering (exploded)
      const targetProgress = isHovering ? 1 : 0;
      const deltaTime = 1 / 60; // Approximate frame time at 60fps

      // Determine animation state
      const wasFloating = isFloating;

      if (animProgress < targetProgress) {
        // Moving forward (hovering)
        isFloating = false;
        if (animProgress < 0.5) {
          // Phase 1: font to squares - use transitionSpeed
          animProgress += settings.transitionSpeed;
          if (animProgress > 0.5) animProgress = 0.5;
        } else {
          // Phase 2: explosion - use explodeSpeed
          animProgress += settings.explodeSpeed;
          if (animProgress > 1) animProgress = 1;
        }
        holdTimer = 0; // Reset hold timer when animating forward

        // Update currentX/Y to follow explosion
        const easingFn = EASING_OPTIONS[settings.easingIndex].fn;
        const explodeProgress = animProgress < 0.5 ? 0 : easingFn((animProgress - 0.5) * 2);
        for (const cube of cubes) {
          cube.currentX = cube.originX + (cube.targetX - cube.originX) * explodeProgress;
          cube.currentY = cube.originY + (cube.targetY - cube.originY) * explodeProgress;
        }
      } else if (animProgress > targetProgress) {
        // Moving backward (not hovering)
        // Hold delay applies at any point in the animation (when exploded past 0.5)
        if (animProgress > 0.5 && holdTimer < settings.holdDelay) {
          holdTimer += deltaTime;
          isFloating = true;

          // Update floating positions and rotations
          for (const cube of cubes) {
            cube.currentX += cube.floatVelocityX;
            cube.currentY += cube.floatVelocityY;
            cube.rotation += cube.rotationSpeed;

            // Gently change velocity for organic movement
            cube.floatVelocityX += p.random(-0.02, 0.02);
            cube.floatVelocityY += p.random(-0.02, 0.02);
            // Dampen velocity to prevent runaway
            cube.floatVelocityX *= 0.99;
            cube.floatVelocityY *= 0.99;
          }
        } else {
          isFloating = false;
          // Animate back from current position to origin
          if (animProgress > 0.5) {
            // Phase 2 reverse: squares come back together - use explodeSpeed
            animProgress -= settings.explodeSpeed;
            if (animProgress < 0.5) animProgress = 0.5;

            // Calculate how far along the reverse we are (1 = at target, 0 = at origin)
            const easingFn = EASING_OPTIONS[settings.easingIndex].fn;
            const reverseProgress = easingFn((animProgress - 0.5) * 2);

            // If we just exited floating, cubes are at currentX/Y
            // Animate from currentX/Y toward originX/originY as reverseProgress goes to 0
            if (wasFloating && !isFloating) {
              // Store the floating end position as new "target" for reverse
              for (const cube of cubes) {
                cube.targetX = cube.currentX;
                cube.targetY = cube.currentY;
              }
            }

            // Interpolate from current floating position to origin
            for (const cube of cubes) {
              cube.currentX = cube.originX + (cube.targetX - cube.originX) * reverseProgress;
              cube.currentY = cube.originY + (cube.targetY - cube.originY) * reverseProgress;
              // Gradually reduce rotation
              cube.rotation *= 0.95;
            }
          } else {
            // Phase 1 reverse: squares to font - use transitionSpeed
            animProgress -= settings.transitionSpeed;
            if (animProgress < 0) animProgress = 0;

            // Reset positions to origin during phase 1
            for (const cube of cubes) {
              cube.currentX = cube.originX;
              cube.currentY = cube.originY;
              cube.rotation = 0;
            }
          }
        }
      } else {
        // At rest - if exploded and hovering, continue floating
        if (isHovering && animProgress >= 1) {
          isFloating = true;
          for (const cube of cubes) {
            cube.currentX += cube.floatVelocityX;
            cube.currentY += cube.floatVelocityY;
            cube.rotation += cube.rotationSpeed;

            // Gently change velocity for organic movement
            cube.floatVelocityX += p.random(-0.02, 0.02);
            cube.floatVelocityY += p.random(-0.02, 0.02);
            // Dampen velocity
            cube.floatVelocityX *= 0.99;
            cube.floatVelocityY *= 0.99;
          }
        }
      }

      // Phase 1: 0 to 0.5 = font to squares (fontOpacity fades, squares appear)
      const fontOpacity = animProgress < 0.5 ? 1 - (animProgress * 2) : 0;
      const squaresVisible = animProgress > 0;
      const squaresOpacity = animProgress < 0.5 ? animProgress * 2 : 1;

      // Draw the original font text (fading out)
      if (fontOpacity > 0 && textGraphics) {
        g.push();
        g.tint(255, fontOpacity * 255);
        g.image(textGraphics, 0, 0);
        g.pop();
      }

      // Draw cubes
      if (squaresVisible) {
        g.push();
        g.translate(w / 2, h / 2);
        g.noStroke();
        g.rectMode(p.CENTER);

        for (const cube of cubes) {
          const [r, gc, b] = cube.color;
          g.fill(r, gc, b, squaresOpacity * 255);

          // Always use currentX/Y and apply rotation
          if (cube.rotation !== 0) {
            g.push();
            g.translate(cube.currentX, cube.currentY);
            g.rotate(cube.rotation);
            g.rect(0, 0, cube.size, cube.size);
            g.pop();
          } else {
            g.rect(cube.currentX, cube.currentY, cube.size, cube.size);
          }
        }

        g.pop();
      }
    };

    // ============================================
    // P5.JS LIFECYCLE
    // ============================================
    p.setup = () => {
      displayScale = createCanvas(p, container, settings.resolution);
      setupQuickSettings((scale) => { displayScale = scale; needsRebuild = true; });
      p.frameRate(60);
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene);
    };

    p.mousePressed = () => {
      // Only toggle if click is on the canvas (not on UI panels)
      const mx = p.mouseX;
      const my = p.mouseY;
      if (mx >= 0 && mx <= p.width && my >= 0 && my <= p.height) {
        isHovering = !isHovering;
      }
    };

    setupKeyPressed({ p, container, settings, displayScale, renderScene, filename: 'explode-word' });
    setupWindowResized({ p, container, settings, displayScale, renderScene, filename: 'explode-word' }, (scale) => { displayScale = scale; needsRebuild = true; });
  },
};

const EW_RENDER_KEYS = [
  'transparentBg', 'bgColor', 'text', 'fontSize', 'cubeSize', 'explodeArea',
  'transitionSpeed', 'explodeSpeed', 'holdDelay', 'textColor',
] as const;

const EW_GF_WEIGHT: Record<string, string> = { '100': '100', 'normal': '400', '500': '500', 'bold': '700' };
const EW_GF_FAMILY: Record<string, string> = { 'IBM Plex Mono': 'IBM+Plex+Mono', 'Roboto Mono': 'Roboto+Mono' };

function generateExplodeWordHTML(
  settings: Record<string, unknown>,
  fontOptions: string[],
  fontWeightOptions: { label: string; value: string }[],
  easingOptions: { label: string; fn: (t: number) => number }[],
): string {
  const easingFn = easingOptions[settings.easingIndex as number].fn.toString();
  const fontName = fontOptions[settings.fontIndex as number];
  const fontWeightValue = fontWeightOptions[settings.fontWeightIndex as number].value;

  const gfSlug = EW_GF_FAMILY[fontName];
  const gfWeight = EW_GF_WEIGHT[fontWeightValue] ?? '400';
  const fontLink = gfSlug
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=${gfSlug}:wght@${gfWeight}&display=swap" rel="stylesheet">`
    : '';

  const s: Record<string, unknown> = {};
  for (const key of EW_RENDER_KEYS) { s[key] = settings[key]; }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden;background:${settings.bgColor as string}}canvas{display:block;cursor:pointer}</style>
${fontLink}
</head>
<body>
<script src="https://cdn.jsdelivr.net/npm/p5@2.1.1/lib/p5.min.js"></script>
<script>
(function () {
var S = ${JSON.stringify(s)};
var fontName = "Mnkyklaus";
var fontWeight = ${JSON.stringify(fontWeightValue)};
var easingFn = ${easingFn};

(window.__fontsReady || document.fonts.ready.then(function(){return document.fonts.load('16px "'+fontName+'"');})).then(function(){
new p5(function (p) {
  var cubes = [];
  var isHovering = false;
  var animProgress = 0;
  var holdTimer = 0;
  var isFloating = false;
  var textGraphics = null;
  var needsRebuild = true;

  p.setup = function () {
    p.createCanvas(window.innerWidth, window.innerHeight);
    p.frameRate(60);
  };

  p.draw = function () {
    renderScene(p, p.width, p.height);
  };

  p.windowResized = function () {
    p.resizeCanvas(window.innerWidth, window.innerHeight);
    needsRebuild = true;
  };

  p.mousePressed = function () {
    var mx = p.mouseX, my = p.mouseY;
    if (mx >= 0 && mx <= p.width && my >= 0 && my <= p.height) {
      isHovering = !isHovering;
    }
  };

  function buildCubes(w, h) {
    cubes = [];
    if (textGraphics) textGraphics.remove();
    textGraphics = p.createGraphics(w, h);
    textGraphics.pixelDensity(1);

    var ctx2d = textGraphics.drawingContext;
    ctx2d.font = fontWeight + ' ' + S.fontSize + 'px "' + fontName + '"';
    ctx2d.textBaseline = 'middle';
    ctx2d.textAlign = 'center';
    ctx2d.fillStyle = S.textColor;
    ctx2d.fillText(S.text, w / 2, h / 2);

    textGraphics.loadPixels();
    var pixels = textGraphics.pixels;
    var step = S.cubeSize;
    var centerX = w / 2, centerY = h / 2;
    var margin = step * 2;
    var areaMultiplier = S.explodeArea / 100;
    var maxX = (w / 2 - margin) * areaMultiplier;
    var maxY = (h / 2 - margin) * areaMultiplier;

    for (var y = 0; y < h; y += step) {
      for (var x = 0; x < w; x += step) {
        var idx = (y * w + x) * 4;
        var r = pixels[idx], gc = pixels[idx+1], b = pixels[idx+2], a = pixels[idx+3];
        if (a > 50) {
          var angle = p.random(p.TWO_PI);
          var gaussRnd = (p.random() + p.random() + p.random()) / 3;
          var targetX = Math.cos(angle) * gaussRnd * maxX * 2;
          var targetY = Math.sin(angle) * gaussRnd * maxY * 2;
          var originX = x - centerX, originY = y - centerY;
          cubes.push({
            originX: originX, originY: originY,
            targetX: targetX, targetY: targetY,
            currentX: originX, currentY: originY,
            size: step, color: [r, gc, b, a],
            floatVelocityX: p.random(-0.5, 0.5),
            floatVelocityY: p.random(-0.5, 0.5),
            rotation: 0, rotationSpeed: p.random(-0.02, 0.02),
          });
        }
      }
    }
    needsRebuild = false;
  }

  function renderScene(g, w, h) {
    if (S.transparentBg) { g.clear(); } else { g.background(S.bgColor); }

    if (needsRebuild || cubes.length === 0) buildCubes(w, h);

    var targetProgress = isHovering ? 1 : 0;
    var deltaTime = p.deltaTime * 0.001;
    var wasFloating = isFloating;

    if (animProgress < targetProgress) {
      isFloating = false;
      if (animProgress < 0.5) {
        animProgress += S.transitionSpeed * deltaTime * 60;
        if (animProgress > 0.5) animProgress = 0.5;
      } else {
        animProgress += S.explodeSpeed * deltaTime * 60;
        if (animProgress > 1) animProgress = 1;
      }
      holdTimer = 0;
      var explodeProgress = animProgress < 0.5 ? 0 : easingFn((animProgress - 0.5) * 2);
      for (var i = 0; i < cubes.length; i++) {
        var c = cubes[i];
        c.currentX = c.originX + (c.targetX - c.originX) * explodeProgress;
        c.currentY = c.originY + (c.targetY - c.originY) * explodeProgress;
      }
    } else if (animProgress > targetProgress) {
      if (animProgress > 0.5 && holdTimer < S.holdDelay) {
        holdTimer += deltaTime;
        isFloating = true;
        for (var i = 0; i < cubes.length; i++) {
          var c = cubes[i];
          c.currentX += c.floatVelocityX; c.currentY += c.floatVelocityY;
          c.rotation += c.rotationSpeed;
          c.floatVelocityX += p.random(-0.02, 0.02); c.floatVelocityY += p.random(-0.02, 0.02);
          c.floatVelocityX *= 0.99; c.floatVelocityY *= 0.99;
        }
      } else {
        isFloating = false;
        if (animProgress > 0.5) {
          animProgress -= S.explodeSpeed * deltaTime * 60;
          if (animProgress < 0.5) animProgress = 0.5;
          var reverseProgress = easingFn((animProgress - 0.5) * 2);
          if (wasFloating && !isFloating) {
            for (var i = 0; i < cubes.length; i++) {
              cubes[i].targetX = cubes[i].currentX; cubes[i].targetY = cubes[i].currentY;
            }
          }
          for (var i = 0; i < cubes.length; i++) {
            var c = cubes[i];
            c.currentX = c.originX + (c.targetX - c.originX) * reverseProgress;
            c.currentY = c.originY + (c.targetY - c.originY) * reverseProgress;
            c.rotation *= 0.95;
          }
        } else {
          animProgress -= S.transitionSpeed * deltaTime * 60;
          if (animProgress < 0) animProgress = 0;
          for (var i = 0; i < cubes.length; i++) {
            cubes[i].currentX = cubes[i].originX; cubes[i].currentY = cubes[i].originY; cubes[i].rotation = 0;
          }
        }
      }
    } else {
      if (isHovering && animProgress >= 1) {
        isFloating = true;
        for (var i = 0; i < cubes.length; i++) {
          var c = cubes[i];
          c.currentX += c.floatVelocityX; c.currentY += c.floatVelocityY;
          c.rotation += c.rotationSpeed;
          c.floatVelocityX += p.random(-0.02, 0.02); c.floatVelocityY += p.random(-0.02, 0.02);
          c.floatVelocityX *= 0.99; c.floatVelocityY *= 0.99;
        }
      }
    }

    var fontOpacity = animProgress < 0.5 ? 1 - (animProgress * 2) : 0;
    var squaresVisible = animProgress > 0;
    var squaresOpacity = animProgress < 0.5 ? animProgress * 2 : 1;

    if (fontOpacity > 0 && textGraphics) {
      g.push();
      g.tint(255, fontOpacity * 255);
      g.image(textGraphics, 0, 0);
      g.pop();
    }

    if (squaresVisible) {
      g.push();
      g.translate(w / 2, h / 2);
      g.noStroke();
      g.rectMode(p.CENTER);
      for (var i = 0; i < cubes.length; i++) {
        var c = cubes[i];
        g.fill(c.color[0], c.color[1], c.color[2], squaresOpacity * 255);
        if (c.rotation !== 0) {
          g.push(); g.translate(c.currentX, c.currentY); g.rotate(c.rotation); g.rect(0, 0, c.size, c.size); g.pop();
        } else {
          g.rect(c.currentX, c.currentY, c.size, c.size);
        }
      }
      g.pop();
    }
  }
});
}); // end fontsReady
})();
</script>
</body>
</html>`;
}

export default explodeWordSketch;
