import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEWPORT_PADDING,
  DEFAULT_ZOOM_BOUNDS,
  centerOnDiagramRect,
  fitToViewport,
  formatZoomPercent,
  panBy,
  resetOneToOne,
  zoomAtPoint,
} from '../../src/viewport/geometry';

describe('viewport geometry', () => {
  it.each([
    [{ x: 120, y: 80, scale: 1 }, { x: 420, y: 260 }, 1.5],
    [{ x: -240, y: 50, scale: 2 }, { x: 100, y: 300 }, 0.5],
    [{ x: 0, y: 0, scale: 0.75 }, { x: 640, y: 360 }, 1],
  ])(
    'keeps the diagram point under the cursor stationary when zooming (%#)',
    (initial, cursor, factor) => {
      const diagramBefore = {
        x: (cursor.x - initial.x) / initial.scale,
        y: (cursor.y - initial.y) / initial.scale,
      };

      const zoomed = zoomAtPoint({
        viewport: initial,
        cursor,
        factor,
        bounds: DEFAULT_ZOOM_BOUNDS,
      });

      const diagramAfter = {
        x: (cursor.x - zoomed.x) / zoomed.scale,
        y: (cursor.y - zoomed.y) / zoomed.scale,
      };

      expect(zoomed.scale).toBeCloseTo(initial.scale * factor, 6);
      expect(diagramAfter.x).toBeCloseTo(diagramBefore.x, 6);
      expect(diagramAfter.y).toBeCloseTo(diagramBefore.y, 6);
    },
  );

  it('clamps scale within minScale and maxScale bounds', () => {
    const cursor = { x: 200, y: 200 };
    const bounds = { minScale: 0.25, maxScale: 4 };

    const zoomedIn = zoomAtPoint({
      viewport: { x: 0, y: 0, scale: 3 },
      cursor,
      factor: 5,
      bounds,
    });
    expect(zoomedIn.scale).toBe(4);

    const zoomedOut = zoomAtPoint({
      viewport: { x: 0, y: 0, scale: 0.5 },
      cursor,
      factor: 0.1,
      bounds,
    });
    expect(zoomedOut.scale).toBe(0.25);
  });

  it('pans linearly by dx and dy without changing scale and round-trips with opposite delta', () => {
    const initial = { x: 50, y: -20, scale: 1.75 };
    const moved = panBy(initial, 30, 45);
    expect(moved).toEqual({ x: 80, y: 25, scale: 1.75 });
    expect(panBy(moved, -30, -45)).toEqual(initial);
  });

  it('fits wide and tall Diagrams comfortably inside the padded container', () => {
    const container = { width: 1000, height: 800 };
    const padding = { top: 80, right: 40, bottom: 80, left: 40 };
    // Available area: 920 x 640

    // Wide 1840x400 -> scale 0.5 -> 920x200 centered vertically at y = 80 + 220 = 300
    const wideFit = fitToViewport({ width: 1840, height: 400 }, container, {
      padding,
    });
    expect(wideFit.scale).toBeCloseTo(0.5, 6);
    expect(wideFit.x).toBeCloseTo(40, 6);
    expect(wideFit.y).toBeCloseTo(300, 6);

    // Tall 400x1280 -> scale 0.5 -> 200x640 centered horizontally at x = 40 + 360 = 400
    const tallFit = fitToViewport({ width: 400, height: 1280 }, container, {
      padding,
    });
    expect(tallFit.scale).toBeCloseTo(0.5, 6);
    expect(tallFit.x).toBeCloseTo(400, 6);
    expect(tallFit.y).toBeCloseTo(80, 6);
  });

  it('handles zero diagram dimensions and containers smaller than padding safely', () => {
    const padding = { top: 80, right: 40, bottom: 80, left: 40 };

    expect(fitToViewport({ width: 0, height: 400 }, { width: 1000, height: 800 }, { padding })).toEqual({
      x: 40,
      y: 80,
      scale: 1,
    });

    const cramped = fitToViewport({ width: 500, height: 500 }, { width: 20, height: 20 }, { padding });
    expect(Number.isFinite(cramped.x)).toBe(true);
    expect(Number.isFinite(cramped.y)).toBe(true);
    expect(cramped.scale).toBe(DEFAULT_ZOOM_BOUNDS.minScale);
  });

  it('does not over-magnify small Diagrams beyond the comfortable auto-fit cap', () => {
    const container = { width: 1200, height: 900 };
    const smallFit = fitToViewport({ width: 200, height: 120 }, container, {
      padding: DEFAULT_VIEWPORT_PADDING,
    });
    expect(smallFit.scale).toBe(1.25);
  });

  it('resets to 1:1 centered horizontally, and top-aligned when Diagram is taller than the viewport', () => {
    const container = { width: 1000, height: 600 };
    const padding = { top: 80, right: 40, bottom: 80, left: 40 };
    // Available area: 920 x 440 -> horizontal center for 400w is x = 40 + 260 = 300

    // Short 400x200 -> vertical center is y = 80 + 120 = 200
    expect(resetOneToOne({ width: 400, height: 200 }, container, padding)).toEqual({
      x: 300,
      y: 200,
      scale: 1,
    });

    // Tall 400x1400 -> top-aligned at y = 80
    expect(resetOneToOne({ width: 400, height: 1400 }, container, padding)).toEqual({
      x: 300,
      y: 80,
      scale: 1,
    });
  });

  it('centers a target diagram rectangle in the container at the current scale', () => {
    const container = { width: 1000, height: 600 };
    const target = { x: 300, y: 500, width: 100, height: 40 }; // center (350, 520)

    // Container center (500, 300) minus scaled target center (700, 1040) -> (-200, -740)
    expect(centerOnDiagramRect(target, container, 2)).toEqual({
      x: -200,
      y: -740,
      scale: 2,
    });
  });

  it('formats zoom scale as a rounded percentage string', () => {
    expect(formatZoomPercent(1)).toBe('100%');
    expect(formatZoomPercent(1.256)).toBe('126%');
    expect(formatZoomPercent(0.333)).toBe('33%');
  });
});
