import { readFile } from 'node:fs/promises';
import { getThemeById } from '../../src/theme/themes';
import {
  expect,
  openDocumentFile,
  requireBoundingBox,
  requireDownloadPath,
  test,
} from './fixtures';

const EXPORT_MULTI_MD = `# Payment Capture Flow

\`\`\`mermaid
sequenceDiagram
  autonumber
  participant Checkout
  participant Payments as Payments API
  Checkout->>Payments: Authorize card
  Payments-->>Checkout: Authorized
\`\`\`

# Settlement Pipeline

\`\`\`mermaid
flowchart LR
  Auth[Authorized] --> Capture[Capture Batch]
  Capture --> Settled[Settled]
\`\`\`
`;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test.describe('Standalone SVG download, high-DPI PNG download, and Copy PNG', () => {
  test('hides Export in empty state and downloads themed SVG with embedded fonts and no search highlights', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: /export/i })).toHaveCount(0);

    await openDocumentFile(page, 'payments.md', EXPORT_MULTI_MD);
    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toContainText('Payments API');

    // Switch to Slate Dark theme to verify active theme background is baked into SVG
    await page.getByRole('button', { name: /theme/i }).click();
    await page.getByRole('menuitemradio', { name: 'Slate Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'slate-dark');

    // Activate search highlights on screen — exported SVG must exclude them
    await page.keyboard.press('Control+f');
    await page.getByRole('searchbox', { name: /search diagram/i }).fill('Authorize');
    await expect(page.getByTestId('search-highlight').first()).toBeVisible();

    await page.getByRole('button', { name: /export/i }).click();
    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /download svg/i }).click(),
    ]);

    expect(svgDownload.suggestedFilename()).toBe('payment-capture-flow.svg');
    const svgContent = await readFile(await requireDownloadPath(svgDownload), 'utf-8');

    expect(svgContent).toContain('<svg');
    expect(svgContent).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svgContent).toContain('@font-face');
    expect(svgContent).toContain('IBM Plex Sans');
    expect(svgContent).toContain('data:font/woff2;base64,');
    expect(svgContent).toContain('Payments API');
    expect(svgContent).toContain(getThemeById('slate-dark').exportBackground);
    expect(svgContent).not.toContain('search-highlight');
  });

  test('downloads a high-DPI PNG for a sequence Diagram', async ({ page }) => {
    await page.goto('/');
    await openDocumentFile(page, 'payments.md', EXPORT_MULTI_MD);

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toContainText('Payments API');

    // Reset to 1:1 so SVG bounding box matches unscaled pixel dimensions
    await page.keyboard.press('1');
    await expect(page.getByTestId('zoom-readout')).toHaveText('100%');
    const svgBox = await requireBoundingBox(stageSvg);

    await page.getByRole('button', { name: /export/i }).click();
    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /download png/i }).click(),
    ]);

    expect(pngDownload.suggestedFilename()).toBe('payment-capture-flow.png');
    const pngBytes = await readFile(await requireDownloadPath(pngDownload));

    expect(pngBytes.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    const pngWidth = pngBytes.readUInt32BE(16);
    const pngHeight = pngBytes.readUInt32BE(20);
    expect(pngWidth).toBeGreaterThanOrEqual(Math.floor(svgBox.width * 1.8));
    expect(pngHeight).toBeGreaterThanOrEqual(Math.floor(svgBox.height * 1.8));
  });

  test('downloads a high-DPI PNG for a flowchart with foreignObject HTML labels', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'payments.md', EXPORT_MULTI_MD);

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toContainText('Payments API');

    await page.getByRole('button', { name: 'Settlement Pipeline' }).click();
    await expect(stageSvg).toContainText('Capture Batch');

    await page.keyboard.press('1');
    await expect(page.getByTestId('zoom-readout')).toHaveText('100%');
    const svgBox = await requireBoundingBox(stageSvg);

    await page.getByRole('button', { name: /export/i }).click();
    const [flowPngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /download png/i }).click(),
    ]);

    expect(flowPngDownload.suggestedFilename()).toBe('settlement-pipeline.png');
    const flowPngBytes = await readFile(await requireDownloadPath(flowPngDownload));

    expect(flowPngBytes.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
    expect(flowPngBytes.readUInt32BE(16)).toBeGreaterThanOrEqual(
      Math.floor(svgBox.width * 1.8),
    );
  });

  test('copies a PNG image to the clipboard and shows a confirmation toast', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await openDocumentFile(page, 'payments.md', EXPORT_MULTI_MD);
    await expect(page.locator('[data-testid="diagram-stage"] svg')).toContainText('Payments API');

    await page.getByRole('button', { name: /export/i }).click();
    await page.getByRole('menuitem', { name: /copy png/i }).click();
    await expect(page.getByRole('status')).toContainText(/copied png to clipboard/i);

    const clipboardPngSize = await page.evaluate(async () => {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        if (item.types.includes('image/png')) {
          const blob = await item.getType('image/png');
          return blob.size;
        }
      }
      return 0;
    });
    expect(clipboardPngSize).toBeGreaterThan(1000);
  });
});
