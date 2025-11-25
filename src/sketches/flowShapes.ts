import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';

/**
 * Flow Shapes - Inspired by Space Type Generator's Morisawa
 * A flowing grid of shapes that scales across rows with scrolling animation
 */
const flowShapesSketch: SketchConfig = {
  id: 'flow-shapes',
  name: 'Flow Shapes',
  description: 'Flowing grid of shapes with perspective scaling',
  sketch: (p: p5, container: HTMLElement) => {
    let settings = {
      rows: 20,
      speed: 0.01,
      lineSpace: 20,
      strokeWeight: 2,
      tracking: 0,
      mirror: false,
      shapeType: 0, // 0: circle, 1: square, 2: triangle, 3: cross
      bgColor: '#000000',
      strokeColor: '#ffffff',

      padding: 0,
      flipSpeed: false,
      rowFlux: false,
    };

    let mover = 0;

    p.setup = () => {
      const size = Math.min(container.clientWidth - 300, container.clientHeight - 40, 800);
      p.createCanvas(size, size);

      QuickSettings.create(0, 0, 'Flow Shapes', container)
        .addRange('Rows', 1, 30, settings.rows, 1, (v) => { settings.rows = v; })
        .addRange('Speed', 0, 0.5, settings.speed, 0.01, (v) => { settings.speed = v; })
        .addRange('Line Space', 0, 40, settings.lineSpace, 1, (v) => { settings.lineSpace = v; })
        .addRange('Stroke Weight', 0.5, 6, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; })
        .addRange('Tracking', 0, 2, settings.tracking, 0.1, (v) => { settings.tracking = v; })
        .addBoolean('Mirror', settings.mirror, (v) => { settings.mirror = v; })
        .addDropDown('Shape', ['Circle', 'Square', 'Triangle', 'Cross', 'Line'], (v) => { settings.shapeType = v.index; })
        .addColor('Background', settings.bgColor, (v) => { settings.bgColor = v; })
        .addColor('Stroke', settings.strokeColor, (v) => { settings.strokeColor = v; })
        .addButton('Save PNG', () => p.saveCanvas('flow-shapes', 'png'));
    };

    const drawShape = (x: number, y: number, size: number, type: number) => {
      p.push();
      p.translate(x, y);

      switch (type) {
        case 0: // Circle
          p.ellipse(0, 0, size, size);
          break;
        case 1: // Square
          p.rectMode(p.CENTER);
          p.rect(0, 0, size, size);
          break;
        case 2: // Triangle
          const h = size * 0.866;
          p.triangle(0, -h/2, -size/2, h/2, size/2, h/2);
          break;
        case 3: // Cross
          const arm = size / 2;
          p.line(-arm, 0, arm, 0);
          p.line(0, -arm, 0, arm);
          break;
        case 4: // Line
          p.line(-size/2, -size/2, size/2, size/2);
          break;
      }
      p.pop();
    };

    const sinEngine = (speed: number, slope: number): number => {
      const sinus = p.cos(mover * speed - p.PI);
      const sign = sinus >= 0 ? 1 : -1;
      return sign * (1 - p.pow(1 - p.abs(sinus), slope));
    };

    p.draw = () => {
      p.background(settings.bgColor);
      p.stroke(settings.strokeColor);
      p.strokeWeight(settings.strokeWeight);
      p.noFill();
      p.strokeCap(p.ROUND);
      p.strokeJoin(p.ROUND);

      let rows = settings.rows;

      // Row flux effect
      if (settings.rowFlux) {
        rows = p.map(sinEngine(0.05, 2), -1, 1, settings.rows, 1);
      }

      const xField = p.width - 2 * settings.padding;
      const yField = p.height - 2 * settings.padding;
      const shapesPerRow = 5; // Base number of shapes

      // Calculate step for pyramid arrangement
      const step = (rows * rows + rows) / 2;

      let yBlock: number;
      if (settings.mirror) {
        yBlock = (yField - rows * settings.lineSpace * 2) / (step * 2);
      } else {
        yBlock = (yField - (rows - 1) * settings.lineSpace) / step;
      }

      p.push();
      p.translate(settings.padding, settings.padding);

      // Draw top half
      let currentY = 0;
      for (let j = 0; j < rows; j++) {
        const shapesInRow = (j + 1) * shapesPerRow;
        const shapeSize = xField / (shapesInRow + (shapesInRow - 1) * settings.tracking);
        const track = shapeSize * settings.tracking;
        const rowHeight = yBlock * (rows - j);

        const speedBlock = settings.speed;
        const scrollOffset = (mover * speedBlock * (rows - j)) % (xField + track);

        for (let i = 0; i < shapesInRow + 2; i++) {
          const baseX = i * (shapeSize + track);
          const x = baseX - scrollOffset;
          const y = currentY + rowHeight / 2;

          if (x > -shapeSize && x < xField + shapeSize) {
            drawShape(x, y, Math.min(shapeSize * 0.8, rowHeight * 0.8), settings.shapeType);
          }

          // Draw wrapped shape
          if (settings.speed > 0) {
            const wrappedX = x + xField + track;
            if (wrappedX > -shapeSize && wrappedX < xField + shapeSize) {
              drawShape(wrappedX, y, Math.min(shapeSize * 0.8, rowHeight * 0.8), settings.shapeType);
            }
          }
        }

        currentY += rowHeight + settings.lineSpace;
      }

      // Draw mirrored bottom half
      if (settings.mirror) {
        currentY = yField;
        for (let j = 0; j < rows; j++) {
          const shapesInRow = (j + 1) * shapesPerRow;
          const shapeSize = xField / (shapesInRow + (shapesInRow - 1) * settings.tracking);
          const track = shapeSize * settings.tracking;
          const rowHeight = yBlock * (rows - j);

          currentY -= rowHeight + settings.lineSpace;

          const speedBlock = settings.speed;
          let scrollOffset: number;
          if (settings.flipSpeed) {
            scrollOffset = -(mover * speedBlock * (rows - j)) % (xField + track);
          } else {
            scrollOffset = (mover * speedBlock * (rows - j)) % (xField + track);
          }

          for (let i = 0; i < shapesInRow + 2; i++) {
            const baseX = i * (shapeSize + track);
            const x = baseX - scrollOffset;
            const y = currentY + rowHeight / 2;

            if (x > -shapeSize && x < xField + shapeSize) {
              drawShape(x, y, Math.min(shapeSize * 0.8, rowHeight * 0.8), settings.shapeType);
            }

            // Draw wrapped shape
            if (settings.speed > 0) {
              const wrappedX = x + xField + track;
              if (wrappedX > -shapeSize && wrappedX < xField + shapeSize) {
                drawShape(wrappedX, y, Math.min(shapeSize * 0.8, rowHeight * 0.8), settings.shapeType);
              }
            }
          }
        }
      }

      p.pop();

      // Mask edges
      p.noStroke();
      p.fill(settings.bgColor);
      p.rect(0, 0, settings.padding, p.height);
      p.rect(p.width - settings.padding, 0, settings.padding, p.height);

      mover++;
    };

    p.keyPressed = () => {
      if (p.key === ' ') {
        mover = 0;
      }
    };
  },
};

export default flowShapesSketch;
