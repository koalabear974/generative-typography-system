import { useEffect, useRef, useState } from 'react';
import p5 from 'p5';
import type { SketchConfig } from '../types/sketch';
import { isVideoCapturing, isGifRendering } from '../utils/sketchUtils';

interface P5WrapperProps {
  sketch: SketchConfig;
}

// Preload fonts using the CSS Font Loading API
const preloadFonts = async () => {
  try {
    // Load all fonts before starting sketch
    await Promise.all([
      document.fonts.load('16px "IBM Plex Mono"'),
      document.fonts.load('16px "MNKY Elsa"'),
      document.fonts.load('16px "MNKY Klaus"'),
      document.fonts.load('16px "Roboto Mono"'),
    ]);
    // Wait for all fonts to be ready
    await document.fonts.ready;
  } catch (e) {
    console.warn('Font preload failed:', e);
  }
};

export default function P5Wrapper({ sketch }: P5WrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<p5 | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isRendering, setIsRendering] = useState(false);

  // Poll for recording and rendering state
  useEffect(() => {
    const interval = setInterval(() => {
      const recording = isVideoCapturing();
      const rendering = isGifRendering();
      if (recording !== isRecording) {
        setIsRecording(recording);
      }
      if (rendering !== isRendering) {
        setIsRendering(rendering);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isRecording, isRendering]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clean up previous instance
    if (p5InstanceRef.current) {
      p5InstanceRef.current.remove();
      p5InstanceRef.current = null;
    }

    // Clear container completely (including any QuickSettings panels)
    containerRef.current.innerHTML = '';

    // Preload fonts, then create p5 instance
    const container = containerRef.current;
    preloadFonts().then(() => {
      if (!container) return;

      // Create new p5 instance after fonts are loaded
      p5InstanceRef.current = new p5((p: p5) => {
        sketch.sketch(p, container);
      }, container);
    });

    return () => {
      if (p5InstanceRef.current) {
        p5InstanceRef.current.remove();
        p5InstanceRef.current = null;
      }
    };
  }, [sketch]);

  // Determine border color based on state
  const getBorderStyle = () => {
    if (isRecording) return '4px solid #ff0000';
    if (isRendering) return '4px solid #0066ff';
    return 'none';
  };

  // CSS checkerboard pattern for transparent background preview
  const checkerboardStyle = {
    backgroundImage: `
      linear-gradient(45deg, #ccc 25%, transparent 25%),
      linear-gradient(-45deg, #ccc 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #ccc 75%),
      linear-gradient(-45deg, transparent 75%, #ccc 75%)
    `,
    backgroundSize: '20px 20px',
    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
    backgroundColor: '#fff',
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden',
        outline: getBorderStyle(),
        outlineOffset: '-4px',
        ...checkerboardStyle,
      }}
    />
  );
}
