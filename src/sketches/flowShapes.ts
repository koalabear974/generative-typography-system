import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';
import { RESOLUTION_LABELS, updateCanvasSize, saveAtFullResolution, VIDEO_DURATION_LABELS, VIDEO_DURATIONS, VIDEO_FORMAT_LABELS, GIF_FPS_LABELS, startVideoCapture, isVideoCapturing, isGifRendering, getShowFps, setShowFps, toggleFullView, createPersistentSettings, randomizeText } from '../utils/sketchUtils';
import { createCanvas, setupKeyPressed, setupWindowResized, drawWithScale } from '../utils/createSketch';
import { setupPresetsPanel } from '../utils/presetsPanel';
import { drawChar } from '../utils/drawChars';

const FLOW_DIRECTIONS = ['Horizontal', 'Vertical', 'Centered Circle', 'Dual Circle TR-BL', 'Dual Circle TL-BR', 'Arc Bottom', 'Vertical Arcs', 'Horizontal Split', 'Vertical Split'];

const flowShapesSketch: SketchConfig = {
  id: 'flow-shapes',
  name: 'Flow Shapes',
  description: 'Flowing grid of text with perspective scaling',
  sketch: (p: p5, container: HTMLElement) => {
    const defaults = {
      text: 'typo',
      resolution: 0,
      flowDirection: 0,
      rows: 20,
      speed: 0.02,
      scale: 1,
      charSize: 1,
      lineSpace: 5,
      linePadding: 0,
      strokeWeight: 1,
      tracking: 2,
      mirror: false,
      mirrorSpeed: false,
      letterGrowth: true,
      flipGrowth: false,
      debugGrid: false,
      bgColor: '#000000',
      transparentBg: false,
      strokeColor: '#ffffff',
      videoDuration: 0, // Index into VIDEO_DURATIONS (3s)
      videoFormat: 0, // Index into VIDEO_FORMATS (WebM)
      gifFps: 1, // Index into GIF_FPS_OPTIONS (15fps)
    };

    const settings = createPersistentSettings('flow-shapes', defaults);

    // ============================================
    // QUICK SETTINGS PANEL CONFIGURATION
    // ============================================
    const setupQuickSettings = (setDisplayScale: (scale: number) => void) => {
      // Main settings panel
      const panel = QuickSettings.create(0, 0, 'Flow Shapes', container)
        // Text input
        .addText('Text', settings.text, (v) => { settings.text = v || '////'; })
        .addButton('⟳ Randomize Text', () => { settings.text = randomizeText(); panel.setValue('Text', settings.text); })

        .addDropDown('Flow Direction', FLOW_DIRECTIONS, (v) => { settings.flowDirection = v.index; })

        // Layout
        .addRange('Rows', 1, 60, settings.rows, 1, (v) => { settings.rows = v; })
        .addRange('Speed', 0, 2, settings.speed, 0.01, (v) => { settings.speed = v; })

        // Size & Spacing
        .addRange('Scale', 0.1, 3, settings.scale, 0.01, (v) => { settings.scale = v; })
        .addRange('Char Size', 0.1, 2, settings.charSize, 0.01, (v) => { settings.charSize = v; })
        .addRange('Line Space', -40, 40, settings.lineSpace, 1, (v) => { settings.lineSpace = v; })
        .addRange('Line/Center Padding', -100, 200, settings.linePadding, 1, (v) => { settings.linePadding = v; })
        // .addRange('Stroke Weight', 0.5, 4, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; })
        .addRange('Letter Spacing', 0, 5, settings.tracking, 0.01, (v) => { settings.tracking = v; })

        // Toggles
        .addBoolean('Letter Growth', settings.letterGrowth, (v) => { settings.letterGrowth = v; })
        .addBoolean('Flip Growth', settings.flipGrowth, (v) => { settings.flipGrowth = v; })
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })
        .addBoolean('Mirror Speed', settings.mirrorSpeed, (v) => { settings.mirrorSpeed = v; })

      // Colors & Actions panel (collapsible, positioned below main panel)
      const colorsPanel = QuickSettings.create(200, 0, 'Colors & Actions', container)
        // Resolution & Direction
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
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'flow-shapes'))
        .addDropDown('Video Format', VIDEO_FORMAT_LABELS, (v) => { settings.videoFormat = v.index; })
        .addDropDown('Video Duration', VIDEO_DURATION_LABELS, (v) => { settings.videoDuration = v.index; })
        .addDropDown('GIF FPS', GIF_FPS_LABELS, (v) => { settings.gifFps = v.index; })
        .addButton('Record Video', () => {
          if (isVideoCapturing() || isGifRendering()) return;
          const canvas = (p as unknown as { canvas?: HTMLCanvasElement }).canvas;
          if (canvas) {
            const duration = VIDEO_DURATIONS[settings.videoDuration];
            startVideoCapture(canvas, duration, settings.videoFormat, settings.gifFps, 'flow-shapes', undefined, settings.transparentBg);
          }
        })
        .addButton('Reset', () => {
          const { resolution, flowDirection } = settings;
          Object.assign(settings, defaults, { resolution, flowDirection });
          panel.setValue('Text', defaults.text);
          panel.setValue('Rows', defaults.rows);
          panel.setValue('Speed', defaults.speed);
          panel.setValue('Scale', defaults.scale);
          panel.setValue('Char Size', defaults.charSize);
          panel.setValue('Line Space', defaults.lineSpace);
          panel.setValue('Line/Center Padding', defaults.linePadding);
          // panel.setValue('Stroke Weight', defaults.strokeWeight);
          panel.setValue('Letter Spacing', defaults.tracking);
          panel.setValue('Letter Growth', defaults.letterGrowth);
          panel.setValue('Flip Growth', defaults.flipGrowth);
          panel.setValue('Mirror', defaults.mirror);
          panel.setValue('Mirror Speed', defaults.mirrorSpeed);
          colorsPanel.setValue('Background', defaults.bgColor);
          colorsPanel.setValue('Transparent BG', defaults.transparentBg);
          colorsPanel.setValue('Stroke', defaults.strokeColor);
        })
        .setCollapsible(true)
        .collapse();

      panel.setValue('Flow Direction', { index: settings.flowDirection });
      colorsPanel.setValue('Resolution', { index: settings.resolution });
      colorsPanel.setValue('Video Format', { index: settings.videoFormat });
      colorsPanel.setValue('Video Duration', { index: settings.videoDuration });
      colorsPanel.setValue('GIF FPS', { index: settings.gifFps });

      setupPresetsPanel(container, 'flow-shapes', settings, 400, 0, () =>
        generateFlowShapesHTML(settings)
      );
    };


    let mover = 1;
    let displayScale = 1;

    const drawDebugRect = (g: p5 | p5.Graphics, typeX: number, typeY: number) => {
      if (!settings.debugGrid) return;
      g.push();
      g.stroke(255, 0, 0);
      g.strokeWeight(0.5);
      g.noFill();
      g.rect(0, 0, typeX, typeY);
      g.pop();
    };

    const renderHorizontal = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, mirrorSpeed, strokeWeight, letterGrowth, flipGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const step = (rows * rows + rows) / 2;
      // lineSpace affects char size (original behavior)
      const baseYBlock = mirror
        ? (h - rows * lineSpace * 2) / (step * 2)
        : (h - (rows - 1) * lineSpace) / step;
      // Uniform size when letterGrowth is off (use average size)
      const uniformBaseY = mirror
        ? (h - rows * lineSpace * 2) / (rows * 2)
        : (h - (rows - 1) * lineSpace) / rows;

      // flipGrowth reverses which end has big chars
      // Without flip: big chars at top (non-mirror) or at edges (mirror)
      // With flip: big chars at bottom (non-mirror) or in middle (mirror)

      // Draw first half (top half in mirror mode, full in non-mirror)
      // firstHalfFromTop: start at top and grow downward
      const firstHalfFromTop = !flipGrowth;
      let currentY = firstHalfFromTop ? 0 : (mirror ? h / 2 : h);
      for (let j = 0; j < rows; j++) {
        const charsInRow = (j + 1) * textLen;
        const baseTypeX = w / (charsInRow + (charsInRow - 1) * tracking);
        const track = baseTypeX * tracking;
        const baseTypeY = letterGrowth ? baseYBlock * (rows - j) : uniformBaseY;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalWidth = w + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

        if (!firstHalfFromTop) {
          currentY -= baseTypeY + lineSpace + linePadding;
        }

        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseX = k * baseTypeX + k * track + textLen * baseTypeX * i + textLen * track * i;

            g.push();
            g.translate(baseX - scrollOffset, currentY);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(baseX - scrollOffset + totalWidth, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        if (firstHalfFromTop) {
          currentY += baseTypeY + lineSpace + linePadding;
        }
      }

      // Draw mirrored half (bottom half)
      if (mirror) {
        // mirrorHalfFromBottom: start at bottom and grow upward
        const mirrorHalfFromBottom = !flipGrowth;
        currentY = mirrorHalfFromBottom ? h : h / 2;
        for (let j = 0; j < rows; j++) {
          const charsInRow = (j + 1) * textLen;
          const baseTypeX = w / (charsInRow + (charsInRow - 1) * tracking);
          const track = baseTypeX * tracking;
          const baseTypeY = letterGrowth ? baseYBlock * (rows - j) : uniformBaseY;
          const typeX = baseTypeX * charSize;
          const typeY = baseTypeY * charSize;
          const totalWidth = w + track;
          const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

          if (mirrorHalfFromBottom) {
            currentY -= baseTypeY + lineSpace + linePadding;
          }

          for (let i = 0; i < j + 1; i++) {
            for (let k = 0; k < textLen; k++) {
              const baseX = k * baseTypeX + k * track + textLen * baseTypeX * i + textLen * track * i;
              const offsetX = mirrorSpeed ? scrollOffset : -scrollOffset;
              const wrapOffset = mirrorSpeed ? -totalWidth : totalWidth;

              g.push();
              g.translate(baseX + offsetX, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();

              if (speedBlock > 0) {
                g.push();
                g.translate(baseX + offsetX + wrapOffset, currentY);
                drawChar(g, text[k], typeX, typeY, SA);
                drawDebugRect(g, typeX, typeY);
                g.pop();
              }
            }
          }
          if (!mirrorHalfFromBottom) {
            currentY += baseTypeY + lineSpace + linePadding;
          }
        }
      }
    };

    const renderVertical = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, mirrorSpeed, strokeWeight, letterGrowth, flipGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const step = (rows * rows + rows) / 2;
      // lineSpace affects char size (original behavior)
      const baseXBlock = mirror
        ? (w - rows * lineSpace * 2) / (step * 2)
        : (w - (rows - 1) * lineSpace) / step;
      // Uniform size when letterGrowth is off
      const uniformBaseX = mirror
        ? (w - rows * lineSpace * 2) / (rows * 2)
        : (w - (rows - 1) * lineSpace) / rows;

      // flipGrowth reverses which end has big chars
      // Without flip: big chars at left (non-mirror) or at edges (mirror)
      // With flip: big chars at right (non-mirror) or in middle (mirror)

      // Draw first half (left half in mirror mode, full in non-mirror)
      const firstHalfFromLeft = !flipGrowth;
      let currentX = firstHalfFromLeft ? 0 : (mirror ? w / 2 : w);
      for (let j = 0; j < rows; j++) {
        const charsInCol = (j + 1) * textLen;
        const baseTypeY = h / (charsInCol + (charsInCol - 1) * tracking);
        const track = baseTypeY * tracking;
        const baseTypeX = letterGrowth ? baseXBlock * (rows - j) : uniformBaseX;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalHeight = h + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;

        if (!firstHalfFromLeft) {
          currentX -= baseTypeX + lineSpace + linePadding;
        }

        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseY = k * baseTypeY + k * track + textLen * baseTypeY * i + textLen * track * i;

            g.push();
            g.translate(currentX, baseY - scrollOffset);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(currentX, baseY - scrollOffset + totalHeight);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        if (firstHalfFromLeft) {
          currentX += baseTypeX + lineSpace + linePadding;
        }
      }

      // Draw mirrored half (right half)
      if (mirror) {
        const mirrorHalfFromRight = !flipGrowth;
        currentX = mirrorHalfFromRight ? w : w / 2;
        for (let j = 0; j < rows; j++) {
          const charsInCol = (j + 1) * textLen;
          const baseTypeY = h / (charsInCol + (charsInCol - 1) * tracking);
          const track = baseTypeY * tracking;
          const baseTypeX = letterGrowth ? baseXBlock * (rows - j) : uniformBaseX;
          const typeX = baseTypeX * charSize;
          const typeY = baseTypeY * charSize;
          const totalHeight = h + track;
          const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;

          if (mirrorHalfFromRight) {
            currentX -= baseTypeX + lineSpace + linePadding;
          }

          for (let i = 0; i < j + 1; i++) {
            for (let k = 0; k < textLen; k++) {
              const baseY = k * baseTypeY + k * track + textLen * baseTypeY * i + textLen * track * i;
              const offsetY = mirrorSpeed ? scrollOffset : -scrollOffset;
              const wrapOffset = mirrorSpeed ? -totalHeight : totalHeight;

              g.push();
              g.translate(currentX, baseY + offsetY);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();

              if (speedBlock > 0) {
                g.push();
                g.translate(currentX, baseY + offsetY + wrapOffset);
                drawChar(g, text[k], typeX, typeY, SA);
                drawDebugRect(g, typeX, typeY);
                g.pop();
              }
            }
          }
          if (!mirrorHalfFromRight) {
            currentX += baseTypeX + lineSpace + linePadding;
          }
        }
      }
    };

    const renderCircleFlow = (
      g: p5 | p5.Graphics,
      centers: { x: number; y: number }[],
      maxRadius: number
    ) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, strokeWeight, letterGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;
      const centerPadding = linePadding;

      const step = (rows * rows + rows) / 2;
      const baseRadiusBlock = (maxRadius - (rows - 1) * lineSpace - centerPadding) / step;
      // Uniform size when letterGrowth is off
      const uniformBaseHeight = (maxRadius - (rows - 1) * lineSpace - centerPadding) / rows;

      for (const center of centers) {
        if (mirror) {
          // Mirror mode: draw from outside inward (larger chars outside, smaller inside)
          let outerRadius = maxRadius;
          for (let j = 0; j < rows; j++) {
            const charsInRing = (j + 1) * textLen;
            const baseCharHeight = letterGrowth ? baseRadiusBlock * (rows - j) : uniformBaseHeight;
            const ringRadius = outerRadius - baseCharHeight / 2;
            const circumference = 2 * Math.PI * ringRadius;
            const baseCharWidth = circumference / (charsInRing + (charsInRing - 1) * tracking);
            const charWidth = baseCharWidth * charSize;
            const charHeight = baseCharHeight * charSize;
            const angleStep = (2 * Math.PI) / (charsInRing + (charsInRing - 1) * tracking);
            const scrollAngle = (mover * speedBlock * (rows - j) * 0.01) % (2 * Math.PI);

            for (let i = 0; i < j + 1; i++) {
              for (let k = 0; k < textLen; k++) {
                const charIndex = i * textLen + k;
                const baseAngle = charIndex * angleStep * (1 + tracking);
                const angle = baseAngle + scrollAngle;

                const x = center.x + Math.cos(angle - Math.PI / 2) * ringRadius;
                const y = center.y + Math.sin(angle - Math.PI / 2) * ringRadius;

                g.push();
                g.translate(x, y);
                g.rotate(angle);
                g.translate(-charWidth / 2, -charHeight / 2);
                drawChar(g, text[k], charWidth, charHeight, SA);
                drawDebugRect(g, charWidth, charHeight);
                g.pop();
              }
            }
            outerRadius -= baseCharHeight + lineSpace;
          }
        } else {
          // Normal mode: draw from center outward
          let currentRadius = centerPadding;
          for (let j = 0; j < rows; j++) {
            const charsInRing = (j + 1) * textLen;
            const ringRadius = currentRadius + baseRadiusBlock * (j + 1);
            const circumference = 2 * Math.PI * ringRadius;
            const baseCharWidth = circumference / (charsInRing + (charsInRing - 1) * tracking);
            const baseCharHeight = letterGrowth ? baseRadiusBlock * (rows - j) : uniformBaseHeight;
            const charWidth = baseCharWidth * charSize;
            const charHeight = baseCharHeight * charSize;
            const angleStep = (2 * Math.PI) / (charsInRing + (charsInRing - 1) * tracking);
            const scrollAngle = (mover * speedBlock * (rows - j) * 0.01) % (2 * Math.PI);

            for (let i = 0; i < j + 1; i++) {
              for (let k = 0; k < textLen; k++) {
                const charIndex = i * textLen + k;
                const baseAngle = charIndex * angleStep * (1 + tracking);
                const angle = baseAngle - scrollAngle;

                const x = center.x + Math.cos(angle - Math.PI / 2) * ringRadius;
                const y = center.y + Math.sin(angle - Math.PI / 2) * ringRadius;

                g.push();
                g.translate(x, y);
                g.rotate(angle);
                g.translate(-charWidth / 2, -charHeight / 2);
                drawChar(g, text[k], charWidth, charHeight, SA);
                drawDebugRect(g, charWidth, charHeight);
                g.pop();
              }
            }
            currentRadius += baseCharHeight + lineSpace;
          }
        }
      }
    };

    const renderCircle = (g: p5 | p5.Graphics, w: number, h: number) => {
      renderCircleFlow(g, [{ x: w / 2, y: h / 2 }], Math.min(w, h) / 2);
    };

    const renderArcBottom = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, strokeWeight, letterGrowth, flipGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      // Arcs go from bottom-left corner to bottom-right corner, curving upward
      // If flipGrowth, arcs go from top-left to top-right, curving downward
      const leftX = 0;
      const bottomY = flipGrowth ? 0 : h;

      const step = (rows * rows + rows) / 2;
      const heightStep = (h - lineSpace * (rows - 1) - linePadding) / step;
      // Uniform size when letterGrowth is off
      const uniformHeightStep = (h - lineSpace * (rows - 1) - linePadding) / rows;

      if (mirror) {
        // Mirror mode: draw from top inward (larger chars at top, smaller at bottom)
        let currentHeight = h - linePadding;
        for (let j = 0; j < rows; j++) {
          const charsInArc = (j + 1) * textLen;
          const baseCharHeight = letterGrowth ? heightStep * (rows - j) : uniformHeightStep;
          const arcHeight = currentHeight - baseCharHeight / 2;
          const baseCharWidth = w / (charsInArc + (charsInArc - 1) * tracking);
          const charWidth = baseCharWidth * charSize;
          const charHeight = baseCharHeight * charSize;
          const scrollOffset = (mover * speedBlock * (rows - j)) % (w + baseCharWidth);

          for (let i = 0; i < j + 1; i++) {
            for (let k = 0; k < textLen; k++) {
              const charIndex = i * textLen + k;
              const t = (charIndex * (1 + tracking) + 0.5) / (charsInArc + (charsInArc - 1) * tracking);
              const baseX = leftX + t * w;

              // Half ellipse: y = bottomY -/+ arcHeight * sqrt(1 - (2t-1)^2)
              const arcT = (baseX + scrollOffset) / w;
              const wrappedT = ((arcT % 1) + 1) % 1;
              const x = wrappedT * w;
              const normalizedT = 2 * wrappedT - 1; // Map [0,1] to [-1,1]
              const ellipseY = Math.sqrt(Math.max(0, 1 - normalizedT * normalizedT));
              const y = flipGrowth ? bottomY + arcHeight * ellipseY : bottomY - arcHeight * ellipseY;

              // Tangent angle for rotation (derivative of ellipse)
              const arcDirection = flipGrowth ? -1 : 1;
              const tangentAngle = Math.atan2(
                arcDirection * arcHeight * normalizedT / (Math.sqrt(Math.max(0.001, 1 - normalizedT * normalizedT))),
                w / 2
              );

              g.push();
              g.translate(x, y);
              g.rotate(tangentAngle);
              g.translate(-charWidth / 2, -charHeight / 2);
              drawChar(g, text[k], charWidth, charHeight, SA);
              drawDebugRect(g, charWidth, charHeight);
              g.pop();
            }
          }
          currentHeight -= baseCharHeight + lineSpace;
        }
      } else {
        // Normal mode: draw from bottom outward (larger chars at bottom, smaller at top)
        let currentHeight = linePadding;
        for (let j = 0; j < rows; j++) {
          const charsInArc = (j + 1) * textLen;
          const baseCharHeight = letterGrowth ? heightStep * (rows - j) : uniformHeightStep;
          currentHeight += baseCharHeight;
          const arcHeight = currentHeight - baseCharHeight / 2;
          const baseCharWidth = w / (charsInArc + (charsInArc - 1) * tracking);
          const charWidth = baseCharWidth * charSize;
          const charHeight = baseCharHeight * charSize;
          const scrollOffset = (mover * speedBlock * (rows - j)) % (w + baseCharWidth);

          for (let i = 0; i < j + 1; i++) {
            for (let k = 0; k < textLen; k++) {
              const charIndex = i * textLen + k;
              const t = (charIndex * (1 + tracking) + 0.5) / (charsInArc + (charsInArc - 1) * tracking);
              const baseX = leftX + t * w;

              // Half ellipse: y = bottomY -/+ arcHeight * sqrt(1 - (2t-1)^2)
              const arcT = (baseX - scrollOffset) / w;
              const wrappedT = ((arcT % 1) + 1) % 1;
              const x = wrappedT * w;
              const normalizedT = 2 * wrappedT - 1; // Map [0,1] to [-1,1]
              const ellipseY = Math.sqrt(Math.max(0, 1 - normalizedT * normalizedT));
              const y = flipGrowth ? bottomY + arcHeight * ellipseY : bottomY - arcHeight * ellipseY;

              // Tangent angle for rotation (derivative of ellipse)
              const arcDirection = flipGrowth ? -1 : 1;
              const tangentAngle = Math.atan2(
                arcDirection * arcHeight * normalizedT / (Math.sqrt(Math.max(0.001, 1 - normalizedT * normalizedT))),
                w / 2
              );

              g.push();
              g.translate(x, y);
              g.rotate(tangentAngle);
              g.translate(-charWidth / 2, -charHeight / 2);
              drawChar(g, text[k], charWidth, charHeight, SA);
              drawDebugRect(g, charWidth, charHeight);
              g.pop();
            }
          }
          currentHeight += lineSpace;
        }
      }
    };

    const renderVerticalArcs = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, strokeWeight } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      // All circles are equal, lineSpace controls circle width
      const circleHeight = (h * 2) / 3;
      const baseCircleWidth = w / rows;
      const circleWidth = baseCircleWidth + lineSpace*2;
      const radiusX = circleWidth / 2;
      const radiusY = circleHeight / 2;

      // Repeat text 10 times around each circle
      const textRepeat = 8;
      const charsInCircle = textLen * textRepeat;
      const circumference = 2 * Math.PI * Math.sqrt((radiusX * radiusX + radiusY * radiusY) / 2);
      // Fixed char height, not affected by tracking
      const baseCharHeight = circumference / charsInCircle;
      const charWidth = circleWidth * charSize *0.3;
      const charHeight = baseCharHeight * charSize * 2.5 *0.3;
      // Angle step includes tracking for spacing between letters
      const angleStep = (2 * Math.PI) / charsInCircle;

      // linePadding controls spacing between circle centers
      const circleSpacing = baseCircleWidth + linePadding;
      // Calculate total width and offset to center all circles
      const totalWidth = circleSpacing * rows;
      const offsetX = (w - totalWidth) / 2 + circleSpacing / 2;

      for (let j = 0; j < rows; j++) {
        const circleCenterX = offsetX + j * circleSpacing;
        const circleCenterY = h / 2;
        const scrollAngle = (mover * speedBlock * 0.01) % (2 * Math.PI);
        const direction = mirror ? 1 : -1;

        for (let i = 0; i < charsInCircle; i++) {
          const baseAngle = i * angleStep + i * tracking * 0.01 - Math.PI / 2;
          const angle = baseAngle + direction * scrollAngle;

          const x = circleCenterX + Math.cos(angle) * radiusX;
          const y = circleCenterY + Math.sin(angle) * radiusY;

          // Tangent angle for ellipse
          const tangentAngle = Math.atan2(
            Math.cos(angle) * radiusY,
            -Math.sin(angle) * radiusX
          );

          g.push();
          g.translate(x, y);
          g.rotate(tangentAngle);
          g.translate(-charWidth / 2, -charHeight / 2);
          drawChar(g, text[i % textLen], charWidth, charHeight, SA);
          drawDebugRect(g, charWidth, charHeight);
          g.pop();
        }
      }
    };

    const renderHorizontalSplit = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirrorSpeed, strokeWeight, letterGrowth, flipGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const halfW = w / 2;
      const step = (rows * rows + rows) / 2;
      // Use full height for each half (like non-mirror horizontal mode)
      const baseYBlock = (h - (rows - 1) * lineSpace) / step;
      // Uniform size when letterGrowth is off
      const uniformBaseY = (h - (rows - 1) * lineSpace) / rows;

      // Draw first half - big chars at top, small at bottom (j=0 is biggest)
      // If flipGrowth, swap left/right
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      g.push();
      ctx.save();
      ctx.beginPath();
      ctx.rect(flipGrowth ? halfW : 0, 0, halfW, h);
      ctx.clip();

      let currentY = 0;
      for (let j = 0; j < rows; j++) {
        const charsInRow = (j + 1) * textLen;
        const baseTypeX = halfW / (charsInRow + (charsInRow - 1) * tracking);
        const track = baseTypeX * tracking;
        const baseTypeY = letterGrowth ? baseYBlock * (rows - j) : uniformBaseY;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalWidth = halfW + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

        const firstHalfOffset = flipGrowth ? halfW : 0;
        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseX = k * baseTypeX + k * track + textLen * baseTypeX * i + textLen * track * i;

            g.push();
            g.translate(firstHalfOffset + baseX - scrollOffset, currentY);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(firstHalfOffset + baseX - scrollOffset + totalWidth, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        currentY += baseTypeY + lineSpace + linePadding;
      }

      ctx.restore();
      g.pop();

      // Draw second half - small chars at top, big at bottom (reversed order)
      // If flipGrowth, this is left side; otherwise right side
      g.push();
      ctx.save();
      ctx.beginPath();
      ctx.rect(flipGrowth ? 0 : halfW, 0, halfW, h);
      ctx.clip();

      currentY = 0;
      for (let j = rows - 1; j >= 0; j--) {
        const charsInRow = (j + 1) * textLen;
        const baseTypeX = halfW / (charsInRow + (charsInRow - 1) * tracking);
        const track = baseTypeX * tracking;
        const baseTypeY = letterGrowth ? baseYBlock * (rows - j) : uniformBaseY;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalWidth = halfW + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;
        const offsetX = mirrorSpeed ? scrollOffset : -scrollOffset;
        const wrapOffset = mirrorSpeed ? -totalWidth : totalWidth;

        const secondHalfOffset = flipGrowth ? 0 : halfW;
        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseX = k * baseTypeX + k * track + textLen * baseTypeX * i + textLen * track * i;

            g.push();
            g.translate(secondHalfOffset + baseX + offsetX, currentY);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(secondHalfOffset + baseX + offsetX + wrapOffset, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        currentY += baseTypeY + lineSpace + linePadding;
      }

      ctx.restore();
      g.pop();
    };

    const renderVerticalSplit = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirrorSpeed, strokeWeight, letterGrowth, flipGrowth } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const halfH = h / 2;
      const step = (rows * rows + rows) / 2;
      // Use full width for each half (like non-mirror vertical mode)
      const baseXBlock = (w - (rows - 1) * lineSpace) / step;
      // Uniform size when letterGrowth is off
      const uniformBaseX = (w - (rows - 1) * lineSpace) / rows;

      // Draw first half - big chars at left, small at right (j=0 is biggest)
      // If flipGrowth, this is bottom half; otherwise top half
      const ctx = g.drawingContext as CanvasRenderingContext2D;
      g.push();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, flipGrowth ? halfH : 0, w, halfH);
      ctx.clip();

      const firstHalfOffset = flipGrowth ? halfH : 0;
      let currentX = 0;
      for (let j = 0; j < rows; j++) {
        const charsInCol = (j + 1) * textLen;
        const baseTypeY = halfH / (charsInCol + (charsInCol - 1) * tracking);
        const track = baseTypeY * tracking;
        const baseTypeX = letterGrowth ? baseXBlock * (rows - j) : uniformBaseX;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalHeight = halfH + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;

        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseY = k * baseTypeY + k * track + textLen * baseTypeY * i + textLen * track * i;

            g.push();
            g.translate(currentX, firstHalfOffset + baseY - scrollOffset);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(currentX, firstHalfOffset + baseY - scrollOffset + totalHeight);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        currentX += baseTypeX + lineSpace + linePadding;
      }

      ctx.restore();
      g.pop();

      // Draw second half - small chars at left, big at right (reversed order)
      // If flipGrowth, this is top half; otherwise bottom half
      g.push();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, flipGrowth ? 0 : halfH, w, halfH);
      ctx.clip();

      const secondHalfOffset = flipGrowth ? 0 : halfH;
      currentX = 0;
      for (let j = rows - 1; j >= 0; j--) {
        const charsInCol = (j + 1) * textLen;
        const baseTypeY = halfH / (charsInCol + (charsInCol - 1) * tracking);
        const track = baseTypeY * tracking;
        const baseTypeX = letterGrowth ? baseXBlock * (rows - j) : uniformBaseX;
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalHeight = halfH + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;
        const offsetY = mirrorSpeed ? scrollOffset : -scrollOffset;
        const wrapOffset = mirrorSpeed ? -totalHeight : totalHeight;

        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseY = k * baseTypeY + k * track + textLen * baseTypeY * i + textLen * track * i;

            g.push();
            g.translate(currentX, secondHalfOffset + baseY + offsetY);
            drawChar(g, text[k], typeX, typeY, SA);
            drawDebugRect(g, typeX, typeY);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(currentX, secondHalfOffset + baseY + offsetY + wrapOffset);
              drawChar(g, text[k], typeX, typeY, SA);
              drawDebugRect(g, typeX, typeY);
              g.pop();
            }
          }
        }
        currentX += baseTypeX + lineSpace + linePadding;
      }

      ctx.restore();
      g.pop();
    };

    const renderDualCircle = (g: p5 | p5.Graphics, w: number, h: number, corners: 'TR-BL' | 'TL-BR') => {
      const centers = corners === 'TR-BL'
        ? [{ x: w, y: 0 }, { x: 0, y: h }]
        : [{ x: 0, y: 0 }, { x: w, y: h }];

      // For dual circles, apply scale from each corner center individually
      // so the corners stay fixed
      for (const center of centers) {
        g.push();
        g.translate(center.x, center.y);
        g.scale(settings.scale);
        g.translate(-center.x, -center.y);
        renderCircleFlow(g, [center], Math.max(w, h) / 2);
        g.pop();
      }
    };

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      if (settings.transparentBg) {
        g.clear();
      } else {
        g.background(settings.bgColor);
      }
      g.noFill();
      g.stroke(settings.strokeColor);
      g.strokeWeight(settings.strokeWeight);
      g.strokeCap(p.ROUND);
      g.strokeJoin(p.ROUND);

      // Dual circles handle their own scaling from corners
      if (settings.flowDirection === 3) {
        renderDualCircle(g, w, h, 'TR-BL');
      } else if (settings.flowDirection === 4) {
        renderDualCircle(g, w, h, 'TL-BR');
      } else {
        // Apply global scale from center for other flows
        g.push();
        g.translate(w / 2, h / 2);
        g.scale(settings.scale);
        g.translate(-w / 2, -h / 2);

        if (settings.flowDirection === 0) {
          renderHorizontal(g, w, h);
        } else if (settings.flowDirection === 1) {
          renderVertical(g, w, h);
        } else if (settings.flowDirection === 2) {
          renderCircle(g, w, h);
        } else if (settings.flowDirection === 5) {
          renderArcBottom(g, w, h);
        } else if (settings.flowDirection === 6) {
          renderVerticalArcs(g, w, h);
        } else if (settings.flowDirection === 7) {
          renderHorizontalSplit(g, w, h);
        } else {
          renderVerticalSplit(g, w, h);
        }
        g.pop();
      }
    };

    const ctx = {
      p,
      container,
      settings,
      get displayScale() { return displayScale; },
      renderScene,
      filename: 'flow-shapes',
    };

    p.setup = () => {
      displayScale = createCanvas(p, container, settings.resolution);
      setupQuickSettings((scale) => { displayScale = scale; });
      setupKeyPressed(ctx, () => { mover = 1; });
      setupWindowResized(ctx, (scale) => { displayScale = scale; });
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene, () => { mover++; });
    };
  },
};

const FS_RENDER_KEYS = [
  'transparentBg', 'bgColor', 'strokeColor', 'text', 'rows', 'speed', 'scale',
  'charSize', 'lineSpace', 'linePadding', 'strokeWeight', 'tracking', 'mirror',
  'mirrorSpeed', 'letterGrowth', 'flipGrowth', 'flowDirection',
] as const;

function generateFlowShapesHTML(settings: Record<string, unknown>): string {
  const flowDirection = settings.flowDirection as number;
  const s: Record<string, unknown> = {};
  for (const key of FS_RENDER_KEYS) { s[key] = settings[key]; }

  const renderFns: Record<number, string> = {
    0: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,mirrorSpeed=S.mirrorSpeed,letterGrowth=S.letterGrowth,flipGrowth=S.flipGrowth;
    var textLen=text.length, SA=S.strokeWeight/2;
    var step=(rows*rows+rows)/2;
    var baseYBlock=mirror?(h-rows*lineSpace*2)/(step*2):(h-(rows-1)*lineSpace)/step;
    var uniformBaseY=mirror?(h-rows*lineSpace*2)/(rows*2):(h-(rows-1)*lineSpace)/rows;
    var firstHalfFromTop=!flipGrowth;
    var currentY=firstHalfFromTop?0:(mirror?h/2:h);
    for(var j=0;j<rows;j++){
      var charsInRow=(j+1)*textLen;
      var baseTypeX=w/(charsInRow+(charsInRow-1)*tracking);
      var track=baseTypeX*tracking;
      var baseTypeY=letterGrowth?baseYBlock*(rows-j):uniformBaseY;
      var typeX=baseTypeX*charSize,typeY=baseTypeY*charSize;
      var totalWidth=w+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalWidth;
      if(!firstHalfFromTop)currentY-=baseTypeY+lineSpace+linePadding;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseX=k*baseTypeX+k*track+textLen*baseTypeX*i+textLen*track*i;
        g.push();g.translate(baseX-scrollOffset,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(baseX-scrollOffset+totalWidth,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      if(firstHalfFromTop)currentY+=baseTypeY+lineSpace+linePadding;
    }
    if(mirror){
      var mirrorFromBottom=!flipGrowth;
      currentY=mirrorFromBottom?h:h/2;
      for(var j=0;j<rows;j++){
        var charsInRow=(j+1)*textLen;
        var baseTypeX=w/(charsInRow+(charsInRow-1)*tracking);
        var track=baseTypeX*tracking;
        var baseTypeY=letterGrowth?baseYBlock*(rows-j):uniformBaseY;
        var typeX=baseTypeX*charSize,typeY=baseTypeY*charSize;
        var totalWidth=w+track;
        var scrollOffset=(mover*speedBlock*(rows-j))%totalWidth;
        if(mirrorFromBottom)currentY-=baseTypeY+lineSpace+linePadding;
        for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
          var baseX=k*baseTypeX+k*track+textLen*baseTypeX*i+textLen*track*i;
          var offsetX=mirrorSpeed?scrollOffset:-scrollOffset;
          var wrapOffset=mirrorSpeed?-totalWidth:totalWidth;
          g.push();g.translate(baseX+offsetX,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
          if(speedBlock>0){g.push();g.translate(baseX+offsetX+wrapOffset,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
        }
        if(!mirrorFromBottom)currentY+=baseTypeY+lineSpace+linePadding;
      }
    }
  }`,
    1: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,mirrorSpeed=S.mirrorSpeed,letterGrowth=S.letterGrowth,flipGrowth=S.flipGrowth;
    var textLen=text.length, SA=S.strokeWeight/2;
    var step=(rows*rows+rows)/2;
    var baseXBlock=mirror?(w-rows*lineSpace*2)/(step*2):(w-(rows-1)*lineSpace)/step;
    var uniformBaseX=mirror?(w-rows*lineSpace*2)/(rows*2):(w-(rows-1)*lineSpace)/rows;
    var firstHalfFromLeft=!flipGrowth;
    var currentX=firstHalfFromLeft?0:(mirror?w/2:w);
    for(var j=0;j<rows;j++){
      var charsInCol=(j+1)*textLen;
      var baseTypeY=h/(charsInCol+(charsInCol-1)*tracking);
      var track=baseTypeY*tracking;
      var baseTypeX=letterGrowth?baseXBlock*(rows-j):uniformBaseX;
      var typeX=baseTypeX*charSize,typeY=baseTypeY*charSize;
      var totalHeight=h+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalHeight;
      if(!firstHalfFromLeft)currentX-=baseTypeX+lineSpace+linePadding;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseY=k*baseTypeY+k*track+textLen*baseTypeY*i+textLen*track*i;
        g.push();g.translate(currentX,baseY-scrollOffset);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(currentX,baseY-scrollOffset+totalHeight);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      if(firstHalfFromLeft)currentX+=baseTypeX+lineSpace+linePadding;
    }
    if(mirror){
      var mirrorFromRight=!flipGrowth;
      currentX=mirrorFromRight?w:w/2;
      for(var j=0;j<rows;j++){
        var charsInCol=(j+1)*textLen;
        var baseTypeY=h/(charsInCol+(charsInCol-1)*tracking);
        var track=baseTypeY*tracking;
        var baseTypeX=letterGrowth?baseXBlock*(rows-j):uniformBaseX;
        var typeX=baseTypeX*charSize,typeY=baseTypeY*charSize;
        var totalHeight=h+track;
        var scrollOffset=(mover*speedBlock*(rows-j))%totalHeight;
        if(mirrorFromRight)currentX-=baseTypeX+lineSpace+linePadding;
        for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
          var baseY=k*baseTypeY+k*track+textLen*baseTypeY*i+textLen*track*i;
          var offsetY=mirrorSpeed?scrollOffset:-scrollOffset;
          var wrapOffset=mirrorSpeed?-totalHeight:totalHeight;
          g.push();g.translate(currentX,baseY+offsetY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
          if(speedBlock>0){g.push();g.translate(currentX,baseY+offsetY+wrapOffset);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
        }
        if(!mirrorFromRight)currentX+=baseTypeX+lineSpace+linePadding;
      }
    }
  }`,
    2: `
  function renderCircleFlow(g, centers, maxRadius) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,letterGrowth=S.letterGrowth;
    var textLen=text.length, SA=S.strokeWeight/2, centerPadding=linePadding;
    var step=(rows*rows+rows)/2;
    var baseRadiusBlock=(maxRadius-(rows-1)*lineSpace-centerPadding)/step;
    var uniformBaseHeight=(maxRadius-(rows-1)*lineSpace-centerPadding)/rows;
    for(var ci=0;ci<centers.length;ci++){
      var center=centers[ci];
      if(mirror){
        var outerRadius=maxRadius;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var ringRadius=outerRadius-baseCharHeight/2;
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)+scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          outerRadius-=baseCharHeight+lineSpace;
        }
      } else {
        var currentRadius=centerPadding;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var ringRadius=currentRadius+baseRadiusBlock*(j+1);
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)-scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          currentRadius+=baseCharHeight+lineSpace;
        }
      }
    }
  }
  function renderScene(g, w, h) { renderCircleFlow(g,[{x:w/2,y:h/2}],Math.min(w,h)/2); }`,
    3: `
  function renderCircleFlow(g, centers, maxRadius) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,letterGrowth=S.letterGrowth;
    var textLen=text.length, SA=S.strokeWeight/2, centerPadding=linePadding;
    var step=(rows*rows+rows)/2;
    var baseRadiusBlock=(maxRadius-(rows-1)*lineSpace-centerPadding)/step;
    var uniformBaseHeight=(maxRadius-(rows-1)*lineSpace-centerPadding)/rows;
    for(var ci=0;ci<centers.length;ci++){
      var center=centers[ci];
      if(mirror){
        var outerRadius=maxRadius;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var ringRadius=outerRadius-baseCharHeight/2;
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)+scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          outerRadius-=baseCharHeight+lineSpace;
        }
      } else {
        var currentRadius=centerPadding;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var ringRadius=currentRadius+baseRadiusBlock*(j+1);
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)-scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          currentRadius+=baseCharHeight+lineSpace;
        }
      }
    }
  }
  function renderScene(g, w, h) {
    var centers=[{x:w,y:0},{x:0,y:h}];
    for(var ci=0;ci<centers.length;ci++){
      var c=centers[ci];
      g.push();g.translate(c.x,c.y);g.scale(S.scale);g.translate(-c.x,-c.y);
      renderCircleFlow(g,[c],Math.max(w,h)/2);g.pop();
    }
  }`,
    4: `
  function renderCircleFlow(g, centers, maxRadius) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,letterGrowth=S.letterGrowth;
    var textLen=text.length, SA=S.strokeWeight/2, centerPadding=linePadding;
    var step=(rows*rows+rows)/2;
    var baseRadiusBlock=(maxRadius-(rows-1)*lineSpace-centerPadding)/step;
    var uniformBaseHeight=(maxRadius-(rows-1)*lineSpace-centerPadding)/rows;
    for(var ci=0;ci<centers.length;ci++){
      var center=centers[ci];
      if(mirror){
        var outerRadius=maxRadius;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var ringRadius=outerRadius-baseCharHeight/2;
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)+scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          outerRadius-=baseCharHeight+lineSpace;
        }
      } else {
        var currentRadius=centerPadding;
        for(var j=0;j<rows;j++){
          var charsInRing=(j+1)*textLen;
          var ringRadius=currentRadius+baseRadiusBlock*(j+1);
          var circumference=2*Math.PI*ringRadius;
          var baseCharWidth=circumference/(charsInRing+(charsInRing-1)*tracking);
          var baseCharHeight=letterGrowth?baseRadiusBlock*(rows-j):uniformBaseHeight;
          var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
          var angleStep=(2*Math.PI)/(charsInRing+(charsInRing-1)*tracking);
          var scrollAngle=(mover*speedBlock*(rows-j)*0.01)%(2*Math.PI);
          for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
            var charIndex=i*textLen+k;
            var angle=charIndex*angleStep*(1+tracking)-scrollAngle;
            var x=center.x+Math.cos(angle-Math.PI/2)*ringRadius;
            var y=center.y+Math.sin(angle-Math.PI/2)*ringRadius;
            g.push();g.translate(x,y);g.rotate(angle);g.translate(-charWidth/2,-charHeight/2);
            drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
          }
          currentRadius+=baseCharHeight+lineSpace;
        }
      }
    }
  }
  function renderScene(g, w, h) {
    var centers=[{x:0,y:0},{x:w,y:h}];
    for(var ci=0;ci<centers.length;ci++){
      var c=centers[ci];
      g.push();g.translate(c.x,c.y);g.scale(S.scale);g.translate(-c.x,-c.y);
      renderCircleFlow(g,[c],Math.max(w,h)/2);g.pop();
    }
  }`,
    5: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror,letterGrowth=S.letterGrowth,flipGrowth=S.flipGrowth;
    var textLen=text.length, SA=S.strokeWeight/2;
    var bottomY=flipGrowth?0:h;
    var step=(rows*rows+rows)/2;
    var heightStep=(h-lineSpace*(rows-1)-linePadding)/step;
    var uniformHeightStep=(h-lineSpace*(rows-1)-linePadding)/rows;
    var arcDir=flipGrowth?-1:1;
    if(mirror){
      var currentHeight=h-linePadding;
      for(var j=0;j<rows;j++){
        var charsInArc=(j+1)*textLen;
        var baseCharHeight=letterGrowth?heightStep*(rows-j):uniformHeightStep;
        var arcHeight=currentHeight-baseCharHeight/2;
        var baseCharWidth=w/(charsInArc+(charsInArc-1)*tracking);
        var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
        var scrollOffset=(mover*speedBlock*(rows-j))%(w+baseCharWidth);
        for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
          var charIndex=i*textLen+k;
          var t=(charIndex*(1+tracking)+0.5)/(charsInArc+(charsInArc-1)*tracking);
          var arcT=(t*w+scrollOffset)/w;
          var wrappedT=((arcT%1)+1)%1;
          var x=wrappedT*w, normalizedT=2*wrappedT-1;
          var ellipseY=Math.sqrt(Math.max(0,1-normalizedT*normalizedT));
          var y=flipGrowth?bottomY+arcHeight*ellipseY:bottomY-arcHeight*ellipseY;
          var tangentAngle=Math.atan2(arcDir*arcHeight*normalizedT/Math.sqrt(Math.max(0.001,1-normalizedT*normalizedT)),w/2);
          g.push();g.translate(x,y);g.rotate(tangentAngle);g.translate(-charWidth/2,-charHeight/2);
          drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
        }
        currentHeight-=baseCharHeight+lineSpace;
      }
    } else {
      var currentHeight=linePadding;
      for(var j=0;j<rows;j++){
        var charsInArc=(j+1)*textLen;
        var baseCharHeight=letterGrowth?heightStep*(rows-j):uniformHeightStep;
        currentHeight+=baseCharHeight;
        var arcHeight=currentHeight-baseCharHeight/2;
        var baseCharWidth=w/(charsInArc+(charsInArc-1)*tracking);
        var charWidth=baseCharWidth*charSize, charHeight=baseCharHeight*charSize;
        var scrollOffset=(mover*speedBlock*(rows-j))%(w+baseCharWidth);
        for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
          var charIndex=i*textLen+k;
          var t=(charIndex*(1+tracking)+0.5)/(charsInArc+(charsInArc-1)*tracking);
          var arcT=(t*w-scrollOffset)/w;
          var wrappedT=((arcT%1)+1)%1;
          var x=wrappedT*w, normalizedT=2*wrappedT-1;
          var ellipseY=Math.sqrt(Math.max(0,1-normalizedT*normalizedT));
          var y=flipGrowth?bottomY+arcHeight*ellipseY:bottomY-arcHeight*ellipseY;
          var tangentAngle=Math.atan2(arcDir*arcHeight*normalizedT/Math.sqrt(Math.max(0.001,1-normalizedT*normalizedT)),w/2);
          g.push();g.translate(x,y);g.rotate(tangentAngle);g.translate(-charWidth/2,-charHeight/2);
          drawChar(g,text[k],charWidth,charHeight,SA);g.pop();
        }
        currentHeight+=lineSpace;
      }
    }
  }`,
    6: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirror=S.mirror;
    var textLen=text.length, SA=S.strokeWeight/2;
    var circleHeight=(h*2)/3;
    var baseCircleWidth=w/rows;
    var circleWidth=baseCircleWidth+lineSpace*2;
    var radiusX=circleWidth/2, radiusY=circleHeight/2;
    var textRepeat=8, charsInCircle=textLen*textRepeat;
    var circumference=2*Math.PI*Math.sqrt((radiusX*radiusX+radiusY*radiusY)/2);
    var baseCharHeight=circumference/charsInCircle;
    var charWidth=circleWidth*charSize*0.3, charHeight=baseCharHeight*charSize*2.5*0.3;
    var angleStep=(2*Math.PI)/charsInCircle;
    var circleSpacing=baseCircleWidth+linePadding;
    var totalWidth=circleSpacing*rows;
    var offsetX=(w-totalWidth)/2+circleSpacing/2;
    for(var j=0;j<rows;j++){
      var circleCenterX=offsetX+j*circleSpacing, circleCenterY=h/2;
      var scrollAngle=(mover*speedBlock*0.01)%(2*Math.PI);
      var direction=mirror?1:-1;
      for(var i=0;i<charsInCircle;i++){
        var baseAngle=i*angleStep+i*tracking*0.01-Math.PI/2;
        var angle=baseAngle+direction*scrollAngle;
        var x=circleCenterX+Math.cos(angle)*radiusX, y=circleCenterY+Math.sin(angle)*radiusY;
        var tangentAngle=Math.atan2(Math.cos(angle)*radiusY,-Math.sin(angle)*radiusX);
        g.push();g.translate(x,y);g.rotate(tangentAngle);g.translate(-charWidth/2,-charHeight/2);
        drawChar(g,text[i%textLen],charWidth,charHeight,SA);g.pop();
      }
    }
  }`,
    7: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirrorSpeed=S.mirrorSpeed,letterGrowth=S.letterGrowth,flipGrowth=S.flipGrowth;
    var textLen=text.length, SA=S.strokeWeight/2;
    var halfW=w/2;
    var step=(rows*rows+rows)/2;
    var baseYBlock=(h-(rows-1)*lineSpace)/step;
    var uniformBaseY=(h-(rows-1)*lineSpace)/rows;
    var ctx2d=g.drawingContext;
    g.push();ctx2d.save();ctx2d.beginPath();ctx2d.rect(flipGrowth?halfW:0,0,halfW,h);ctx2d.clip();
    var firstHalfOffset=flipGrowth?halfW:0, currentY=0;
    for(var j=0;j<rows;j++){
      var charsInRow=(j+1)*textLen;
      var baseTypeX=halfW/(charsInRow+(charsInRow-1)*tracking);
      var track=baseTypeX*tracking;
      var baseTypeY=letterGrowth?baseYBlock*(rows-j):uniformBaseY;
      var typeX=baseTypeX*charSize, typeY=baseTypeY*charSize;
      var totalWidth=halfW+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalWidth;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseX=k*baseTypeX+k*track+textLen*baseTypeX*i+textLen*track*i;
        g.push();g.translate(firstHalfOffset+baseX-scrollOffset,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(firstHalfOffset+baseX-scrollOffset+totalWidth,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      currentY+=baseTypeY+lineSpace+linePadding;
    }
    ctx2d.restore();g.pop();
    g.push();ctx2d.save();ctx2d.beginPath();ctx2d.rect(flipGrowth?0:halfW,0,halfW,h);ctx2d.clip();
    var secondHalfOffset=flipGrowth?0:halfW; currentY=0;
    for(var j=rows-1;j>=0;j--){
      var charsInRow=(j+1)*textLen;
      var baseTypeX=halfW/(charsInRow+(charsInRow-1)*tracking);
      var track=baseTypeX*tracking;
      var baseTypeY=letterGrowth?baseYBlock*(rows-j):uniformBaseY;
      var typeX=baseTypeX*charSize, typeY=baseTypeY*charSize;
      var totalWidth=halfW+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalWidth;
      var offsetX=mirrorSpeed?scrollOffset:-scrollOffset;
      var wrapOffset=mirrorSpeed?-totalWidth:totalWidth;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseX=k*baseTypeX+k*track+textLen*baseTypeX*i+textLen*track*i;
        g.push();g.translate(secondHalfOffset+baseX+offsetX,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(secondHalfOffset+baseX+offsetX+wrapOffset,currentY);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      currentY+=baseTypeY+lineSpace+linePadding;
    }
    ctx2d.restore();g.pop();
  }`,
    8: `
  function renderScene(g, w, h) {
    var rows=S.rows,text=S.text,speedBlock=S.speed,charSize=S.charSize,lineSpace=S.lineSpace,linePadding=S.linePadding,tracking=S.tracking,mirrorSpeed=S.mirrorSpeed,letterGrowth=S.letterGrowth,flipGrowth=S.flipGrowth;
    var textLen=text.length, SA=S.strokeWeight/2;
    var halfH=h/2;
    var step=(rows*rows+rows)/2;
    var baseXBlock=(w-(rows-1)*lineSpace)/step;
    var uniformBaseX=(w-(rows-1)*lineSpace)/rows;
    var ctx2d=g.drawingContext;
    g.push();ctx2d.save();ctx2d.beginPath();ctx2d.rect(0,flipGrowth?halfH:0,w,halfH);ctx2d.clip();
    var firstHalfOffset=flipGrowth?halfH:0, currentX=0;
    for(var j=0;j<rows;j++){
      var charsInCol=(j+1)*textLen;
      var baseTypeY=halfH/(charsInCol+(charsInCol-1)*tracking);
      var track=baseTypeY*tracking;
      var baseTypeX=letterGrowth?baseXBlock*(rows-j):uniformBaseX;
      var typeX=baseTypeX*charSize, typeY=baseTypeY*charSize;
      var totalHeight=halfH+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalHeight;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseY=k*baseTypeY+k*track+textLen*baseTypeY*i+textLen*track*i;
        g.push();g.translate(currentX,firstHalfOffset+baseY-scrollOffset);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(currentX,firstHalfOffset+baseY-scrollOffset+totalHeight);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      currentX+=baseTypeX+lineSpace+linePadding;
    }
    ctx2d.restore();g.pop();
    g.push();ctx2d.save();ctx2d.beginPath();ctx2d.rect(0,flipGrowth?0:halfH,w,halfH);ctx2d.clip();
    var secondHalfOffset=flipGrowth?0:halfH; currentX=0;
    for(var j=rows-1;j>=0;j--){
      var charsInCol=(j+1)*textLen;
      var baseTypeY=halfH/(charsInCol+(charsInCol-1)*tracking);
      var track=baseTypeY*tracking;
      var baseTypeX=letterGrowth?baseXBlock*(rows-j):uniformBaseX;
      var typeX=baseTypeX*charSize, typeY=baseTypeY*charSize;
      var totalHeight=halfH+track;
      var scrollOffset=(mover*speedBlock*(rows-j))%totalHeight;
      var offsetY=mirrorSpeed?scrollOffset:-scrollOffset;
      var wrapOffset=mirrorSpeed?-totalHeight:totalHeight;
      for(var i=0;i<j+1;i++)for(var k=0;k<textLen;k++){
        var baseY=k*baseTypeY+k*track+textLen*baseTypeY*i+textLen*track*i;
        g.push();g.translate(currentX,secondHalfOffset+baseY+offsetY);drawChar(g,text[k],typeX,typeY,SA);g.pop();
        if(speedBlock>0){g.push();g.translate(currentX,secondHalfOffset+baseY+offsetY+wrapOffset);drawChar(g,text[k],typeX,typeY,SA);g.pop();}
      }
      currentX+=baseTypeX+lineSpace+linePadding;
    }
    ctx2d.restore();g.pop();
  }`,
  };

  const selectedRender = renderFns[flowDirection] ?? renderFns[8];
  const needsScaleWrap = flowDirection !== 3 && flowDirection !== 4;
  const scaleWrapOpen = needsScaleWrap ? `p.push();p.translate(p.width/2,p.height/2);p.scale(S.scale);p.translate(-p.width/2,-p.height/2);` : '';
  const scaleWrapClose = needsScaleWrap ? `p.pop();` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden;background:${settings.bgColor as string}}canvas{display:block}</style>
</head>
<body>
<script src="https://cdn.jsdelivr.net/npm/p5@2.1.1/lib/p5.min.js"></script>
<script>
(function () {
var S = ${JSON.stringify(s)};

function drawChar(g, char, typeX, typeY, SA) {
  switch(char.toUpperCase()) {
    case 'A': g.line(0,typeY,typeX/2,0);g.line(typeX/2,0,typeX,typeY);g.line(typeX*0.2,typeY*0.6,typeX*0.8,typeY*0.6);break;
    case 'B': g.line(0,0,0,typeY);g.line(0,0,typeX*0.6,0);g.arc(typeX*0.6,typeY*0.25,typeX*0.8,typeY*0.5,-Math.PI/2,Math.PI/2);g.line(0,typeY/2,typeX*0.6,typeY/2);g.arc(typeX*0.6,typeY*0.75,typeX*0.8,typeY*0.5,-Math.PI/2,Math.PI/2);g.line(0,typeY,typeX*0.6,typeY);break;
    case 'C': g.arc(typeX/2,typeY/2,typeX,typeY,Math.PI/4,Math.PI*7/4);break;
    case 'D': g.line(0,0,0,typeY);g.line(0,0,typeX*0.5,0);g.arc(typeX*0.5,typeY/2,typeX,typeY,-Math.PI/2,Math.PI/2);g.line(0,typeY,typeX*0.5,typeY);break;
    case 'E': g.line(0,0,typeX,0);g.line(0,0,0,typeY);g.line(0,typeY,typeX,typeY);g.line(0,typeY/2,typeX*0.75,typeY/2);break;
    case 'F': g.line(0,0,typeX,0);g.line(0,0,0,typeY);g.line(0,typeY/2,typeX*0.75,typeY/2);break;
    case 'G': g.bezier(typeX,3*typeY/4,typeX,7*typeY/8,5*typeX/6,typeY,typeX/2,typeY);g.bezier(typeX/2,typeY,typeX/6,typeY,0,5*typeY/6,0,2*typeY/3);g.line(0,2*typeY/3,0,typeY/3);g.bezier(0,typeY/3,0,typeY/6,typeX/6,0,typeX/2,0);g.bezier(typeX/2,0,5*typeX/6,0,typeX,typeY/8,typeX,typeY/4);g.line(typeX,typeY,typeX,15*typeY/28);g.line(5*typeX/8,15*typeY/28,typeX,15*typeY/28);break;
    case 'H': g.line(0,0,0,typeY);g.line(typeX,0,typeX,typeY);g.line(0,typeY/2,typeX,typeY/2);break;
    case 'I': g.line(0,0,typeX,0);g.line(0,typeY,typeX,typeY);g.line(typeX/2,0,typeX/2,typeY);break;
    case 'J': g.line(typeX/2,0,typeX,0);g.line(typeX,0,typeX,typeY*0.7);g.arc(typeX/2,typeY*0.7,typeX,typeY*0.6,0,Math.PI);break;
    case 'K': g.line(0,0,0,typeY);g.line(0,typeY*0.5,typeX,0);g.line(0,typeY*0.5,typeX,typeY);break;
    case 'L': g.line(0,0,0,typeY);g.line(0,typeY,typeX,typeY);break;
    case 'M': g.line(0,typeY,0,0);g.line(0,0,typeX/2,typeY*0.6);g.line(typeX/2,typeY*0.6,typeX,0);g.line(typeX,0,typeX,typeY);break;
    case 'N': g.line(0,typeY,0,0);g.line(0,0,typeX,typeY);g.line(typeX,typeY,typeX,0);break;
    case 'O': g.ellipse(typeX/2,typeY/2,typeX,typeY);break;
    case 'P': g.line(0,0,0,typeY);g.line(0,0,typeX*0.6,0);g.arc(typeX*0.6,typeY*0.25,typeX*0.8,typeY*0.5,-Math.PI/2,Math.PI/2);g.line(0,typeY/2,typeX*0.6,typeY/2);break;
    case 'Q': g.ellipse(typeX/2,typeY/2,typeX,typeY);g.line(typeX*0.6,typeY*0.6,typeX,typeY);break;
    case 'R': g.line(0,0,0,typeY);g.line(0,0,typeX*0.6,0);g.arc(typeX*0.6,typeY*0.25,typeX*0.8,typeY*0.5,-Math.PI/2,Math.PI/2);g.line(0,typeY/2,typeX*0.6,typeY/2);g.line(typeX*0.4,typeY/2,typeX,typeY);break;
    case 'S': g.line(27*typeX/28,typeY/4,27*typeX/28,13*typeY/56);g.bezier(27*typeX/28,13*typeY/56,27*typeX/28,4*typeY/28,7*typeX/8,0,typeX/2,0);g.bezier(typeX/2,0,typeX/4,0,typeX/28,2*typeY/28,typeX/28,11*typeY/56);g.line(typeX/28,11*typeY/56,typeX/28,6*typeY/28);g.bezier(typeX/28,6*typeY/28,typeX/28,17*typeY/56,typeX/8,21*typeY/56,typeX/3,12*typeY/28);g.line(typeX/3,12*typeY/28,20*typeX/28,29*typeY/56);g.bezier(20*typeX/28,29*typeY/56,26*typeX/28,16*typeY/28,typeX,18*typeY/28,typeX,41*typeY/56);g.line(typeX,41*typeY/56,typeX,3*typeY/4);g.bezier(typeX,3*typeY/4,typeX,26*typeY/28,22*typeX/28,typeY,typeX/2,typeY);g.bezier(typeX/2,typeY,typeX/4,typeY,typeX/28,53*typeY/56,typeX/28,3*typeY/4);g.line(typeX/28,3*typeY/4,typeX/28,41*typeY/56);break;
    case 'T': g.line(0,0,typeX,0);g.line(typeX/2,0,typeX/2,typeY);break;
    case 'U': g.line(0,0,0,typeY*0.6);g.arc(typeX/2,typeY*0.6,typeX,typeY*0.8,0,Math.PI);g.line(typeX,0,typeX,typeY*0.6);break;
    case 'V': g.line(0,0,typeX/2,typeY);g.line(typeX/2,typeY,typeX,0);break;
    case 'W': g.line(0,0,typeX*0.25,typeY);g.line(typeX*0.25,typeY,typeX/2,typeY*0.4);g.line(typeX/2,typeY*0.4,typeX*0.75,typeY);g.line(typeX*0.75,typeY,typeX,0);break;
    case 'X': g.line(0,0,typeX,typeY);g.line(typeX,0,0,typeY);break;
    case 'Y': g.line(0,0,typeX/2,typeY/2);g.line(typeX,0,typeX/2,typeY/2);g.line(typeX/2,typeY/2,typeX/2,typeY);break;
    case 'Z': g.line(0,0,typeX,0);g.line(typeX,0,0,typeY);g.line(0,typeY,typeX,typeY);break;
    case '/': g.line(0,typeY,typeX,0);break;
    case '\\\\': g.line(0,0,typeX,typeY);break;
    case '-': g.line(0,typeY/2,typeX,typeY/2);break;
    case '|': g.line(typeX/2,0,typeX/2,typeY);break;
    case '.': g.line(typeX/2,typeY*0.9,typeX/2,typeY);break;
    default: g.line(0,typeY,typeX,0);
  }
}

new p5(function (p) {
  var mover = 1;

  p.setup = function () {
    p.createCanvas(window.innerWidth, window.innerHeight);
    p.noFill();
    p.stroke(S.strokeColor);
    p.strokeWeight(S.strokeWeight);
    p.strokeCap(p.ROUND);
    p.strokeJoin(p.ROUND);
  };

  p.draw = function () {
    if (S.transparentBg) { p.clear(); } else { p.background(S.bgColor); }
    p.noFill();
    p.stroke(S.strokeColor);
    p.strokeWeight(S.strokeWeight);
    ${scaleWrapOpen}
    renderScene(p, p.width, p.height);
    ${scaleWrapClose}
    mover += p.deltaTime * 0.06;
  };

  p.windowResized = function () {
    p.resizeCanvas(window.innerWidth, window.innerHeight);
  };

${selectedRender}
});
})();
</script>
</body>
</html>`;
}

export default flowShapesSketch;
