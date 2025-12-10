import type p5 from 'p5';
import QuickSettings from 'quicksettings';
import type { SketchConfig } from '../types/sketch';

const concentricCirclesSketch: SketchConfig = {
  id: 'concentric-circles',
  name: 'Concentric Circles',
  description: 'Animated concentric circles with noise modulation',
  sketch: (p: p5, container: HTMLElement) => {
    let settings = {
      seed: 123,
      circleCount: 30,
      baseRadius: 20,
      radiusStep: 15,
      noiseAmount: 30,
      noiseScale: 0.02,
      strokeWeight: 1.5,
      animate: true,
      speed: 0.01,
      bgColor: '#1a1a2e',
      strokeColor: '#e94560',
    };

    let gui: ReturnType<typeof QuickSettings.create>;
    let time = 0;

    p.setup = () => {
      const size = Math.min(container.clientWidth - 300, container.clientHeight - 40, 800);
      p.createCanvas(size, size);

      gui = QuickSettings.create(0, 0, 'Concentric Circles', container)
        .addRange('Seed', 0, 1000, settings.seed, 1, (v) => { settings.seed = v; })
        .addRange('Circle Count', 5, 60, settings.circleCount, 1, (v) => { settings.circleCount = v; })
        .addRange('Base Radius', 10, 100, settings.baseRadius, 5, (v) => { settings.baseRadius = v; })
        .addRange('Radius Step', 5, 40, settings.radiusStep, 1, (v) => { settings.radiusStep = v; })
        .addRange('Noise Amount', 0, 100, settings.noiseAmount, 5, (v) => { settings.noiseAmount = v; })
        .addRange('Noise Scale', 0.005, 0.1, settings.noiseScale, 0.005, (v) => { settings.noiseScale = v; })
        .addRange('Stroke Weight', 0.5, 5, settings.strokeWeight, 0.5, (v) => { settings.strokeWeight = v; })
        .addBoolean('Animate', settings.animate, (v) => {
          settings.animate = v;
          if (v) p.loop(); else p.noLoop();
        })
        .addRange('Speed', 0.001, 0.05, settings.speed, 0.001, (v) => { settings.speed = v; })
        .addColor('Background', settings.bgColor, (v) => {
          settings.bgColor = v;
          gui.setValue('BG Hex', v);
        })
        .addText('BG Hex', settings.bgColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.bgColor = v;
            gui.setValue('Background', v);
          }
        })
        .addColor('Stroke Color', settings.strokeColor, (v) => {
          settings.strokeColor = v;
          gui.setValue('Stroke Hex', v);
        })
        .addText('Stroke Hex', settings.strokeColor, (v) => {
          if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
            settings.strokeColor = v;
            gui.setValue('Stroke Color', v);
          }
        })
        .addButton('Save PNG', () => p.saveCanvas('concentric-circles', 'png'));
    };

    p.draw = () => {
      p.noiseSeed(settings.seed);
      p.background(settings.bgColor);
      p.stroke(settings.strokeColor);
      p.strokeWeight(settings.strokeWeight);
      p.noFill();
      p.translate(p.width / 2, p.height / 2);

      for (let i = 0; i < settings.circleCount; i++) {
        const radius = settings.baseRadius + i * settings.radiusStep;
        p.beginShape();
        for (let a = 0; a < p.TWO_PI; a += 0.05) {
          const noiseVal = p.noise(
            p.cos(a) * settings.noiseScale * radius,
            p.sin(a) * settings.noiseScale * radius,
            time + i * 0.1
          );
          const r = radius + noiseVal * settings.noiseAmount;
          const x = p.cos(a) * r;
          const y = p.sin(a) * r;
          p.vertex(x, y);
        }
        p.endShape(p.CLOSE);
      }

      if (settings.animate) {
        time += settings.speed;
      }
    };

    p.keyPressed = () => {
      if (p.key === ' ') {
        settings.animate = !settings.animate;
        gui.setValue('Animate', settings.animate);
        if (settings.animate) p.loop(); else p.noLoop();
      }
    };
  },
};

export default concentricCirclesSketch;
