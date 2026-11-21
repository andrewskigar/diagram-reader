import { expect, test } from '@playwright/test';

const SAMPLE_SEQUENCE = `sequenceDiagram
  autonumber
  participant Client
  participant API
  Client->>API: GET /status
  Note right of API: Fast path
  API-->>Client: 200 OK
`;

test.describe('Ticket 04: Four curated offline themes and persistence', () => {
  test('defaults to OS prefers-color-scheme on first visit', async ({ browser }) => {
    const darkContext = await browser.newContext({ colorScheme: 'dark' });
    const darkPage = await darkContext.newPage();
    await darkPage.goto('/');
    await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'slate-dark');
    await darkContext.close();

    const lightContext = await browser.newContext({ colorScheme: 'light' });
    const lightPage = await lightContext.newPage();
    await lightPage.goto('/');
    await expect(lightPage.locator('html')).toHaveAttribute('data-theme', 'clean-light');
    await lightContext.close();
  });

  test('switches across all four themes live, persists only theme on reload, and makes zero external requests', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      const url = request.url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return;
      const { hostname } = new URL(url);
      if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
        externalRequests.push(url);
      }
    });

    await page.goto('/');

    await page.locator('input[type="file"]').setInputFiles({
      name: 'status.mmd',
      mimeType: 'text/plain',
      buffer: Buffer.from(SAMPLE_SEQUENCE, 'utf-8'),
    });

    const stageSvg = page.locator('[data-testid="diagram-stage"] svg');
    await expect(stageSvg).toContainText('GET /status');

    const themes: readonly { label: string; id: string }[] = [
      { label: 'Slate Dark', id: 'slate-dark' },
      { label: 'Warm Paper', id: 'warm-paper' },
      { label: 'High Contrast', id: 'high-contrast' },
      { label: 'Clean Light', id: 'clean-light' },
      { label: 'Warm Paper', id: 'warm-paper' },
    ];

    for (const theme of themes) {
      await page.getByRole('button', { name: /theme/i }).click();
      await page.getByRole('menuitemradio', { name: theme.label }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme.id);
      // Active Document & rendered Diagram stay intact
      await expect(page.getByText('status.mmd')).toBeVisible();
      await expect(stageSvg).toContainText('GET /status');
    }

    // Reloading preserves Warm Paper theme while clearing the active Document
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'warm-paper');
    await expect(page.getByRole('heading', { name: /open a mermaid document/i })).toBeVisible();
    await expect(page.getByText('status.mmd')).toHaveCount(0);

    expect(externalRequests).toEqual([]);
  });
});
