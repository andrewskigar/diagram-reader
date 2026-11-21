import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const EXPORT_SEQUENCE_MD = `# Payment Capture Flow

\`\`\`mermaid
sequenceDiagram
  autonumber
  participant Checkout
  participant Payments as Payments API
  Checkout->>Payments: Authorize card
  Payments-->>Checkout: Authorized
\`\`\`
`;

test.describe('Ticket 08: Standalone SVG download, high-DPI PNG download, and Copy PNG', () => {
  test('downloads clean themed SVG and high-DPI PNG (excluding search highlights) and copies PNG to clipboard', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');

    // Export button is hidden in empty state
    await expect(page.getByRole('button', { name: /export/i })).toHaveCount(0);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'payments.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from(EXPORT_SEQUENCE_MD, 'utf-8'),
    });

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toContainText('Payments API');

    // Switch to Slate Dark theme to verify theme background is preserved in exports
    await page.getByRole('button', { name: /theme/i }).click();
    await page.getByRole('menuitemradio', { name: 'Slate Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'slate-dark');

    // Activate in-diagram search so highlights are visible on screen — exports must NOT include them
    await page.keyboard.press('Control+f');
    await page.getByRole('searchbox', { name: /search diagram/i }).fill('Authorize');
    await expect(page.getByTestId('search-highlight').first()).toBeVisible();

    // 1. Download SVG
    await page.getByRole('button', { name: /export/i }).click();
    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /download svg/i }).click(),
    ]);

    expect(svgDownload.suggestedFilename()).toBe('payment-capture-flow.svg');
    const svgPath = await svgDownload.path();
    expect(svgPath).not.toBeNull();
    if (!svgPath) return;

    const svgContent = await readFile(svgPath, 'utf-8');
    expect(svgContent).toContain('<svg');
    expect(svgContent).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svgContent).toContain('Payments API');
    expect(svgContent).toContain('#161d28'); // Slate Dark background
    expect(svgContent).not.toContain('search-highlight');

    // 2. Download high-DPI PNG
    await page.getByRole('button', { name: /export/i }).click();
    const [pngDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /download png/i }).click(),
    ]);

    expect(pngDownload.suggestedFilename()).toBe('payment-capture-flow.png');
    const pngPath = await pngDownload.path();
    expect(pngPath).not.toBeNull();
    if (!pngPath) return;

    const pngBytes = await readFile(pngPath);
    // Verify PNG signature (89 50 4E 47 0D 0A 1A 0A)
    expect(pngBytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
      true,
    );
    // Read IHDR width & height (big-endian uint32 at bytes 16..23) -> must be high-DPI (> 400px)
    const pngWidth = pngBytes.readUInt32BE(16);
    const pngHeight = pngBytes.readUInt32BE(20);
    expect(pngWidth).toBeGreaterThan(400);
    expect(pngHeight).toBeGreaterThan(200);

    // 3. Copy PNG to clipboard
    await page.getByRole('button', { name: /export/i }).click();
    await page.getByRole('menuitem', { name: /copy png/i }).click();
    await expect(page.getByRole('status')).toContainText(/copied png to clipboard/i);
  });
});
