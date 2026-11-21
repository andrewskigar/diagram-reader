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
  it('keeps the diagram point under the cursor stationary when zooming', () => {
    const initial = { x: 120, y: 80, scale: 1 };
    const cursor = { x: 420, y: 260 };

    const diagramBefore = {
      x: (cursor.x - initial.x) / initial.scale,
      y: (cursor.y - initial.y) / initial.scale,
    };

    const zoomed = zoomAtPoint(initial, cursor, 1.5, DEFAULT_ZOOM_BOUNDS);

    const diagramAfter = {
      x: (cursor.x - zoomed.x) / zoomed.scale,
      y: (cursor.y - zoomed.y) / zoomed.scale,
    };

    expect(zoomed.scale).toBeCloseTo(1.5, 6);
    expect(diagramAfter.x).toBeCloseTo(diagramBefore.x, 6);
    expect(diagramAfter.y).toBeCloseTo(diagramBefore.y, 6);
  });

  it('clamps scale within minScale and maxScale bounds', () => {
    const cursor = { x: 200, y: 200 };
    const bounds = { minScale: 0.25, maxScale: 4 };

    const zoomedIn = zoomAtPoint({ x: 0, y: 0, scale: 3 }, cursor, 5, bounds);
    expect(zoomedIn.scale).toBe(4);

    const zoomedOut = zoomAtPoint({ x: 0, y: 0, scale: 0.5 }, cursor, 0.1, bounds);
    expect(zoomedOut.scale).toBe(0.25);
  });

  it('pans linearly by dx and dy without changing scale', () => {
    const next = panBy({ x: 50, y: -20, scale: 1.75 }, 30, 45);
    expect(next).toEqual({ x: 80, y: 25, scale: 1.75 });
  });

  it('fits wide and tall Diagrams comfortably inside the padded container', () => {
    const container = { width: 1000, height: 800 };
    const padding = { top: 80, right: 40, bottom: 80, left: 40 };
    // Available area: 920 x 640

    const wideFit = fitToViewport({ width: 1840, height: 400 }, container, padding);
    expect(wideFit.scale).toBeCloseTo(0.5, 6);
    expect(wideFit.x).toBeCloseTo(40, 6);
    expect(wideFit.y).toBeCloseTo(80 + (640 - 200) / 2, 6);

    const tallFit = fitToViewport({ width: 400, height: 1280 }, container, padding);
    expect(tallFit.scale).toBeCloseTo(0.5, 6);
    expect(tallFit.y).toBeCloseTo(80, 6);
    expect(tallFit.x).toBeCloseTo(40 + (920 - 200) / 2, 6);
  });

  it('does not over-magnify small Diagrams beyond the comfortable auto-fit cap', () => {
    const container = { width: 1200, height: 900 };
    const smallFit = fitToViewport(
      { width: 200, height: 120 },
      container,
      DEFAULT_VIEWPORT_PADDING,
    );
    expect(smallFit.scale).toBeLessThanOrEqual(1.25);
    expect(smallFit.scale).toBeGreaterThanOrEqual(1);
  });

  it('resets to 1:1 centered horizontally, and top-aligned when Diagram is taller than the viewport', () => {
    const container = { width: 1000, height: 600 };
    const padding = { top: 80, right: 40, bottom: 80, left: 40 };

    const shortReset = resetOneToOne({ width: 400, height: 200 }, container, padding);
    expect(shortReset.scale).toBe(1);
    expect(shortReset.x).toBe(40 + (920 - 400) / 2);
    expect(shortReset.y).toBe(80 + (440 - 200) / 2);

    const tallReset = resetOneToOne({ width: 400, height: 1400 }, container, padding);
    expect(tallReset.scale).toBe(1);
    expect(tallReset.x).toBe(40 + (920 - 400) / 2);
    expect(tallReset.y).toBe(80);
  });

  it('centers a target diagram rectangle in the container at the current scale', () => {
    const container = { width: 1000, height: 600 };
    const target = { x: 300, y: 500, width: 100, height: 40 }; // center (350, 520)

    const centered = centerOnDiagramRect(target, container, 2);
    expect(centered.scale).toBe(2);
    expect(centered.x).toBe(500 - 350 * 2);
    expect(centered.y).toBe(300 - 520 * 2);
  });

  it('formats zoom scale as a rounded percentage string', () => {
    expect(formatZoomPercent(1)).toBe('100%');
    expect(formatZoomPercent(1.256)).toBe('126%');
    expect(formatZoomPercent(0.333)).toBe('33%');
  });
});
