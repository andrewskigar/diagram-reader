import { describe, expect, it } from 'vitest';
import {
  computeExportCanvasSize,
  copyDiagramPngToClipboard,
  sanitizeExportFilename,
} from '../../src/export/exportDiagram';
import { getThemeById } from '../../src/theme/themes';

describe('export helpers', () => {
  it('sanitizes Diagram titles into clean lowercase export filenames', () => {
    expect(sanitizeExportFilename('Auth Handshake', 'svg')).toBe(
      'auth-handshake.svg',
    );
    expect(sanitizeExportFilename('Shared Section (2)', 'png')).toBe(
      'shared-section-2.png',
    );
    expect(sanitizeExportFilename('  ///  ', 'svg')).toBe('diagram.svg');
    expect(sanitizeExportFilename('---Café & Déjà Vu!---', 'png')).toBe(
      'caf-d-j-vu.png',
    );
  });

  it('scales PNG export dimensions to at least 2x pixel density and clamps extreme sizes safely', () => {
    const standard = computeExportCanvasSize({ width: 800, height: 600 }, 2);
    expect(standard).toEqual({ width: 1600, height: 1200, scale: 2 });

    const huge = computeExportCanvasSize({ width: 12000, height: 8000 }, 2);
    expect(huge.width).toBeLessThanOrEqual(8192);
    expect(huge.height).toBeLessThanOrEqual(8192);
    expect(huge.width * huge.height).toBeLessThanOrEqual(33_554_432);
    expect(huge.width / huge.height).toBeCloseTo(1.5, 2);

    const lowScale = computeExportCanvasSize({ width: 400, height: 300 }, 1);
    expect(lowScale).toEqual({ width: 800, height: 600, scale: 2 });

    const degenerate = computeExportCanvasSize({ width: 0, height: -10 }, 2);
    expect(degenerate).toEqual({ width: 2, height: 2, scale: 2 });
  });

  it.each([
    [{ width: 100, height: 100 }, 3],
    [{ width: 20000, height: 200 }, 2],
    [{ width: 300, height: 25000 }, 2],
    [{ width: 7000, height: 7000 }, 2],
    [{ width: 1, height: 1 }, 0.5],
  ])(
    'always respects browser canvas dimension and pixel-area limits (%#)',
    (size, desiredScale) => {
      const result = computeExportCanvasSize(size, desiredScale);
      expect(result.width).toBeGreaterThanOrEqual(1);
      expect(result.height).toBeGreaterThanOrEqual(1);
      expect(result.width).toBeLessThanOrEqual(8192);
      expect(result.height).toBeLessThanOrEqual(8192);
      expect(result.width * result.height).toBeLessThanOrEqual(33_554_432);
    },
  );

  it('returns an error ExportResult when clipboard image copy is unavailable', async () => {
    const result = await copyDiagramPngToClipboard(
      {} as SVGSVGElement,
      getThemeById('clean-light'),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.length).toBeGreaterThan(0);
    }
  });
});
