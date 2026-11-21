import { describe, expect, it } from 'vitest';
import {
  computeExportCanvasSize,
  sanitizeExportFilename,
} from '../../src/export/exportDiagram';

describe('export helpers', () => {
  it('sanitizes Diagram titles into clean lowercase export filenames', () => {
    expect(sanitizeExportFilename('Auth Handshake', 'svg')).toBe(
      'auth-handshake.svg',
    );
    expect(sanitizeExportFilename('Shared Section (2)', 'png')).toBe(
      'shared-section-2.png',
    );
    expect(sanitizeExportFilename('  ///  ', 'svg')).toBe('diagram.svg');
  });

  it('scales PNG export dimensions to at least 2x pixel density and clamps extreme sizes safely', () => {
    const standard = computeExportCanvasSize({ width: 800, height: 600 }, 2);
    expect(standard).toEqual({ width: 1600, height: 1200, scale: 2 });

    const huge = computeExportCanvasSize({ width: 12000, height: 8000 }, 2);
    expect(huge.width).toBeLessThanOrEqual(8192);
    expect(huge.height).toBeLessThanOrEqual(8192);
    expect(huge.width * huge.height).toBeLessThanOrEqual(33_554_432);
    expect(huge.width / huge.height).toBeCloseTo(12000 / 8000, 2);
  });
});
