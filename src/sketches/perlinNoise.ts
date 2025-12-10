import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';

const perlinNoiseSketch: SketchConfig = {
  id: 'perlin-noise',
  name: 'Perlin Noise Field',
  description: 'Flowing lines based on Perlin noise',
  sketch: (p: p5, container: HTMLElement) => {
    let settings = {
      seed: 42,
      noiseScale: 0.01,
      lineCount: 100,
      lineLength: 50,
      strokeWeight: 1,
      bgColor: '#000000',
      strokeColor: '#ffffff',
    };

    let gui: ReturnType<typeof QuickSettings.create>;
    let needsRedraw = true;

    p.setup = () => {
      const size = Math.min(container.clientWidth - 300, container.clientHeight - 40, 800);
      p.createCanvas(size, size);
      p.noLoop();

      gui = QuickSettings.create(0, 0, 'Perlin Noise Settings', container)
        .addRange('Seed', 0, 1000, settings.seed, 1, (v) => { settings.seed = v; needsRedraw = true; })
        .addRange('Noise Scale', 0.001, 0.05, settings.noiseScale, 0.001, (v) => { settings.noiseScale = v; needsRedraw = true; })
        .addRange('Line Count', 10, 500, settings.lineCount, 10, (v) => { settings.lineCount = v; needsRedraw = true; })
        .addRange('Line Length', 10, 200, settings.lineLength, 5, (v) => { settings.lineLength = v; needsRedraw = true; })
        .addRange('Stroke Weight', 0.5, 5, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; needsRedraw = true; })
        .addColor('Background', settings.bgColor, (v) => {
          settings.bgColor = v;
          gui.setValue('BG Hex', v);
          needsRedraw = true;
        })
        .addText('BG Hex', settings.bgColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.bgColor = v;
            gui.setValue('Background', v);
            needsRedraw = true;
          }
        })
        .addColor('Stroke Color', settings.strokeColor, (v) => {
          settings.strokeColor = v;
          gui.setValue('Stroke Hex', v);
          needsRedraw = true;
        })
        .addText('Stroke Hex', settings.strokeColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.strokeColor = v;
            gui.setValue('Stroke Color', v);
            needsRedraw = true;
          }
        })
        .addButton('Redraw', () => p.redraw())
        .addButton('Save PNG', () => p.saveCanvas('perlin-noise', 'png'));

      gui.setGlobalChangeHandler(() => {
        if (needsRedraw) {
          p.redraw();
          needsRedraw = false;
        }
      });
    };

    p.draw = () => {
      p.randomSeed(settings.seed);
      p.noiseSeed(settings.seed);
      p.background(settings.bgColor);
      p.stroke(settings.strokeColor);
      p.strokeWeight(settings.strokeWeight);
      p.noFill();

      for (let i = 0; i < settings.lineCount; i++) {
        let x = p.random(p.width);
        let y = p.random(p.height);

        p.beginShape();
        for (let j = 0; j < settings.lineLength; j++) {
          p.vertex(x, y);
          const angle = p.noise(x * settings.noiseScale, y * settings.noiseScale) * p.TWO_PI * 2;
          x += p.cos(angle) * 2;
          y += p.sin(angle) * 2;
        }
        p.endShape();
      }
    };

    p.keyPressed = () => {
      if (p.key === ' ') {
        settings.seed = Math.floor(p.random(1000));
        gui.setValue('Seed', settings.seed);
        p.redraw();
      }
    };
  },
};

export default perlinNoiseSketch;
