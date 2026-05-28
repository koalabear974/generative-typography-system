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

// Sequence generators
const SEQUENCE_OPTIONS = [
  { label: 'Custom', fn: () => [1] }, // Placeholder, uses custom input
  { label: 'Linear', fn: (n: number) => Array.from({ length: n }, (_, i) => i + 1) },
  { label: 'Quadratic', fn: (n: number) => Array.from({ length: n }, (_, i) => (i + 1) * (i + 1)) },
  { label: 'Cubic', fn: (n: number) => Array.from({ length: n }, (_, i) => (i + 1) * (i + 1) * (i + 1)) },
  { label: 'Fibonacci', fn: (n: number) => { const fib = [1, 1]; for (let i = 2; i < n; i++) fib.push(fib[i - 1] + fib[i - 2]); return fib.slice(0, n); } },
  { label: 'Sine Wave', fn: (n: number) => Array.from({ length: n }, (_, i) => Math.round(Math.sin(i * Math.PI / (n - 1 || 1)) * 10) + 1) },
  { label: 'Triangle', fn: (n: number) => Array.from({ length: n }, (_, i) => i < n / 2 ? i + 1 : n - i) },
  { label: 'Exponential', fn: (n: number) => Array.from({ length: n }, (_, i) => Math.pow(2, i)) },
];

const expoCircle2Sketch: SketchConfig = {
  id: 'expo-circle-2',
  name: 'Expo Circle 2',
  description: 'Concentric circles of text with rotation',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'typo',
      resolution: 0,
      circles: 30,
      innerRadius: 0.1, // Starting radius as fraction of max radius
      charSize: 1,
      circleSpace: 0,
      scale: 1,
      rotation: 0.005,
      alternate: false,
      easingIndex: 8, // Ease In Out Cubic
      animSpeed: 0.01,
      sequenceIndex: 0, // Linear by default
      sequenceCustom: '1-2-3-4-5-6-7-8-9',
      sequenceReverseRepeat: true, // Reverse sequence on each repeat
      maxWords: 20, // Max number of word repeats per circle
      randomOffset: 0, // Random starting angle offset per circle
      randomDelay: 0, // Random animation delay per circle (0-1)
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

    const settings = createPersistentSettings('expo-circle-2', defaults);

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
      const panel = QuickSettings.create(0, 0, 'Expo Circle 2', container)
        .addText('Text', settings.text, (v) => { settings.text = v || 'typo'; })
        .addButton('⟳ Randomize Text', () => { settings.text = randomizeText(); panel.setValue('Text', settings.text); })
        .addDropDown('Font', FONT_OPTIONS, (v) => { settings.fontIndex = v.index; })
        .addDropDown('Font Weight', FONT_WEIGHT_OPTIONS.map(o => o.label), (v) => { settings.fontWeightIndex = v.index; })
        .addRange('Circles', 1, 30, settings.circles, 1, (v) => { settings.circles = v; })
        .addRange('Inner Radius', 0, 0.9, settings.innerRadius, 0.01, (v) => { settings.innerRadius = v; })
        .addRange('Char Size', 0.5, 3, settings.charSize, 0.1, (v) => { settings.charSize = v; })
        .addRange('Circle Space', -20, 50, settings.circleSpace, 1, (v) => { settings.circleSpace = v; })
        .addRange('Scale', 0.1, 2, settings.scale, 0.01, (v) => { settings.scale = v; })
        .addRange('Rotation', -0.05, 0.05, settings.rotation, 0.001, (v) => { settings.rotation = v; })
        .addBoolean('Alternate', settings.alternate, (v) => { settings.alternate = v; })
        .addRange('Random Offset', 0, 1, settings.randomOffset, 0.01, (v) => { settings.randomOffset = v; })
        .addRange('Random Delay', 0, 1, settings.randomDelay, 0.01, (v) => { settings.randomDelay = v; })

      // Set initial dropdown values
      panel.setValue('Font', { index: settings.fontIndex, label: FONT_OPTIONS[settings.fontIndex], value: FONT_OPTIONS[settings.fontIndex] });
      panel.setValue('Font Weight', { index: settings.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label });

      const easingPanel = QuickSettings.create(200, 0, 'Easing', container)
        .addDropDown('Easing', EASING_OPTIONS.map(o => o.label), (v) => { settings.easingIndex = v.index; })
        .addRange('Anim Speed', 0, 0.05, settings.animSpeed, 0.001, (v) => { settings.animSpeed = v; })
        .addDropDown('Sequence', SEQUENCE_OPTIONS.map(o => o.label), (v) => {
          settings.sequenceIndex = v.index;
          // Populate custom sequence field with generated sequence (use 5 as base length)
          if (v.index > 0) {
            const seq = SEQUENCE_OPTIONS[v.index].fn(5);
            settings.sequenceCustom = seq.join('-');
            easingPanel.setValue('Custom Seq', settings.sequenceCustom);
          }
        })
        .addText('Custom Seq', settings.sequenceCustom, (v) => { settings.sequenceCustom = v || '1'; })
        .addBoolean('Reverse Repeat', settings.sequenceReverseRepeat, (v) => { settings.sequenceReverseRepeat = v; })
        .addRange('Max Words', 1, 30, settings.maxWords, 1, (v) => { settings.maxWords = v; });

      // Set initial dropdown values for easing panel
      easingPanel.setValue('Easing', { index: settings.easingIndex, label: EASING_OPTIONS[settings.easingIndex].label, value: EASING_OPTIONS[settings.easingIndex].label });
      easingPanel.setValue('Sequence', { index: settings.sequenceIndex, label: SEQUENCE_OPTIONS[settings.sequenceIndex].label, value: SEQUENCE_OPTIONS[settings.sequenceIndex].label });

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
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'expo-circle-2'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'expo-circle-2', undefined, settings.transparentBg);
          }
        })
        .addButton('Reset', () => {
          const { resolution } = settings;
          Object.assign(settings, defaults, { resolution });
          panel.setValue('Text', defaults.text);
          panel.setValue('Font', { index: defaults.fontIndex, label: FONT_OPTIONS[defaults.fontIndex], value: FONT_OPTIONS[defaults.fontIndex] });
          panel.setValue('Font Weight', { index: defaults.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label });
          panel.setValue('Circles', defaults.circles);
          panel.setValue('Inner Radius', defaults.innerRadius);
          panel.setValue('Char Size', defaults.charSize);
          panel.setValue('Circle Space', defaults.circleSpace);
          panel.setValue('Scale', defaults.scale);
          panel.setValue('Rotation', defaults.rotation);
          panel.setValue('Alternate', defaults.alternate);
          panel.setValue('Random Offset', defaults.randomOffset);
          panel.setValue('Random Delay', defaults.randomDelay);
          easingPanel.setValue('Easing', { index: defaults.easingIndex, label: EASING_OPTIONS[defaults.easingIndex].label, value: EASING_OPTIONS[defaults.easingIndex].label });
          easingPanel.setValue('Anim Speed', defaults.animSpeed);
          easingPanel.setValue('Sequence', { index: defaults.sequenceIndex, label: SEQUENCE_OPTIONS[defaults.sequenceIndex].label, value: SEQUENCE_OPTIONS[defaults.sequenceIndex].label });
          easingPanel.setValue('Custom Seq', defaults.sequenceCustom);
          easingPanel.setValue('Reverse Repeat', defaults.sequenceReverseRepeat);
          easingPanel.setValue('Max Words', defaults.maxWords);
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

      setupPresetsPanel(container, 'expo-circle-2', settings, 600, 0, () =>
        generateExpoCircle2HTML(settings, FONT_OPTIONS, FONT_WEIGHT_OPTIONS, EASING_OPTIONS)
      );
    };

    let displayScale = 1;
    let rotationAngle = 0;
    let time = 0;

    // Parse custom sequence from string like "1-3-6-9-5-3-1"
    const parseCustomSequence = (str: string): number[] => {
      return str.split('-').map(s => Math.max(1, parseInt(s.trim()) || 1));
    };

    // Seeded random function for stable per-circle randomization
    const seededRandom = (seed: number) => {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    // Get word count for a given circle index based on custom sequence
    const getWordCount = (circleIdx: number, maxWords: number): number => {
      const baseSequence = parseCustomSequence(settings.sequenceCustom);
      const seqLen = baseSequence.length;

      // Determine which repetition we're in and position within sequence
      const repetition = Math.floor(circleIdx / seqLen);
      const posInSeq = circleIdx % seqLen;

      // Determine if this repetition should be reversed
      const shouldReverse = settings.sequenceReverseRepeat && repetition % 2 === 1;

      // Get value from sequence
      const idx = shouldReverse ? (seqLen - 1 - posInSeq) : posInSeq;
      const rawValue = baseSequence[idx];

      // Clamp to maxWords
      return Math.min(Math.max(1, rawValue), maxWords);
    };

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      if (settings.transparentBg) {
        g.clear();
      } else {
        g.background(settings.bgColor);
      }

      const { circles, text, charSize, circleSpace, alternate, maxWords } = settings;
      const textLen = text.length;

      if (textLen < 1) return;

      // Center of the canvas
      const centerX = w / 2;
      const centerY = h / 2;

      // Calculate max radius (half of the smaller dimension) with scale
      const maxRadius = Math.min(w, h) / 2 * settings.scale;

      // Calculate inner radius
      const minRadius = maxRadius * settings.innerRadius;

      // Calculate ring thickness based on number of circles and spacing
      const totalCircleSpace = (circles - 1) * circleSpace;
      const availableRadius = maxRadius - minRadius - totalCircleSpace;
      const ringThickness = availableRadius / circles;
      const fontSize = ringThickness * charSize * 0.7;

      // Draw circles from outer to inner (so inner circles draw on top)
      for (let circleIdx = circles - 1; circleIdx >= 0; circleIdx--) {
        // Calculate radius for this circle (starting from minRadius)
        const radius = minRadius + (circleIdx + 1) * ringThickness + circleIdx * circleSpace;

        // Alternate rotation direction for odd circles
        const rotationDirection = (alternate && circleIdx % 2 === 1) ? -1 : 1;

        // Random offset for starting angle per circle
        const randomAngleOffset = settings.randomOffset * seededRandom(circleIdx + 42) * Math.PI * 2;

        // Random delay for animation per circle (use different seed than angle offset)
        const randomTimeDelay = settings.randomDelay * seededRandom(circleIdx + 137) * Math.PI * 2;

        // Determine number of word repeats for this circle using sequence
        const wordCount = getWordCount(circleIdx, maxWords);

        // Measure character widths to calculate angular spacing
        const ctx = g.drawingContext as CanvasRenderingContext2D;
        const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
        ctx.font = `${fontWeight} ${fontSize}px "${FONT_OPTIONS[settings.fontIndex]}"`;

        // Calculate total text width in angular space for a single word
        let singleWordAngularWidth = 0;
        const charAngularWidths: number[] = [];
        for (let i = 0; i < textLen; i++) {
          const charWidth = ctx.measureText(text[i]).width;
          const angularWidth = charWidth / radius;
          charAngularWidths.push(angularWidth);
          singleWordAngularWidth += angularWidth;
        }

        // Total angular width for all words (with space between words)
        const spaceWidth = ctx.measureText(' ').width;
        const spaceAngularWidth = spaceWidth / radius;
        const totalAngularWidth = singleWordAngularWidth * wordCount + spaceAngularWidth * (wordCount - 1);

        // Animation: sine wave from compact (0) to full circle (1)
        // Apply random delay to desynchronize circles
        const easingFn = EASING_OPTIONS[settings.easingIndex].fn;
        const sineValue = (Math.sin(time + randomTimeDelay) + 1) / 2; // 0 to 1
        const easedValue = easingFn(sineValue);

        // Calculate the full circle angular space
        const fullCircleAngle = Math.PI * 2;

        // Interpolate between compact spacing and full circle spacing
        const targetTotalAngle = totalAngularWidth + easedValue * (fullCircleAngle - totalAngularWidth);

        // Calculate total characters including spaces between words
        const totalChars = textLen * wordCount + (wordCount - 1);
        // Calculate extra spacing to distribute between all characters (including wrap-around gap)
        const extraSpacing = (targetTotalAngle - totalAngularWidth) / totalChars;

        // Calculate starting angle so text grows from center in both directions
        // Start position is offset by half the total animated width + random offset
        const startAngle = -Math.PI / 2 + rotationAngle * rotationDirection - targetTotalAngle / 2 + randomAngleOffset;

        // Draw each word
        let currentAngle = startAngle;

        // Build a flat list of all characters (including spaces between words)
        const allChars: { char: string; angularWidth: number }[] = [];
        for (let wordIdx = 0; wordIdx < wordCount; wordIdx++) {
          for (let charIdx = 0; charIdx < textLen; charIdx++) {
            allChars.push({ char: text[charIdx], angularWidth: charAngularWidths[charIdx] });
          }
          // Add space between words (not after last word)
          if (wordIdx < wordCount - 1) {
            allChars.push({ char: ' ', angularWidth: spaceAngularWidth });
          }
        }

        // Draw all characters with evenly distributed extra spacing
        for (let i = 0; i < allChars.length; i++) {
          const { char, angularWidth } = allChars[i];
          const angle = currentAngle;

          // Calculate position on circle
          const x = centerX + Math.cos(angle) * radius;
          const y = centerY + Math.sin(angle) * radius;

          // Only draw non-space characters
          if (char !== ' ') {
            g.push();
            g.translate(x, y);
            // Rotate text to be tangent to circle (perpendicular to radius)
            g.rotate(angle + Math.PI / 2);
            drawFontChar(g, char, fontSize);
            g.pop();
          }

          // Advance angle for next character (base width + animated extra spacing)
          currentAngle += angularWidth;
          if (i < allChars.length - 1) {
            currentAngle += extraSpacing;
          }
        }
      }
    };

    const ctx = {
      p,
      container,
      settings,
      get displayScale() { return displayScale; },
      renderScene,
      filename: 'expo-circle-2',
    };

    p.setup = () => {
      displayScale = createCanvas(p, container, settings.resolution);
      setupQuickSettings((scale) => { displayScale = scale; });
      setupKeyPressed(ctx, () => { rotationAngle = 0; });
      setupWindowResized(ctx, (scale) => { displayScale = scale; });
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene, () => {
        rotationAngle += settings.rotation;
        time += settings.animSpeed;
      });
    };
  },
};

const EC2_RENDER_KEYS = [
  'transparentBg', 'bgColor', 'text', 'circles', 'innerRadius', 'charSize',
  'circleSpace', 'scale', 'rotation', 'alternate', 'randomOffset', 'randomDelay',
  'animSpeed', 'sequenceCustom', 'sequenceReverseRepeat', 'maxWords', 'fillText', 'strokeColor',
] as const;

const EC2_GF_WEIGHT: Record<string, string> = { '100': '100', 'normal': '400', '500': '500', 'bold': '700' };
const EC2_GF_FAMILY: Record<string, string> = { 'IBM Plex Mono': 'IBM+Plex+Mono', 'Roboto Mono': 'Roboto+Mono' };

function generateExpoCircle2HTML(
  settings: Record<string, unknown>,
  fontOptions: string[],
  fontWeightOptions: { label: string; value: string }[],
  easingOptions: { label: string; fn: (t: number) => number }[],
): string {
  const easingFn = easingOptions[settings.easingIndex as number].fn.toString();
  const fontName = fontOptions[settings.fontIndex as number];
  const fontWeightValue = fontWeightOptions[settings.fontWeightIndex as number].value;

  const gfSlug = EC2_GF_FAMILY[fontName];
  const gfWeight = EC2_GF_WEIGHT[fontWeightValue] ?? '400';
  const fontLink = gfSlug
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=${gfSlug}:wght@${gfWeight}&display=swap" rel="stylesheet">`
    : '';

  const s: Record<string, unknown> = {};
  for (const key of EC2_RENDER_KEYS) { s[key] = settings[key]; }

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

function seededRandom(seed) {
  var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function parseCustomSequence(str) {
  return str.split('-').map(function(s) { return Math.max(1, parseInt(s.trim()) || 1); });
}

var parsedSequence = parseCustomSequence(S.sequenceCustom);
var seqLen = parsedSequence.length;

function getWordCount(circleIdx) {
  var rep = Math.floor(circleIdx / seqLen);
  var pos = circleIdx % seqLen;
  var idx = (S.sequenceReverseRepeat && rep % 2 === 1) ? (seqLen - 1 - pos) : pos;
  return Math.min(Math.max(1, parsedSequence[idx]), S.maxWords);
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
    rotationAngle += S.rotation * p.deltaTime * 0.06;
    time += S.animSpeed * p.deltaTime * 0.06;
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
    var minRadius = maxRadius * S.innerRadius;
    var totalCircleSpace = (S.circles - 1) * S.circleSpace;
    var ringThickness = (maxRadius - minRadius - totalCircleSpace) / S.circles;
    var fontSize = ringThickness * S.charSize * 0.7;

    for (var circleIdx = S.circles - 1; circleIdx >= 0; circleIdx--) {
      var radius = minRadius + (circleIdx + 1) * ringThickness + circleIdx * S.circleSpace;
      var rotDir = (S.alternate && circleIdx % 2 === 1) ? -1 : 1;
      var randomAngleOffset = S.randomOffset * seededRandom(circleIdx + 42) * Math.PI * 2;
      var randomTimeDelay = S.randomDelay * seededRandom(circleIdx + 137) * Math.PI * 2;
      var wordCount = getWordCount(circleIdx);

      var ctx2d = g.drawingContext;
      ctx2d.font = fontWeight + ' ' + fontSize + 'px "' + fontName + '"';

      var singleWordAngularWidth = 0;
      var charAngularWidths = [];
      for (var i = 0; i < textLen; i++) {
        var aw = ctx2d.measureText(text[i]).width / radius;
        charAngularWidths.push(aw);
        singleWordAngularWidth += aw;
      }

      var spaceAngularWidth = ctx2d.measureText(' ').width / radius;
      var totalAngularWidth = singleWordAngularWidth * wordCount + spaceAngularWidth * (wordCount - 1);

      var sineVal = (Math.sin(time + randomTimeDelay) + 1) / 2;
      var easedVal = easingFn(sineVal);
      var fullCircle = Math.PI * 2;
      var targetAngle = totalAngularWidth + easedVal * (fullCircle - totalAngularWidth);
      var totalChars = textLen * wordCount + (wordCount - 1);
      var extraSpacing = (targetAngle - totalAngularWidth) / totalChars;
      var startAngle = -Math.PI / 2 + rotationAngle * rotDir - targetAngle / 2 + randomAngleOffset;

      var allChars = [];
      for (var wordIdx = 0; wordIdx < wordCount; wordIdx++) {
        for (var charIdx = 0; charIdx < textLen; charIdx++) {
          allChars.push({ char: text[charIdx], aw: charAngularWidths[charIdx] });
        }
        if (wordIdx < wordCount - 1) allChars.push({ char: ' ', aw: spaceAngularWidth });
      }

      var currentAngle = startAngle;
      for (var j = 0; j < allChars.length; j++) {
        var entry = allChars[j];
        if (entry.char !== ' ') {
          var x = centerX + Math.cos(currentAngle) * radius;
          var y = centerY + Math.sin(currentAngle) * radius;
          g.push();
          g.translate(x, y);
          g.rotate(currentAngle + Math.PI / 2);
          ctx2d.font = fontWeight + ' ' + fontSize + 'px "' + fontName + '"';
          ctx2d.textBaseline = 'middle';
          ctx2d.textAlign = 'center';
          if (S.fillText) {
            ctx2d.fillStyle = S.strokeColor;
            ctx2d.fillText(entry.char, 0, 0);
          } else {
            ctx2d.strokeStyle = S.strokeColor;
            ctx2d.lineWidth = 1;
            ctx2d.strokeText(entry.char, 0, 0);
          }
          g.pop();
        }
        currentAngle += entry.aw;
        if (j < allChars.length - 1) currentAngle += extraSpacing;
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

export default expoCircle2Sketch;
