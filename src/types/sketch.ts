import type p5 from 'p5';

export interface SketchConfig {
  id: string;
  name: string;
  description?: string;
  sketch: (p: p5, container: HTMLElement) => void;
}
