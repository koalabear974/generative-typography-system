import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';
import { RESOLUTION_LABELS, updateCanvasSize, saveAtFullResolution } from '../utils/sketchUtils';
import { createCanvas, setupKeyPressed, setupWindowResized, drawWithScale } from '../utils/createSketch';
import { drawChar } from '../utils/drawChars';

const FLOW_DIRECTIONS = ['Horizontal', 'Vertical'];

const flowShapesSketch: SketchConfig = {
  id: 'flow-shapes',
  name: 'Flow Shapes',
  description: 'Flowing grid of text with perspective scaling',
  sketch: (p: p5, container: HTMLElement) => {
    const settings = {
      text: '////',
      resolution: 0,
      flowDirection: 0,
      rows: 20,
      speed: 0.02,
      charSize: 1,
      lineSpace: 5,
      linePadding: 0,
      strokeWeight: 1,
      tracking: 2,
      mirror: false,
      mirrorSpeed: false,
      debugGrid: false,
      bgColor: '#000000',
      strokeColor: '#ffffff',
    };

    // ============================================
    // QUICK SETTINGS PANEL CONFIGURATION
    // ============================================
    const setupQuickSettings = (setDisplayScale: (scale: number) => void) => {
      QuickSettings.create(0, 0, 'Flow Shapes', container)
        // Text input
        .addText('Text', settings.text, (v) => { settings.text = v || '////'; })

        // Resolution & Direction
        .addDropDown('Resolution', RESOLUTION_LABELS, (v) => {
          settings.resolution = v.index;
          setDisplayScale(updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight));
        })
        .addDropDown('Flow Direction', FLOW_DIRECTIONS, (v) => { settings.flowDirection = v.index; })

        // Layout
        .addRange('Rows', 1, 60, settings.rows, 1, (v) => { settings.rows = v; })
        .addRange('Speed', 0, 2, settings.speed, 0.01, (v) => { settings.speed = v; })

        // Size & Spacing
        .addRange('Char Size', 0.1, 2, settings.charSize, 0.01, (v) => { settings.charSize = v; })
        .addRange('Line Space', -40, 40, settings.lineSpace, 1, (v) => { settings.lineSpace = v; })
        .addRange('Line Padding', -100, 200, settings.linePadding, 1, (v) => { settings.linePadding = v; })
        .addRange('Stroke Weight', 0.5, 4, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; })
        .addRange('Letter Spacing', 0, 5, settings.tracking, 0.01, (v) => { settings.tracking = v; })

        // Toggles
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })
        .addBoolean('Mirror Speed', settings.mirrorSpeed, (v) => { settings.mirrorSpeed = v; })
        .addBoolean('Debug Grid', settings.debugGrid, (v) => { settings.debugGrid = v; })

        // Colors
        .addColor('Background', settings.bgColor, (v) => { settings.bgColor = v; })
        .addColor('Stroke', settings.strokeColor, (v) => { settings.strokeColor = v; })

        // Actions
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'flow-shapes'));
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
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, mirrorSpeed, strokeWeight } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const step = (rows * rows + rows) / 2;
      // lineSpace affects char size (original behavior)
      const baseYBlock = mirror
        ? (h - rows * lineSpace * 2) / (step * 2)
        : (h - (rows - 1) * lineSpace) / step;

      // Draw top half
      let currentY = 0;
      for (let j = 0; j < rows; j++) {
        const charsInRow = (j + 1) * textLen;
        const baseTypeX = w / (charsInRow + (charsInRow - 1) * tracking);
        const track = baseTypeX * tracking;
        const baseTypeY = baseYBlock * (rows - j);
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalWidth = w + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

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
        currentY += baseTypeY + lineSpace + linePadding;
      }

      // Draw mirrored bottom half
      if (mirror) {
        currentY = h;
        for (let j = 0; j < rows; j++) {
          const charsInRow = (j + 1) * textLen;
          const baseTypeX = w / (charsInRow + (charsInRow - 1) * tracking);
          const track = baseTypeX * tracking;
          const baseTypeY = baseYBlock * (rows - j);
          const typeX = baseTypeX * charSize;
          const typeY = baseTypeY * charSize;
          const totalWidth = w + track;
          const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

          currentY -= baseTypeY + lineSpace + linePadding;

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
        }
      }
    };

    const renderVertical = (g: p5 | p5.Graphics, w: number, h: number) => {
      const { rows, text, speed: speedBlock, charSize, lineSpace, linePadding, tracking, mirror, mirrorSpeed, strokeWeight } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const step = (rows * rows + rows) / 2;
      // lineSpace affects char size (original behavior)
      const baseXBlock = mirror
        ? (w - rows * lineSpace * 2) / (step * 2)
        : (w - (rows - 1) * lineSpace) / step;

      // Draw left half
      let currentX = 0;
      for (let j = 0; j < rows; j++) {
        const charsInCol = (j + 1) * textLen;
        const baseTypeY = h / (charsInCol + (charsInCol - 1) * tracking);
        const track = baseTypeY * tracking;
        const baseTypeX = baseXBlock * (rows - j);
        const typeX = baseTypeX * charSize;
        const typeY = baseTypeY * charSize;
        const totalHeight = h + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;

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
        currentX += baseTypeX + lineSpace + linePadding;
      }

      // Draw mirrored right half
      if (mirror) {
        currentX = w;
        for (let j = 0; j < rows; j++) {
          const charsInCol = (j + 1) * textLen;
          const baseTypeY = h / (charsInCol + (charsInCol - 1) * tracking);
          const track = baseTypeY * tracking;
          const baseTypeX = baseXBlock * (rows - j);
          const typeX = baseTypeX * charSize;
          const typeY = baseTypeY * charSize;
          const totalHeight = h + track;
          const scrollOffset = (mover * speedBlock * (rows - j)) % totalHeight;

          currentX -= baseTypeX + lineSpace + linePadding;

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
        }
      }
    };

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      g.background(settings.bgColor);
      g.noFill();
      g.stroke(settings.strokeColor);
      g.strokeWeight(settings.strokeWeight);
      g.strokeCap(p.ROUND);
      g.strokeJoin(p.ROUND);

      g.push();
      if (settings.flowDirection === 0) {
        renderHorizontal(g, w, h);
      } else {
        renderVertical(g, w, h);
      }
      g.pop();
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

export default flowShapesSketch;
