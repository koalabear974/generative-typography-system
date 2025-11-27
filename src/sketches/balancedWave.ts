import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';
import { RESOLUTION_LABELS, updateCanvasSize, saveAtFullResolution, VIDEO_DURATION_LABELS, VIDEO_DURATIONS, VIDEO_FORMAT_LABELS, GIF_FPS_LABELS, startVideoCapture, isVideoCapturing, isGifRendering } from '../utils/sketchUtils';
import { createCanvas, setupKeyPressed, setupWindowResized, drawWithScale } from '../utils/createSketch';

const FONT_OPTIONS = [
  'IBM Plex Mono',
  'MNKY Elsa',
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

// Easing functions
const EASING_OPTIONS = [
  { label: 'Linear', fn: (t: number) => t },
  { label: 'Ease In Out Cubic', fn: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 },
  { label: 'Ease In Out Quad', fn: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 },
  { label: 'Ease In Out Sine', fn: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2 },
  { label: 'Ease In Out Back', fn: (t: number) => { const c1 = 1.70158; const c2 = c1 * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2; } },
  { label: 'Ease In Out Expo', fn: (t: number) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2 },
  { label: 'Ease In Out Elastic', fn: (t: number) => { const c5 = (2 * Math.PI) / 4.5; return t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2 : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1; } },
];

const balancedWaveSketch: SketchConfig = {
  id: 'balanced-wave',
  name: 'Balanced Wave',
  description: 'Rows of text with animated letter spacing wave',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'balance',
      resolution: 0,
      rows: 8,
      speed: 0.02,
      charSize: 1,
      lineSpace: 0,
      startOffset: 0, // 0 = start of page, negative = before, positive = towards middle
      endOffset: 0, // 0 = end of page, negative = towards middle, positive = beyond
      mirror: false, // Double rows and inverse animation on bottom half
      bgColor: '#000000',
      strokeColor: '#ffffff',
      fontIndex: 2, // Roboto Mono
      fontWeightIndex: 2, // Medium
      easingIndex: 3, // Ease In Out expo
      fillText: true,
      videoDuration: 0,
      videoFormat: 0,
      gifFps: 1,
    };

    const settings = { ...defaults };

    // Helper to draw a character using font
    const drawFontChar = (g: p5 | p5.Graphics, char: string, size: number) => {
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      ctx.font = `${fontWeight} ${size}px "${FONT_OPTIONS[settings.fontIndex]}"`;
      ctx.textBaseline = 'middle';
      if (settings.fillText) {
        ctx.fillStyle = settings.strokeColor;
        ctx.fillText(char, 0, 0);
      } else {
        ctx.strokeStyle = settings.strokeColor;
        ctx.lineWidth = 1;
        ctx.strokeText(char, 0, 0);
      }
    };

    // Measure text width
    const measureChar = (g: p5 | p5.Graphics, char: string, size: number): number => {
      const fontWeight = FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].value;
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      ctx.font = `${fontWeight} ${size}px "${FONT_OPTIONS[settings.fontIndex]}"`;
      return ctx.measureText(char).width;
    };

    // ============================================
    // QUICK SETTINGS PANEL CONFIGURATION
    // ============================================
    const setupQuickSettings = (setDisplayScale: (scale: number) => void) => {
      const panel = QuickSettings.create(0, 0, 'Balanced Wave', container)
        .addText('Text', settings.text, (v) => { settings.text = v || 'WAVE'; })
        .addDropDown('Font', FONT_OPTIONS, (v) => { settings.fontIndex = v.index; })
        .addDropDown('Font Weight', FONT_WEIGHT_OPTIONS.map(o => o.label), (v) => { settings.fontWeightIndex = v.index; })
        .addDropDown('Easing', EASING_OPTIONS.map(o => o.label), (v) => { settings.easingIndex = v.index; })
        .addRange('Rows', 1, 20, settings.rows, 1, (v) => { settings.rows = v; })
        .addRange('Speed', 0, 0.1, settings.speed, 0.001, (v) => { settings.speed = v; })
        .addRange('Char Size', 0.5, 3, settings.charSize, 0.1, (v) => { settings.charSize = v; })
        .addRange('Line Space', 0, 100, settings.lineSpace, 1, (v) => { settings.lineSpace = v; })
        .addRange('Start Offset', -500, 500, settings.startOffset, 10, (v) => { settings.startOffset = v; })
        .addRange('End Offset', -500, 500, settings.endOffset, 10, (v) => { settings.endOffset = v; })
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })

      // Set initial dropdown values
      panel.setValue('Font', { index: settings.fontIndex, label: FONT_OPTIONS[settings.fontIndex], value: FONT_OPTIONS[settings.fontIndex] });
      panel.setValue('Font Weight', { index: settings.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[settings.fontWeightIndex].label });
      panel.setValue('Easing', { index: settings.easingIndex, label: EASING_OPTIONS[settings.easingIndex].label, value: EASING_OPTIONS[settings.easingIndex].label });

      const colorsPanel = QuickSettings.create(200, 0, 'Colors & Actions', container)
        .addDropDown('Resolution', RESOLUTION_LABELS, (v) => {
          settings.resolution = v.index;
          setDisplayScale(updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight));
        })
        .addColor('Background', settings.bgColor, (v) => { settings.bgColor = v; })
        .addColor('Stroke', settings.strokeColor, (v) => { settings.strokeColor = v; })
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'balanced-wave'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'balanced-wave');
          }
        })
        .addButton('Reset', () => {
          const { resolution } = settings;
          Object.assign(settings, defaults, { resolution });
          panel.setValue('Text', defaults.text);
          panel.setValue('Font', { index: defaults.fontIndex, label: FONT_OPTIONS[defaults.fontIndex], value: FONT_OPTIONS[defaults.fontIndex] });
          panel.setValue('Font Weight', { index: defaults.fontWeightIndex, label: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label, value: FONT_WEIGHT_OPTIONS[defaults.fontWeightIndex].label });
          panel.setValue('Easing', { index: defaults.easingIndex, label: EASING_OPTIONS[defaults.easingIndex].label, value: EASING_OPTIONS[defaults.easingIndex].label });
          panel.setValue('Rows', defaults.rows);
          panel.setValue('Speed', defaults.speed);
          panel.setValue('Char Size', defaults.charSize);
          panel.setValue('Line Space', defaults.lineSpace);
          panel.setValue('Start Offset', defaults.startOffset);
          panel.setValue('End Offset', defaults.endOffset);
          panel.setValue('Mirror', defaults.mirror);
          colorsPanel.setValue('Background', defaults.bgColor);
          colorsPanel.setValue('Stroke', defaults.strokeColor);
        })
        .setCollapsible(true)
        .collapse();
    };

    let time = 0;
    let displayScale = 1;

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      g.background(settings.bgColor);

      const { rows, text, charSize, lineSpace, mirror } = settings;
      const textLen = text.length;

      if (textLen < 2) return; // Need at least 2 characters

      // When mirror is enabled, we double the rows
      const totalRows = mirror ? rows * 2 - 1 : rows;
      
      // Calculate row height
      const totalLineSpace = (totalRows - 1) * lineSpace;
      const availableHeight = h - totalLineSpace;
      const rowHeight = availableHeight / totalRows;
      const fontSize = rowHeight * charSize * 0.8;

      // Measure all character widths
      const charWidths: number[] = [];
      let totalCharWidth = 0;
      for (let i = 0; i < textLen; i++) {
        const charWidth = measureChar(g, text[i], fontSize);
        charWidths.push(charWidth);
        totalCharWidth += charWidth;
      }

      for (let row = 0; row < totalRows; row++) {
        const rowY = rowHeight / 2 + row * (rowHeight + lineSpace);

        // Determine if this row is in the mirrored (bottom) half
        const isBottomHalf = mirror && row >= rows;
        // For phase calculation, use the row index within its half
        const rowIndexInHalf = isBottomHalf ? row - rows : row;

        // Animate the wave - phase offset per row
        const rowPhase = rowIndexInHalf * 0.3;
        const waveTime = time + rowPhase;

        // Wave value from 0 to 1: 0 = letters at left, 1 = letters at right
        // Invert for bottom half (mirrored)
        let waveValue = (Math.sin(waveTime) + 1) / 2;
        if (isBottomHalf) {
          waveValue = 1 - waveValue;
        }

        // Apply easing to the wave progress
        const easeFn = EASING_OPTIONS[settings.easingIndex].fn;
        const progress = easeFn(waveValue);

        // First char fixed at start point
        // All other chars move from start to end based on progress
        // At progress=0: all chars (except first) squished near the first char
        // At progress=1: all chars (except first) at the imaginary end point

        // The start point where the first character sits
        // 0 = start of page, negative = before (off screen), positive = towards middle
        const startPoint = settings.startOffset;

        // The imaginary end point where letters travel to
        // 0 = end of page (w), negative = towards middle, positive = beyond
        const endPoint = w + settings.endOffset;

        // Left bound: right edge of first char (from start point)
        const leftBound = startPoint + charWidths[0];

        // Draw first character (fixed at start point)
        g.push();
        g.translate(startPoint, rowY);
        drawFontChar(g, text[0], fontSize);
        g.pop();

        // Draw all other characters (including last) - they all move
        const movingCount = textLen - 1; // Number of moving characters

        for (let i = 1; i < textLen; i++) {
          const charIndex = i - 1; // 0-based index among moving chars

          // Each character has its own position in the "spread out" state
          const charRatio = movingCount > 1 ? charIndex / (movingCount - 1) : 0.5;

          // Calculate cumulative width of chars before this one (for stacking at left)
          let stackWidthBefore = 0;
          for (let j = 1; j < i; j++) {
            stackWidthBefore += charWidths[j];
          }

          // Calculate cumulative width of chars from this one to the end (for stacking at right)
          let stackWidthFromHere = 0;
          for (let j = i; j < textLen; j++) {
            stackWidthFromHere += charWidths[j];
          }

          // Left position (stacked at left): each char stacks after previous
          const leftPos = leftBound + stackWidthBefore;

          // Right position (stacked at end point): chars stack backwards from end point
          const rightPos = endPoint - stackWidthFromHere;

          // Middle position (spread out evenly between leftBound and endPoint)
          const totalMovingCharsWidth = totalCharWidth - charWidths[0];
          const spreadRange = endPoint - leftBound - totalMovingCharsWidth;
          const middlePos = leftBound + stackWidthBefore + charRatio * spreadRange;

          // Interpolate: at progress 0 -> leftPos, at 0.5 -> middlePos, at 1 -> rightPos
          let xPos: number;
          if (progress < 0.5) {
            // From left stack to spread
            const t = progress * 2; // 0 to 1
            xPos = leftPos + t * (middlePos - leftPos);
          } else {
            // From spread to right stack
            const t = (progress - 0.5) * 2; // 0 to 1
            xPos = middlePos + t * (rightPos - middlePos);
          }

          g.push();
          g.translate(xPos, rowY);
          drawFontChar(g, text[i], fontSize);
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
      filename: 'balanced-wave',
    };

    p.setup = () => {
      displayScale = createCanvas(p, container, settings.resolution);
      setupQuickSettings((scale) => { displayScale = scale; });
      setupKeyPressed(ctx, () => { time = 0; });
      setupWindowResized(ctx, (scale) => { displayScale = scale; });
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene, () => {
        time += settings.speed*0.5;
      });
    };
  },
};

export default balancedWaveSketch;
