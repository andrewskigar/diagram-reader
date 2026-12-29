import { describe, expect, it } from 'vitest';
import {
  computeMinimapLayout,
  computeMinimapViewportRect,
  viewportFromMinimapPoint,
} from '../../src/viewport/minimap';

describe('minimap geometry', () => {
  const diagramSize = { width: 1000, height: 500 };
  const minimapSize = { width: 216, height: 116 };
  const containerSize = { width: 1000, height: 600 };

  it('scales and centers the Diagram preview inside the minimap with padding', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    // Available: 200 x 100 -> exact 0.2 scale
    expect(layout.previewScale).toBeCloseTo(0.2, 6);
    expect(layout.offsetX).toBeCloseTo(8, 6);
    expect(layout.offsetY).toBeCloseTo(8, 6);
    expect(layout.previewWidth).toBeCloseTo(200, 6);
    expect(layout.previewHeight).toBeCloseTo(100, 6);
  });

  it('handles zero or negative diagram sizes without producing NaN or Infinity', () => {
    const layout = computeMinimapLayout({ width: 0, height: -50 }, minimapSize, 8);
    expect(layout).toEqual({
      previewScale: 1,
      offsetX: 8,
      offsetY: 8,
      previewWidth: 200,
      previewHeight: 100,
    });
  });

  it('maps the visible viewport rectangle accurately into minimap coordinates', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    // At scale=2, x=-400, y=-100 -> visible region is x:[200..700], y:[50..350]
    // Scaled by 0.2 + 8px offset -> x: 48, y: 18, width: 100, height: 60
    const viewport = { x: -400, y: -100, scale: 2 };
    const rect = computeMinimapViewportRect(viewport, containerSize, layout);

    expect(rect.x).toBeCloseTo(48, 6);
    expect(rect.y).toBeCloseTo(18, 6);
    expect(rect.width).toBeCloseTo(100, 6);
    expect(rect.height).toBeCloseTo(60, 6);
  });

  it('converts a clicked minimap point into a centered main canvas viewport transform', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    const current = { x: 0, y: 0, scale: 2 };
    // Click at diagram center (500, 250) -> minimap point (108, 58)
    // Centering (500, 250) at scale 2 in 1000x600 container -> x: -500, y: -200
    const next = viewportFromMinimapPoint({
      point: { x: 108, y: 58 },
      viewport: current,
      containerSize,
      layout,
    });

    expect(next.scale).toBe(2);
    expect(next.x).toBeCloseTo(-500, 6);
    expect(next.y).toBeCloseTo(-200, 6);
  });

  it.each([
    { x: 0, y: 0, scale: 1 },
    { x: -400, y: -100, scale: 2 },
    { x: 180, y: -320, scale: 0.75 },
  ])(
    'round-trips viewport when clicking the center of its minimap rectangle (%#)',
    (viewport) => {
      const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
      const rect = computeMinimapViewportRect(viewport, containerSize, layout);
      const roundTripped = viewportFromMinimapPoint({
        point: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
        viewport,
        containerSize,
        layout,
      });

      expect(roundTripped.scale).toBe(viewport.scale);
      expect(roundTripped.x).toBeCloseTo(viewport.x, 6);
      expect(roundTripped.y).toBeCloseTo(viewport.y, 6);
    },
  );

  it('guards against zero scale values without returning NaN or Infinity', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    const rect = computeMinimapViewportRect({ x: 0, y: 0, scale: 0 }, containerSize, layout);
    expect(Number.isFinite(rect.width)).toBe(true);
    expect(Number.isFinite(rect.height)).toBe(true);

    const nav = viewportFromMinimapPoint({
      point: { x: 50, y: 50 },
      viewport: { x: 0, y: 0, scale: 1 },
      containerSize,
      layout: { ...layout, previewScale: 0 },
    });
    expect(Number.isFinite(nav.x)).toBe(true);
    expect(Number.isFinite(nav.y)).toBe(true);
  });
});
