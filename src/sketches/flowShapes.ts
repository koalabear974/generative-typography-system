import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';
import { RESOLUTION_LABELS, updateCanvasSize, saveAtFullResolution } from '../utils/sketchUtils';
import { createCanvas, setupKeyPressed, setupWindowResized, drawWithScale } from '../utils/createSketch';
import { drawChar } from '../utils/drawChars';

// test
const flowShapesSketch: SketchConfig = {
  id: 'flow-shapes',
  name: 'Flow Shapes',
  description: 'Flowing grid of text with perspective scaling',
  sketch: (p: p5, container: HTMLElement) => {
    const settings = {
      text: '////',
      resolution: 0,
      rows: 35,
      speed: 0.02,
      lineSpace: 5,
      strokeWeight: 1,
      tracking: 2,
      mirror: false,
      mirrorSpeed: false,
      bgColor: '#000000',
      strokeColor: '#ffffff',
    };

    let mover = 1;
    let displayScale = 1;

    const renderScene = (g: p5 | p5.Graphics, w: number, h: number) => {
      g.background(settings.bgColor);
      g.noFill();
      g.stroke(settings.strokeColor);
      g.strokeWeight(settings.strokeWeight);
      g.strokeCap(p.ROUND);
      g.strokeJoin(p.ROUND);

      const { rows, text, speed: speedBlock, lineSpace, tracking, mirror, mirrorSpeed, strokeWeight } = settings;
      const textLen = text.length;
      const SA = strokeWeight / 2;

      const step = (rows * rows + rows) / 2;
      const yBlock = mirror
        ? (h - rows * lineSpace * 2) / (step * 2)
        : (h - (rows - 1) * lineSpace) / step;

      g.push();

      // Draw top half
      let currentY = 0;
      for (let j = 0; j < rows; j++) {
        const charsInRow = (j + 1) * textLen;
        const typeX = w / (charsInRow + (charsInRow - 1) * tracking);
        const track = typeX * tracking;
        const typeY = yBlock * (rows - j);
        const totalWidth = w + track;
        const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

        for (let i = 0; i < j + 1; i++) {
          for (let k = 0; k < textLen; k++) {
            const baseX = k * typeX + k * track + textLen * typeX * i + textLen * track * i;

            g.push();
            g.translate(baseX - scrollOffset, currentY);
            drawChar(g, text[k], typeX, typeY, SA);
            g.pop();

            if (speedBlock > 0) {
              g.push();
              g.translate(baseX - scrollOffset + totalWidth, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              g.pop();
            }
          }
        }
        currentY += typeY + lineSpace;
      }

      // Draw mirrored bottom half
      if (mirror) {
        currentY = h;
        for (let j = 0; j < rows; j++) {
          const charsInRow = (j + 1) * textLen;
          const typeX = w / (charsInRow + (charsInRow - 1) * tracking);
          const track = typeX * tracking;
          const typeY = yBlock * (rows - j);
          const totalWidth = w + track;
          const scrollOffset = (mover * speedBlock * (rows - j)) % totalWidth;

          currentY -= typeY + lineSpace;

          for (let i = 0; i < j + 1; i++) {
            for (let k = 0; k < textLen; k++) {
              const baseX = k * typeX + k * track + textLen * typeX * i + textLen * track * i;
              const offsetX = mirrorSpeed ? scrollOffset : -scrollOffset;
              const wrapOffset = mirrorSpeed ? -totalWidth : totalWidth;

              g.push();
              g.translate(baseX + offsetX, currentY);
              drawChar(g, text[k], typeX, typeY, SA);
              g.pop();

              if (speedBlock > 0) {
                g.push();
                g.translate(baseX + offsetX + wrapOffset, currentY);
                drawChar(g, text[k], typeX, typeY, SA);
                g.pop();
              }
            }
          }
        }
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

      QuickSettings.create(0, 0, 'Flow Shapes', container)
        .addText('Text', settings.text, (v) => { settings.text = v || '////'; })
        .addDropDown('Resolution', RESOLUTION_LABELS, (v) => {
          settings.resolution = v.index;
          displayScale = updateCanvasSize(p, settings.resolution, container.clientWidth, container.clientHeight);
        })
        .addRange('Rows', 1, 60, settings.rows, 1, (v) => { settings.rows = v; })
        .addRange('Speed', 0, 2, settings.speed, 0.01, (v) => { settings.speed = v; })
        .addRange('Line Space', -40, 40, settings.lineSpace, 1, (v) => { settings.lineSpace = v; })
        .addRange('Stroke Weight', 0.5, 4, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; })
        .addRange('Letter Spacing', 0, 5, settings.tracking, 0.01, (v) => { settings.tracking = v; })
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })
        .addBoolean('Mirror Speed', settings.mirrorSpeed, (v) => { settings.mirrorSpeed = v; })
        .addColor('Background', settings.bgColor, (v) => { settings.bgColor = v; })
        .addColor('Stroke', settings.strokeColor, (v) => { settings.strokeColor = v; })
        .addButton('Save PNG', () => saveAtFullResolution(p, settings.resolution, container.clientWidth, container.clientHeight, renderScene, 'flow-shapes'));

      setupKeyPressed(ctx, () => { mover = 1; });
      setupWindowResized(ctx, (scale) => { displayScale = scale; });
    };

    p.draw = () => {
      drawWithScale(p, container, settings.resolution, displayScale, renderScene, () => { mover++; });
    };
  },
};

export default flowShapesSketch;
