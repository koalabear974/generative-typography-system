import perlinNoiseSketch from './perlinNoise';
import concentricCirclesSketch from './concentricCircles';
import wavyLinesSketch from './wavyLines';
import flowShapesSketch from './flowShapes';
import type { SketchConfig } from '../types/sketch';

export const sketches: SketchConfig[] = [
  flowShapesSketch,
  perlinNoiseSketch,
  concentricCirclesSketch,
  wavyLinesSketch,
];

export default sketches;
