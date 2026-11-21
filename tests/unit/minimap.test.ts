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

  it('maps the visible viewport rectangle accurately into minimap coordinates', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    // At scale=2, x=-400, y=-100 -> visible diagram region is x:[200..700], y:[50..350]
    const viewport = { x: -400, y: -100, scale: 2 };
    const rect = computeMinimapViewportRect(viewport, containerSize, layout);

    expect(rect.x).toBeCloseTo(8 + 200 * 0.2, 6);
    expect(rect.y).toBeCloseTo(8 + 50 * 0.2, 6);
    expect(rect.width).toBeCloseTo(500 * 0.2, 6);
    expect(rect.height).toBeCloseTo(300 * 0.2, 6);
  });

  it('converts a clicked minimap point into a centered main canvas viewport transform', () => {
    const layout = computeMinimapLayout(diagramSize, minimapSize, 8);
    const current = { x: 0, y: 0, scale: 2 };
    // Click at diagram center (500, 250) -> minimap point (8 + 100, 8 + 50) = (108, 58)
    const next = viewportFromMinimapPoint(
      { x: 108, y: 58 },
      current,
      containerSize,
      layout,
    );

    expect(next.scale).toBe(2);
    // Centering diagram (500, 250) at scale 2 in 1000x600 container -> x = 500 - 1000 = -500, y = 300 - 500 = -200
    expect(next.x).toBeCloseTo(-500, 6);
    expect(next.y).toBeCloseTo(-200, 6);
  });
});
