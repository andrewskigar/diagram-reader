import {
  expect,
  openDocumentFile,
  test,
  withOfflineContext,
} from './fixtures';

const SAMPLE_SEQUENCE = `sequenceDiagram
  autonumber
  participant Client
  participant API
  Client->>API: GET /status
  Note right of API: Fast path
  API-->>Client: 200 OK
`;

test.describe('Curated offline themes and persistence', () => {
  test('defaults to OS prefers-color-scheme on first visit', async ({ browser }) => {
    await withOfflineContext(browser, { colorScheme: 'dark' }, async (page) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'slate-dark');
    });

    await withOfflineContext(browser, { colorScheme: 'light' }, async (page) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'clean-light');
    });
  });

  test('switches across all four themes live and persists only theme on reload', async ({
    page,
  }) => {
    await page.goto('/');
    await openDocumentFile(page, 'status.mmd', SAMPLE_SEQUENCE);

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
      await expect(page.getByText('status.mmd')).toBeVisible();
      await expect(stageSvg).toContainText('GET /status');
    }

    // Reloading preserves Warm Paper theme while clearing the active Document
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'warm-paper');
    await expect(page.getByRole('heading', { name: /open a mermaid document/i })).toBeVisible();
    await expect(page.getByText('status.mmd')).toHaveCount(0);
  });
});
