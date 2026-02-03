# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (Vite, opens browser)
npm run build        # TypeScript check + Vite production build
npm run lint         # ESLint
npm run preview      # Preview production build
```

No test framework is configured.

## Architecture

Generative design tool built with React + p5.js. Users pick a sketch from a sidebar, tweak parameters via QuickSettings panels, and export images/videos.

### Core flow

1. **App.tsx** — MUI drawer sidebar + React Router (`/:sketchId?`) selects the active sketch
2. **P5Wrapper.tsx** — Manages p5 instance lifecycle, preloads fonts (IBM Plex Mono, MNKY Elsa, Roboto Mono), polls capture state for border indicators
3. **Each sketch** implements `SketchConfig` (`src/types/sketch.ts`): `{ id, name, description?, sketch(p5, container) }` and is registered in `src/sketches/index.ts`

### Sketch pattern

Every sketch follows the same structure:
- Defines a `settings` object with defaults
- Creates two QuickSettings panels: one for sketch-specific params, one for "Colors & Actions" (resolution, colors, export)
- Implements `renderScene(g, w, h)` that draws to either the main canvas or an offscreen buffer (for full-res export)
- Uses `createCanvas`, `drawWithScale`, `setupKeyPressed`, `setupWindowResized` from `src/utils/createSketch.ts`

### Resolution & scaling

`src/utils/sketchUtils.ts` manages 22 resolution presets (Fullscreen through print sizes). Non-fullscreen canvases are scaled down via `displayScale` to fit the container, but exports render at actual resolution using offscreen `p5.Graphics`.

### Video/GIF capture

Two capture paths in `sketchUtils.ts`:
- **WebM**: MediaRecorder API on canvas stream (no alpha)
- **GIF**: gif.js library with frame-by-frame capture (supports transparency)

Global capture state is module-level (not React state) and polled by P5Wrapper at 100ms intervals.

### Key constraints

- **No React StrictMode** — p5.js canvas lifecycle breaks with double-mounting
- QuickSettings panels are DOM elements injected into the p5 container div, not React components
- `QS_PANEL_WIDTH` (220px) is accounted for when calculating display scale for fixed resolutions
