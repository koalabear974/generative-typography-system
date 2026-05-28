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

// Rate distribution functions for per-circle animation speed
// Each takes a normalized circle index (0 to 1) and returns a speed multiplier
const RATE_OPTIONS = [
  { label: 'Linear', fn: (t: number) => 1 - t }, // Inner fast, outer slow
  { label: 'Exponential', fn: (t: number) => Math.pow(1 - t, 2) },
  { label: 'Exponential Strong', fn: (t: number) => Math.pow(1 - t, 3) },
  { label: 'Logarithmic', fn: (t: number) => t === 1 ? 0 : 1 - Math.log(1 + t * 9) / Math.log(10) },
  { label: 'Ease Out Quad', fn: (t: number) => (1 - t) * (1 - t) },
  { label: 'Ease In Quad', fn: (t: number) => 1 - t * t },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 1 - 2 * t * t : Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Step (Half)', fn: (t: number) => t < 0.5 ? 1 : 0.2 },
  { label: 'Sine', fn: (t: number) => Math.cos(t * Math.PI / 2) },
  { label: 'Constant', fn: () => 1 }, // All circles same speed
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

const expoCircleSketch: SketchConfig = {
  id: 'expo-circle',
  name: 'Expo Circle',
  description: 'Concentric circles of text with animated letter spacing',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'typo',
      resolution: 0,
      circles: 15,
      minColumns: 10,
      maxColumns: 50,
      spacingIndex: 0, // Ease In Out Quad
      easingIndex: 6, // Ease In Out Cubic
      rateIndex: 0, // Linear rate decrease
      rateAmount: 0.2,
      speed: 0.01,
      charSize: 1,
      circleSpace: 0,
      scale: 1, // Scale factor for the entire visualization
      rotation: 0.005, // Rotation speed
      alternate: false, // Alternate rotation direction per circle
      randomOffset: 0, // Random angular offset per circle (0 = none, 1 = full random)
      animDelay: 0, // Delay between animation start/stop per circle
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

    const settings = createPersistentSettings('expo-circle', defaults);

    // Helper to draw a character using font
    const drawFontChar = (g: p5 | p5.Graphics, char: string, size: number) => {
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      ctx.font = `${fontWeight} ${size}px "${FONT_OPTIONS[settings.fontIndex]}"`;
      ctx.textBaseline = 'middle';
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
      const panel = QuickSettings.create(0, 0, 'Expo Circle', container)
        .addText('Text', settings.text, (v) => { settings.text = v || 'typo'; })
        .addButton('⟳ Randomize Text', () => { settings.text = randomizeText(); panel.setValue('Text', settings.text); })
        .addDropDown('Font', FONT_OPTIONS, (v) => { settings.fontIndex = v.index; })
        .addDropDown('Font Weight', FONT_WEIGHT_OPTIONS.map(o => o.label), (v) => { settings.fontWeightIndex = v.index; })
        .addRange('Circles', 1, 30, settings.circles, 1, (v) => { settings.circles = v; })
        .addRange('Min Columns', 1, 100, settings.minColumns, 1, (v) => { settings.minColumns = v; })
        .addRange('Max Columns', 1, 500, settings.maxColumns, 1, (v) => { settings.maxColumns = v; })
        .addRange('Speed', 0, 0.05, settings.speed, 0.001, (v) => { settings.speed = v; })
        .addRange('Char Size', 0.5, 3, settings.charSize, 0.1, (v) => { settings.charSize = v; })
        .addRange('Circle Space', -20, 50, settings.circleSpace, 1, (v) => { settings.circleSpace = v; })
        .addRange('Scale', 0.1, 2, settings.scale, 0.01, (v) => { settings.scale = v; })
        .addRange('Rotation', -0.05, 0.05, settings.rotation, 0.001, (v) => { settings.rotation = v; })
        .addBoolean('Alternate', settings.alternate, (v) => { settings.alternate = v; })
        .addRange('Random Offset', 0, 1, settings.randomOffset, 0.01, (v) => { settings.randomOffset = v; })
        .addRange('Anim Delay', 0, 2, settings.animDelay, 0.01, (v) => { settings.animDelay = v; })

      // Set initial dropdown values
      panel.setValue('Font', { index: settings.fontIndex, label: FONT_OPTIONS[settings.fontIndex], value: FONT_OPTIONS[settings.fontIndex] });
      panel.setValue('Font Weight', { index: settings.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label });

      const easingPanel = QuickSettings.create(200, 0, 'Easing', container)
        .addDropDown('Spacing', SPACING_OPTIONS.map(o => o.label), (v) => { settings.spacingIndex = v.index; })
        .addDropDown('Easing', EASING_OPTIONS.map(o => o.label), (v) => { settings.easingIndex = v.index; })
        .addDropDown('Rate Decrease', RATE_OPTIONS.map(o => o.label), (v) => { settings.rateIndex = v.index; })
        .addRange('Rate Amount', -0.1, 0.1, settings.rateAmount, 0.001, (v) => { settings.rateAmount = v; });

      // Set initial dropdown values for easing panel
      easingPanel.setValue('Spacing', { index: settings.spacingIndex, label: SPACING_OPTIONS[settings.spacingIndex].label, value: SPACING_OPTIONS[settings.spacingIndex].label });
      easingPanel.setValue('Easing', { index: settings.easingIndex, label: EASING_OPTIONS[settings.easingIndex].label, value: EASING_OPTIONS[settings.easingIndex].label });
      easingPanel.setValue('Rate Decrease', { index: settings.rateIndex, label: RATE_OPTIONS[settings.rateIndex].label, value: RATE_OPTIONS[settings.rateIndex].label });

      const colorsPanel = QuickSettings.create(400, 0, 'Colors & Actions', container)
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
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'expo-circle'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'expo-circle', undefined, settings.transparentBg);
          }
        })
        .addButton('Reset', () => {
          const { resolution } = settings;
          Object.assign(settings, defaults, { resolution });
          panel.setValue('Text', defaults.text);
          panel.setValue('Font', { index: defaults.fontIndex, label: FONT_OPTIONS[defaults.fontIndex], value: FONT_OPTIONS[defaults.fontIndex] });
          panel.setValue('Font Weight', { index: defaults.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label });
          panel.setValue('Circles', defaults.circles);
          panel.setValue('Min Columns', defaults.minColumns);
          panel.setValue('Max Columns', defaults.maxColumns);
          panel.setValue('Speed', defaults.speed);
          panel.setValue('Char Size', defaults.charSize);
          panel.setValue('Circle Space', defaults.circleSpace);
          panel.setValue('Scale', defaults.scale);
          panel.setValue('Rotation', defaults.rotation);
          panel.setValue('Alternate', defaults.alternate);
          panel.setValue('Random Offset', defaults.randomOffset);
          panel.setValue('Anim Delay', defaults.animDelay);
          easingPanel.setValue('Spacing', { index: defaults.spacingIndex, label: SPACING_OPTIONS[defaults.spacingIndex].label, value: SPACING_OPTIONS[defaults.spacingIndex].label });
          easingPanel.setValue('Easing', { index: defaults.easingIndex, label: EASING_OPTIONS[defaults.easingIndex].label, value: EASING_OPTIONS[defaults.easingIndex].label });
          easingPanel.setValue('Rate Decrease', { index: defaults.rateIndex, label: RATE_OPTIONS[defaults.rateIndex].label, value: RATE_OPTIONS[defaults.rateIndex].label });
          easingPanel.setValue('Rate Amount', defaults.rateAmount);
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

      setupPresetsPanel(container, 'expo-circle', settings, 600, 0, () =>
        generateExpoCircleHTML(settings, FONT_OPTIONS, FONT_WEIGHT_OPTIONS, EASING_OPTIONS, RATE_OPTIONS, SPACING_OPTIONS)
      );
    };

    let displayScale = 1;
    let time = 0;
    let rotationAngle = 0;

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      if (settings.transparentBg) {
        g.clear();
      } else {
        g.background(settings.bgColor);
      }

      const { circles, text, charSize, circleSpace, spacingIndex, minColumns, maxColumns, alternate, randomOffset, animDelay } = settings;

      // Simple seeded random for stable per-circle offsets
      const seededRandom = (seed: number) => {
        const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
      };
      const textLen = text.length;

      if (textLen < 1) return;

      // Get rate and easing functions
      const rateFn = RATE_OPTIONS[settings.rateIndex].fn;
      const easingFn = EASING_OPTIONS[settings.easingIndex].fn;

      // Center of the canvas
      const centerX = w / 2;
      const centerY = h / 2;

      // Calculate max radius (half of the smaller dimension) with scale
      const maxRadius = Math.min(w, h) / 2 * settings.scale;

      // Calculate ring thickness based on number of circles and spacing
      const totalCircleSpace = (circles - 1) * circleSpace;
      const availableRadius = maxRadius - totalCircleSpace;
      const ringThickness = availableRadius / circles;
      const fontSize = ringThickness * charSize * 0.7;

      // Get spacing function
      const spacingFn = SPACING_OPTIONS[spacingIndex].fn;

      // Draw circles from outer to inner (so inner circles draw on top)
      for (let circleIdx = circles - 1; circleIdx >= 0; circleIdx--) {
        // Calculate radius for this circle (outer edge)
        const radius = (circleIdx + 1) * ringThickness + circleIdx * circleSpace;

        // Normalize circle index to 0-1 range for rate function (0 = innermost, 1 = outermost)
        const circleNormalized = circles > 1 ? circleIdx / (circles - 1) : 0;

        // Get rate multiplier for this circle (0 to 1)
        const rawRate = rateFn(circleNormalized);

        // Alternate rotation direction for odd circles
        const rotationDirection = (alternate && circleIdx % 2 === 1) ? -1 : 1;

        // Random angular offset for this circle (stable based on index)
        const circleRandomOffset = seededRandom(circleIdx) * Math.PI * 2 * randomOffset;

        // Animation delay per circle (phase offset in the sine wave)
        const circleAnimDelay = circleIdx * animDelay;

        // Apply rate amount
        const rateMultiplier = 1 - (1 - rawRate) * settings.rateAmount;

        // Calculate this circle's time offset based on rate and delay
        const circleTime = time * rateMultiplier - circleAnimDelay;

        // Sine wave animation for column count (smooth float value)
        const sineValue = (Math.sin(circleTime) + 1) / 2; // 0 to 1

        // Apply easing to the sine wave for animation curve
        const easedValue = easingFn(sineValue);

        const animatedColumns = minColumns + easedValue * (maxColumns - minColumns);

        // Add one fake column to the count for spacing calculation (invisible, prevents overlap)
        const displayColumns = Math.floor(animatedColumns);
        const spacingColumns = animatedColumns + 1;

        // Draw all characters with spacing distribution around the circle
        for (let col = 0; col <= displayColumns; col++) {
          const charIndex = col % textLen;

          // Normalize column index to 0-1 range based on spacing columns (includes fake column)
          const t = spacingColumns > 1 ? col / (spacingColumns - 1) : 0;

          // Apply spacing function to get position (0 to 1 maps to full circle)
          const spacedT = spacingFn(Math.min(t, 1));

          // Map to angle (full circle = 2*PI, starting from top) + rotation offset + random offset
          const angle = spacedT * Math.PI * 2 - Math.PI / 2 + rotationAngle * rotationDirection + circleRandomOffset;

          // Calculate position on circle
          const x = centerX + Math.cos(angle) * radius;
          const y = centerY + Math.sin(angle) * radius;

          g.push();
          g.translate(x, y);
          // Rotate text to be tangent to circle (perpendicular to radius)
          g.rotate(angle + Math.PI / 2);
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
      filename: 'expo-circle',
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
        rotationAngle += settings.rotation;
      });
    };
  },
};

const EC_RENDER_KEYS = [
  'transparentBg', 'bgColor', 'text', 'circles', 'minColumns', 'maxColumns',
  'charSize', 'circleSpace', 'scale', 'rotation', 'alternate', 'randomOffset',
  'animDelay', 'rateAmount', 'fillText', 'strokeColor', 'speed',
] as const;

const EC_GF_WEIGHT: Record<string, string> = { '100': '100', 'normal': '400', '500': '500', 'bold': '700' };
const EC_GF_FAMILY: Record<string, string> = { 'IBM Plex Mono': 'IBM+Plex+Mono', 'Roboto Mono': 'Roboto+Mono' };

function generateExpoCircleHTML(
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

  const gfSlug = EC_GF_FAMILY[fontName];
  const gfWeight = EC_GF_WEIGHT[fontWeightValue] ?? '400';
  const fontLink = gfSlug
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=${gfSlug}:wght@${gfWeight}&display=swap" rel="stylesheet">`
    : '';

  const s: Record<string, unknown> = {};
  for (const key of EC_RENDER_KEYS) { s[key] = settings[key]; }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden;background:${settings.bgColor as string}}canvas{display:block}</style>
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
var rateFn = ${rateFn};
var spacingFn = ${spacingFn};

function seededRandom(seed) {
  var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

(window.__fontsReady || document.fonts.ready.then(function(){return document.fonts.load('16px "'+fontName+'"');})).then(function(){
new p5(function (p) {
  var time = 0;
  var rotationAngle = 0;

  p.setup = function () {
    p.createCanvas(window.innerWidth, window.innerHeight);
    p.noStroke();
  };

  p.draw = function () {
    renderScene(p, p.width, p.height);
    time += S.speed * p.deltaTime * 0.06;
    rotationAngle += S.rotation * p.deltaTime * 0.06;
  };

  p.windowResized = function () {
    p.resizeCanvas(window.innerWidth, window.innerHeight);
  };

  function renderScene(g, w, h) {
    if (S.transparentBg) { g.clear(); } else { g.background(S.bgColor); }

    var text = S.text, textLen = text.length;
    if (textLen < 1) return;

    var centerX = w / 2, centerY = h / 2;
    var maxRadius = Math.min(w, h) / 2 * S.scale;
    var totalCircleSpace = (S.circles - 1) * S.circleSpace;
    var ringThickness = (maxRadius - totalCircleSpace) / S.circles;
    var fontSize = ringThickness * S.charSize * 0.7;

    for (var circleIdx = S.circles - 1; circleIdx >= 0; circleIdx--) {
      var radius = (circleIdx + 1) * ringThickness + circleIdx * S.circleSpace;
      var circleNorm = S.circles > 1 ? circleIdx / (S.circles - 1) : 0;
      var rawRate = rateFn(circleNorm);
      var rotDir = (S.alternate && circleIdx % 2 === 1) ? -1 : 1;
      var circleRandomOffset = seededRandom(circleIdx) * Math.PI * 2 * S.randomOffset;
      var circleAnimDelay = circleIdx * S.animDelay;
      var rateMultiplier = 1 - (1 - rawRate) * S.rateAmount;
      var circleTime = time * rateMultiplier - circleAnimDelay;
      var sineVal = (Math.sin(circleTime) + 1) / 2;
      var animCols = S.minColumns + easingFn(sineVal) * (S.maxColumns - S.minColumns);
      var displayCols = Math.floor(animCols);
      var spacingCols = animCols + 1;

      for (var col = 0; col <= displayCols; col++) {
        var t = spacingCols > 1 ? col / (spacingCols - 1) : 0;
        var angle = spacingFn(Math.min(t, 1)) * Math.PI * 2 - Math.PI / 2 + rotationAngle * rotDir + circleRandomOffset;
        var x = centerX + Math.cos(angle) * radius;
        var y = centerY + Math.sin(angle) * radius;

        g.push();
        g.translate(x, y);
        g.rotate(angle + Math.PI / 2);
        var ctx2d = g.drawingContext;
        ctx2d.font = fontWeight + ' ' + fontSize + 'px "' + fontName + '"';
        ctx2d.textBaseline = 'middle';
        ctx2d.textAlign = 'center';
        if (S.fillText) {
          ctx2d.fillStyle = S.strokeColor;
          ctx2d.fillText(text[col % textLen], 0, 0);
        } else {
          ctx2d.strokeStyle = S.strokeColor;
          ctx2d.lineWidth = 1;
          ctx2d.strokeText(text[col % textLen], 0, 0);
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

export default expoCircleSketch;
