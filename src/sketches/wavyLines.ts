import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';

const wavyLinesSketch: SketchConfig = {
  id: 'wavy-lines',
  name: 'Wavy Lines',
  description: 'Horizontal wavy lines with sinusoidal modulation',
  sketch: (p: p5, container: HTMLElement) => {
    let settings = {
      seed: 55,
      lineCount: 40,
      amplitude: 30,
      frequency: 0.02,
      phaseOffset: 0.5,
      strokeWeight: 2,
      bgColor: '#0f0f23',
      colorMode: 0, // 0: single, 1: gradient, 2: rainbow
    };

    let gui: ReturnType<typeof QuickSettings.create>;
    let needsRedraw = true;

    p.setup = () => {
      const size = Math.min(container.clientWidth - 300, container.clientHeight - 40, 800);
      p.createCanvas(size, size);
      p.colorMode(p.HSB, 360, 100, 100);
      p.noLoop();

      gui = QuickSettings.create(0, 0, 'Wavy Lines', container)
        .addRange('Seed', 0, 1000, settings.seed, 1, (v) => { settings.seed = v; needsRedraw = true; })
        .addRange('Line Count', 5, 100, settings.lineCount, 1, (v) => { settings.lineCount = v; needsRedraw = true; })
        .addRange('Amplitude', 5, 100, settings.amplitude, 5, (v) => { settings.amplitude = v; needsRedraw = true; })
        .addRange('Frequency', 0.005, 0.1, settings.frequency, 0.005, (v) => { settings.frequency = v; needsRedraw = true; })
        .addRange('Phase Offset', 0, 2, settings.phaseOffset, 0.1, (v) => { settings.phaseOffset = v; needsRedraw = true; })
        .addRange('Stroke Weight', 0.5, 5, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; needsRedraw = true; })
        .addDropDown('Color Mode', ['Single Color', 'Gradient', 'Rainbow'], (v) => { settings.colorMode = v.index; needsRedraw = true; })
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
        .addButton('Redraw', () => p.redraw())
        .addButton('Save PNG', () => p.saveCanvas('wavy-lines', 'png'));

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
      p.strokeWeight(settings.strokeWeight);
      p.noFill();

      const spacing = p.height / (settings.lineCount + 1);

      for (let i = 0; i < settings.lineCount; i++) {
        const y = spacing * (i + 1);
        const phase = i * settings.phaseOffset;

        // Set color based on mode
        if (settings.colorMode === 0) {
          p.stroke(200, 80, 90); // Cyan
        } else if (settings.colorMode === 1) {
          const hue = p.map(i, 0, settings.lineCount, 180, 300);
          p.stroke(hue, 80, 90);
        } else {
          const hue = p.map(i, 0, settings.lineCount, 0, 360);
          p.stroke(hue, 80, 90);
        }

        p.beginShape();
        for (let x = 0; x <= p.width; x += 2) {
          const noiseVal = p.noise(x * 0.005, i * 0.3 + settings.seed * 0.01);
          const wave = p.sin(x * settings.frequency + phase) * settings.amplitude;
          const noiseOffset = (noiseVal - 0.5) * settings.amplitude * 0.5;
          p.vertex(x, y + wave + noiseOffset);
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

export default wavyLinesSketch;
