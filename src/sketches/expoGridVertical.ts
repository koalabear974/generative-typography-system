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
  { label: 'Ease In Quad', fn: (t: number) => t * t },
  { label: 'Ease Out Quad', fn: (t: number) => 1 - (1 - t) * (1 - t) },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Ease In Cubic', fn: (t: number) => t * t * t },
  { label: 'Ease Out Cubic', fn: (t: number) => 1 - Math.pow(1 - t, 3) },
  { label: 'Ease In Out Cubic', fn: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 },
  { label: 'Ease In Out Sine', fn: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2 },
  { label: 'Ease In Out Expo', fn: (t: number) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2 },
  { label: 'Ease In Out Back', fn: (t: number) => { const c1 = 1.70158; const c2 = c1 * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2; } },
  { label: 'Bounce', fn: (t: number) => { const n = 7.5625; const d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; } },
  { label: 'Elastic', fn: (t: number) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1 },
];

// Phase offset distribution functions for per-column animation
// Each takes a normalized column index (0 to 1) and returns a phase offset (0 to 1)
// This creates a consistent wave pattern that doesn't drift over time
const RATE_OPTIONS = [
  { label: 'Linear', fn: (t: number) => t }, // Linear phase offset
  { label: 'Exponential', fn: (t: number) => Math.pow(t, 2) },
  { label: 'Exponential Strong', fn: (t: number) => Math.pow(t, 3) },
  { label: 'Logarithmic', fn: (t: number) => t === 0 ? 0 : Math.log(1 + t * 9) / Math.log(10) },
  { label: 'Ease Out Quad', fn: (t: number) => 1 - (1 - t) * (1 - t) },
  { label: 'Ease In Quad', fn: (t: number) => t * t },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Step (Half)', fn: (t: number) => t < 0.5 ? 0 : 0.5 },
  { label: 'Sine', fn: (t: number) => Math.sin(t * Math.PI / 2) },
  { label: 'Constant', fn: () => 0 }, // All columns same phase (no wave)
];

// Spacing distribution functions
// Each takes a normalized index (0 to 1) and returns a normalized position (0 to 1)
const SPACING_OPTIONS = [
  { label: 'Linear', fn: (t: number) => t },
  { label: 'Exponential', fn: (t: number) => Math.pow(t, 2) },
  { label: 'Exponential Strong', fn: (t: number) => Math.pow(t, 3) },
  { label: 'Logarithmic', fn: (t: number) => t === 0 ? 0 : Math.log(1 + t * 9) / Math.log(10) },
  { label: 'Ease In Quad', fn: (t: number) => t * t },
  { label: 'Ease Out Quad', fn: (t: number) => 1 - (1 - t) * (1 - t) },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Ease In Cubic', fn: (t: number) => t * t * t },
  { label: 'Ease Out Cubic', fn: (t: number) => 1 - Math.pow(1 - t, 3) },
  { label: 'Ease In Out Cubic', fn: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 },
  { label: 'Sine Wave', fn: (t: number) => Math.sin(t * Math.PI / 2) },
  { label: 'Circular In', fn: (t: number) => 1 - Math.sqrt(1 - t * t) },
  { label: 'Circular Out', fn: (t: number) => Math.sqrt(1 - Math.pow(t - 1, 2)) },
  { label: 'Bounce', fn: (t: number) => { const n = 7.5625; const d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; } },
  { label: 'Elastic', fn: (t: number) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1 },
];

const expoGridVerticalSketch: SketchConfig = {
  id: 'expo-grid-vertical',
  name: 'Expo Grid Vertical',
  description: 'Columns of text with animated row count',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'typo',
      resolution: 0,
      columns: 50,
      minRows: 10,
      maxRows: 50,
      spacingIndex: 0, // Ease In Out Quad
      easingIndex: 0, // Linear
      rateIndex: 0, // Linear rate decrease
      rateAmount: 0.5, // Phase offset amount (0 = all same phase, 1 = full cycle offset)
      speed: 0.01,
      charSize: 1,
      columnSpace: 0,
      flip: false, // Flip left/right rate
      mirror: true, // Mirror columns (right half mirrors left)
      bgColor: '#000000',
      transparentBg: false,
      strokeColor: '#ffffff',
      fontIndex: 3, // Roboto Mono
      fontWeightIndex: 2, // Medium
      fillText: true,
      videoDuration: 0,
      videoFormat: 0,
      gifFps: 1,
    };

    const settings = createPersistentSettings('expo-grid-vertical', defaults);

    // Helper to draw a character using font
    const drawFontChar = (g: p5 | p5.Graphics, char: string, size: number) => {
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      ctx.font = `${fontWeight} ${size}px "${FONT_OPTIONS[settings.fontIndex]}"`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      if (settings.fillText) {
        ctx.fillStyle = settings.strokeColor;
        ctx.fillText(char, 0, 0);
      } else {
        ctx.strokeStyle = settings.strokeColor;
        ctx.lineWidth = 1;
        ctx.strokeText(char, 0, 0);
      }
    };

    // ============================================
    // QUICK SETTINGS PANEL CONFIGURATION
    // ============================================
    const setupQuickSettings = (setDisplayScale: (scale: number) => void) => {
      const panel = QuickSettings.create(0, 0, 'Expo Grid Vertical', container)
        .addText('Text', settings.text, (v) => { settings.text = v || 'typo'; })
        .addButton('⟳ Randomize Text', () => { settings.text = randomizeText(); panel.setValue('Text', settings.text); })
        .addDropDown('Font', FONT_OPTIONS, (v) => { settings.fontIndex = v.index; })
        .addDropDown('Font Weight', FONT_WEIGHT_OPTIONS.map(o => o.label), (v) => { settings.fontWeightIndex = v.index; })
        .addDropDown('Spacing', SPACING_OPTIONS.map(o => o.label), (v) => { settings.spacingIndex = v.index; })
        .addDropDown('Easing', EASING_OPTIONS.map(o => o.label), (v) => { settings.easingIndex = v.index; })
        .addDropDown('Rate Decrease', RATE_OPTIONS.map(o => o.label), (v) => { settings.rateIndex = v.index; })
        .addRange('Phase Amount', -2, 2, settings.rateAmount, 0.001, (v) => { settings.rateAmount = v; })
        .addBoolean('Flip', settings.flip, (v) => { settings.flip = v; })
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })
        .addRange('Columns', 1, 30, settings.columns, 1, (v) => { settings.columns = v; })
        .addRange('Min Rows', 1, 100, settings.minRows, 1, (v) => { settings.minRows = v; })
        .addRange('Max Rows', 1, 500, settings.maxRows, 1, (v) => { settings.maxRows = v; })
        .addRange('Speed', 0, 0.05, settings.speed, 0.001, (v) => { settings.speed = v; })
        .addRange('Char Size', 0.5, 3, settings.charSize, 0.1, (v) => { settings.charSize = v; })
        .addRange('Column Space', -50, 100, settings.columnSpace, 1, (v) => { settings.columnSpace = v; })

      // Set initial dropdown values
      panel.setValue('Font', { index: settings.fontIndex, label: FONT_OPTIONS[settings.fontIndex], value: FONT_OPTIONS[settings.fontIndex] });
      panel.setValue('Font Weight', { index: settings.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label });
      panel.setValue('Spacing', { index: settings.spacingIndex, label: SPACING_OPTIONS[settings.spacingIndex].label, value: SPACING_OPTIONS[settings.spacingIndex].label });
      panel.setValue('Easing', { index: settings.easingIndex, label: EASING_OPTIONS[settings.easingIndex].label, value: EASING_OPTIONS[settings.easingIndex].label });
      panel.setValue('Rate Decrease', { index: settings.rateIndex, label: RATE_OPTIONS[settings.rateIndex].label, value: RATE_OPTIONS[settings.rateIndex].label });

      const colorsPanel = QuickSettings.create(200, 0, 'Colors & Actions', container)
        .addDropDown('Resolution', RESOLUTION_LABELS, (v) => {
          settings.resolution = v.index;
          setDisplayScale(updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight));
        })
        .addButton('100% View', () => { toggleFullView(container, p, settings, setDisplayScale); })
        .addColor('Background', settings.bgColor, (v) => {
          settings.bgColor = v;
          colorsPanel.setValue('BG Hex', v);
        })
        .addText('BG Hex', settings.bgColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.bgColor = v;
            colorsPanel.setValue('Background', v);
          }
        })
        .addBoolean('Transparent BG', settings.transparentBg, (v) => { settings.transparentBg = v; })
        .addColor('Stroke', settings.strokeColor, (v) => {
          settings.strokeColor = v;
          colorsPanel.setValue('Stroke Hex', v);
        })
        .addText('Stroke Hex', settings.strokeColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.strokeColor = v;
            colorsPanel.setValue('Stroke', v);
          }
        })
        .addBoolean('Show FPS', getShowFps(), (v) => { setShowFps(v); })
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'expo-grid-vertical'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'expo-grid-vertical', undefined, settings.transparentBg);
          }
        })
        .addButton('Reset', () => {
          const { resolution } = settings;
          Object.assign(settings, defaults, { resolution });
          panel.setValue('Text', defaults.text);
          panel.setValue('Font', { index: defaults.fontIndex, label: FONT_OPTIONS[defaults.fontIndex], value: FONT_OPTIONS[defaults.fontIndex] });
          panel.setValue('Font Weight', { index: defaults.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label });
          panel.setValue('Spacing', { index: defaults.spacingIndex, label: SPACING_OPTIONS[defaults.spacingIndex].label, value: SPACING_OPTIONS[defaults.spacingIndex].label });
          panel.setValue('Easing', { index: defaults.easingIndex, label: EASING_OPTIONS[defaults.easingIndex].label, value: EASING_OPTIONS[defaults.easingIndex].label });
          panel.setValue('Rate Decrease', { index: defaults.rateIndex, label: RATE_OPTIONS[defaults.rateIndex].label, value: RATE_OPTIONS[defaults.rateIndex].label });
          panel.setValue('Phase Amount', defaults.rateAmount);
          panel.setValue('Flip', defaults.flip);
          panel.setValue('Mirror', defaults.mirror);
          panel.setValue('Columns', defaults.columns);
          panel.setValue('Min Rows', defaults.minRows);
          panel.setValue('Max Rows', defaults.maxRows);
          panel.setValue('Speed', defaults.speed);
          panel.setValue('Char Size', defaults.charSize);
          panel.setValue('Column Space', defaults.columnSpace);
          colorsPanel.setValue('Background', defaults.bgColor);
          colorsPanel.setValue('Transparent BG', defaults.transparentBg);
          colorsPanel.setValue('Stroke', defaults.strokeColor);
        })
        .setCollapsible(true)
        .collapse();

      colorsPanel.setValue('Resolution', { index: settings.resolution });
      colorsPanel.setValue('Video Format', { index: settings.videoFormat });
      colorsPanel.setValue('Video Duration', { index: settings.videoDuration });
      colorsPanel.setValue('GIF FPS', { index: settings.gifFps });

      setupPresetsPanel(container, 'expo-grid-vertical', settings, 400, 0, () =>
        generateExpoGridVerticalHTML(settings, FONT_OPTIONS, FONT_WEIGHT_OPTIONS, EASING_OPTIONS, RATE_OPTIONS, SPACING_OPTIONS)
      );
    };

    let displayScale = 1;
    let time = 0;

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      if (settings.transparentBg) {
        g.clear();
      } else {
        g.background(settings.bgColor);
      }

      const { columns, text, charSize, columnSpace, spacingIndex, minRows, maxRows, flip, mirror } = settings;
      const textLen = text.length;

      if (textLen < 1) return;

      // Get rate and easing functions
      const rateFn = RATE_OPTIONS[settings.rateIndex].fn;
      const easingFn = EASING_OPTIONS[settings.easingIndex].fn;

      // When mirror is enabled, columns * 2 - 1 (rate goes left then back right)
      const totalColumns = mirror ? columns * 2 - 1 : columns;

      // Calculate column width
      const totalColumnSpace = (totalColumns - 1) * columnSpace;
      const availableWidth = w - totalColumnSpace;
      const columnWidth = availableWidth / totalColumns;
      const fontSize = columnWidth * charSize * 0.8;

      // Measure character height for positioning
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      ctx.font = `${fontWeight} ${fontSize}px "${FONT_OPTIONS[settings.fontIndex]}"`;

      // Use font size as approximate character height
      const charHeight = fontSize;

      // Available height for positioning (so last char ends at bottom edge)
      const availableHeight = h - charHeight;

      // Get spacing function
      const spacingFn = SPACING_OPTIONS[spacingIndex].fn;

      for (let col = 0; col < totalColumns; col++) {
        const colX = col * (columnWidth + columnSpace) + columnWidth / 2;

        // Calculate rate column index
        // For mirror mode: 0,1,2,...,columns-1,columns-2,...,1,0 (V shape horizontally)
        let rateColIndex: number;
        if (mirror && col >= columns) {
          // Right half mirrors back: col `columns` -> columns-2, col `columns+1` -> columns-3, etc.
          rateColIndex = 2 * (columns - 1) - col;
        } else {
          rateColIndex = col;
        }

        // Normalize column index to 0-1 range for rate function
        const colNormalized = columns > 1 ? rateColIndex / (columns - 1) : 0;

        // Apply flip: if flip is true, invert the normalized value
        const rateInput = flip ? 1 - colNormalized : colNormalized;

        // Get phase offset for this column (0 to 1)
        const rawPhaseOffset = rateFn(rateInput);

        // Apply rate amount to scale the phase offset
        // rateAmount controls how much phase difference between columns
        // Multiply by 2*PI to convert to radians for the sine wave
        const phaseOffset = rawPhaseOffset * settings.rateAmount * Math.PI * 2;

        // Calculate this column's time with phase offset
        // All columns run at the same speed, but with different phase offsets
        const colTime = time + phaseOffset;

        // Sine wave animation for row count (smooth float value)
        const sineValue = (Math.sin(colTime) + 1) / 2; // 0 to 1

        // Apply easing to the sine wave for animation curve
        const easedValue = easingFn(sineValue);

        const animatedRows = minRows + easedValue * (maxRows - minRows);

        // Use the fractional part of animatedRows for smooth animation
        const wholeRows = Math.floor(animatedRows);
        const fractionalPart = animatedRows - wholeRows;

        // Draw all characters with spacing distribution
        for (let row = 0; row <= wholeRows; row++) {
          const charIndex = row % textLen;

          // For the last row, use fractional position for smooth entry
          const isLastRow = row === wholeRows;

          // Normalize row index to 0-1 range based on current animated rows
          const t = animatedRows > 1 ? row / (animatedRows - 1) : 0;

          // Apply spacing function to get position
          const spacedT = spacingFn(Math.min(t, 1));

          // Map to actual y position (within available height)
          let y = spacedT * availableHeight;

          // For the incoming last character, slide in from the bottom
          if (isLastRow && fractionalPart < 1) {
            const entryProgress = fractionalPart;
            const offScreenY = h + charHeight;
            const targetY = y;
            y = offScreenY + (targetY - offScreenY) * entryProgress;
          }

          g.push();
          g.translate(colX, y);
          drawFontChar(g, text[charIndex], fontSize);
          g.pop();
        }
      }
    };

    const ctx = {
      p,
      container,
      settings,
      get displayScale() { return displayScale; },
      renderScene,
      filename: 'expo-grid-vertical',
    };

    p.setup = () => {
      displayScale = createCanvas(p, container, settings.resolution);
      setupQuickSettings((scale) => { displayScale = scale; });
      setupKeyPressed(ctx, () => { time = 0; });
      setupWindowResized(ctx, (scale) => { displayScale = scale; });
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene, () => {
        time += settings.speed;
      });
    };
  },
};

const GV_RENDER_KEYS = [
  'transparentBg', 'bgColor', 'text', 'columns', 'minRows', 'maxRows',
  'columnSpace', 'charSize', 'rateAmount', 'flip', 'mirror', 'fillText', 'strokeColor', 'speed',
] as const;

const GV_GF_WEIGHT: Record<string, string> = { '100': '100', 'normal': '400', '500': '500', 'bold': '700' };
const GV_GF_FAMILY: Record<string, string> = { 'IBM Plex Mono': 'IBM+Plex+Mono', 'Roboto Mono': 'Roboto+Mono' };

function generateExpoGridVerticalHTML(
  settings: Record<string, unknown>,
  fontOptions: string[],
  fontWeightOptions: { label: string; value: string }[],
  easingOptions: { label: string; fn: (t: number) => number }[],
  rateOptions: { label: string; fn: (t: number) => number }[],
  spacingOptions: { label: string; fn: (t: number) => number }[],
): string {
  const easingFn = easingOptions[settings.easingIndex as number].fn.toString();
  const rateFn = rateOptions[settings.rateIndex as number].fn.toString();
  const spacingFn = spacingOptions[settings.spacingIndex as number].fn.toString();
  const fontName = fontOptions[settings.fontIndex as number];
  const fontWeightValue = fontWeightOptions[settings.fontWeightIndex as number].value;

  const gfSlug = GV_GF_FAMILY[fontName];
  const gfWeight = GV_GF_WEIGHT[fontWeightValue] ?? '400';
  const fontLink = gfSlug
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=${gfSlug}:wght@${gfWeight}&display=swap" rel="stylesheet">`
    : '';

  const s: Record<string, unknown> = {};
  for (const key of GV_RENDER_KEYS) { s[key] = settings[key]; }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden;background:${settings.bgColor as string}}canvas{display:block}</style>
${fontLink}
</head>
<body>
<div data-canvas-grid-vertical style="width:100%;height:100%;position:relative;overflow:hidden;"></div>
<script src="https://cdn.jsdelivr.net/npm/p5@2.1.1/lib/p5.min.js"></script>
<script>
(function () {
var S = ${JSON.stringify(s)};
var fontName = "Mnkyklaus";
var fontWeight = ${JSON.stringify(fontWeightValue)};
var easingFn = ${easingFn};
var rateFn = ${rateFn};
var spacingFn = ${spacingFn};

// S is constant — pre-compute phase offsets once
var totalColumns = S.mirror ? S.columns * 2 - 1 : S.columns;
var phaseOffsets = [];
for (var _i = 0; _i < totalColumns; _i++) {
  var _ri = (S.mirror && _i >= S.columns) ? 2 * (S.columns - 1) - _i : _i;
  var _norm = S.columns > 1 ? _ri / (S.columns - 1) : 0;
  phaseOffsets[_i] = rateFn(S.flip ? 1 - _norm : _norm) * S.rateAmount * Math.PI * 2;
}

var host = document.querySelector('[data-canvas-grid-vertical]');
if (!host) return;
if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

(window.__fontsReady || document.fonts.ready.then(function(){return document.fonts.load('16px "'+fontName+'"');})).then(function(){
new p5(function (p) {
  var time = 0;

  function hostSize() {
    var r = host.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
  }

  p.setup = function () {
    var s = hostSize();
    var c = p.createCanvas(s.w, s.h);
    c.parent(host);
    p.noStroke();
    if (c && c.elt) {
      c.elt.style.position = 'absolute';
      c.elt.style.inset = '0';
      c.elt.style.display = 'block';
    }
  };

  p.draw = function () {
    renderScene(p, p.width, p.height);
    time += S.speed * p.deltaTime * 0.06;
  };

  p.windowResized = function () {
    var s = hostSize();
    p.resizeCanvas(s.w, s.h);
  };

  function renderScene(g, w, h) {
    var ctx2d = g.drawingContext;
    if (S.transparentBg) {
      ctx2d.clearRect(0, 0, w, h);
    } else {
      ctx2d.fillStyle = S.bgColor;
      ctx2d.fillRect(0, 0, w, h);
    }

    var text = S.text, textLen = text.length;
    if (textLen < 1) return;

    var columnWidth = (w - (totalColumns - 1) * S.columnSpace) / totalColumns;
    var fontSize = columnWidth * S.charSize * 0.8;
    var charHeight = fontSize;
    var availableHeight = h - charHeight;

    for (var col = 0; col < totalColumns; col++) {
      var colX = col * (columnWidth + S.columnSpace) + columnWidth / 2;
      var sineVal = (Math.sin(time + phaseOffsets[col]) + 1) / 2;
      var animRows = S.minRows + easingFn(sineVal) * (S.maxRows - S.minRows);
      var wholeRows = Math.floor(animRows);
      var frac = animRows - wholeRows;

      for (var row = 0; row <= wholeRows; row++) {
        var t = animRows > 1 ? row / (animRows - 1) : 0;
        var y = spacingFn(Math.min(t, 1)) * availableHeight;

        if (row === wholeRows && frac < 1) {
          var offY = h + charHeight;
          y = offY + (y - offY) * frac;
        }

        g.push();
        g.translate(colX, y);
        ctx2d.font = fontWeight + ' ' + fontSize + 'px "' + fontName + '"';
        ctx2d.textBaseline = 'top';
        ctx2d.textAlign = 'center';
        if (S.fillText) {
          ctx2d.fillStyle = S.strokeColor;
          ctx2d.fillText(text[row % textLen], 0, 0);
        } else {
          ctx2d.strokeStyle = S.strokeColor;
          ctx2d.lineWidth = 1;
          ctx2d.strokeText(text[row % textLen], 0, 0);
        }
        g.pop();
      }
    }
  }
});
}); // end fontsReady
})();
</script>
</body>
</html>`;
}

export default expoGridVerticalSketch;
